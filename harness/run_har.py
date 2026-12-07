#!/usr/bin/env python3
"""
Run a Firefox/Chrome .har file OR a directory of .js/.html files against standalone jsc
in both LLInt (--useJIT=false) and Forced Baseline JIT (--useJIT=true --thresholdForJITAfterWarmUp=0).
"""
import json, os, re, subprocess, sys, tempfile, urllib.parse

JSC = "/tmp/jsc-jit-test/bin/jsc"
JSC_ENV = os.environ.copy()
JSC_ENV["LD_LIBRARY_PATH"] = "/tmp/jsc-jit-test/lib"
JSC_ENV["LD_PRELOAD"] = "/tmp/libsegv_diag.so"
SHIM = "/tmp/jsc-harness/dom_shim.js"

def extract_scripts_from_html(html):
    scripts = []
    for m in re.finditer(r"<script\b([^>]*)>(.*?)</script>", html, re.S | re.I):
        attrs, body = m.group(1), m.group(2)
        if re.search(r"\bsrc\s*=", attrs, re.I):
            continue
        if re.search(r"type\s*=\s*[\"\x27](?!text/javascript|application/javascript|module)", attrs, re.I):
            continue
        body = body.strip()
        if body:
            scripts.append(body)
    return scripts

def load_corpus(path):
    items = []
    if path.endswith(".har"):
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            har = json.load(f)
        for idx, entry in enumerate(har.get("log", {}).get("entries", [])):
            url = entry.get("request", {}).get("url", f"entry_{idx}")
            resp = entry.get("response", {})
            content = resp.get("content", {})
            mime = (content.get("mimeType") or "").lower()
            text = content.get("text") or ""
            if content.get("encoding") == "base64":
                import base64
                try: text = base64.b64decode(text).decode("utf-8", errors="ignore")
                except Exception: text = ""
            if not text:
                continue
            if "javascript" in mime or url.split("?")[0].endswith(".js"):
                items.append((f"har_{idx}_{os.path.basename(urllib.parse.urlparse(url).path) or bundle.js}", text))
            elif "html" in mime:
                for si, sc in enumerate(extract_scripts_from_html(text)):
                    items.append((f"har_{idx}_inline_{si}.js", sc))
    elif os.path.isdir(path):
        for fn in sorted(os.listdir(path)):
            fp = os.path.join(path, fn)
            if not os.path.isfile(fp): continue
            with open(fp, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
            if fn.endswith(".js"):
                items.append((fn, text))
            elif fn.endswith(".html"):
                for si, sc in enumerate(extract_scripts_from_html(text)):
                    items.append((f"{fn}_inline_{si}.js", sc))
    else:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            items.append((os.path.basename(path), f.read()))
    return items

def run_one(name, code, mode_args, timeout=20):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tf:
        tf.write("try {\n")
        tf.write(code)
        tf.write("\n} catch (e) {}\n")
        tf.write("if (typeof __flushTimers === \"function\") __flushTimers();\n")
        tf.write("print(\"HAR_ITEM_OK\");\n")
        tpath = tf.name
    try:
        cmd = [JSC] + mode_args + [SHIM, tpath]
        p = subprocess.run(cmd, env=JSC_ENV, capture_output=True, text=True, timeout=timeout)
        return p.returncode, p.stdout, p.stderr
    except subprocess.TimeoutExpired:
        return -999, "", "TIMEOUT"
    finally:
        os.unlink(tpath)

def main():
    if len(sys.argv) < 2:
        print("Usage: run_har.py <file.har|dir|file.js> [--combined]")
        sys.exit(1)
    target = sys.argv[1]
    combined = "--combined" in sys.argv
    items = load_corpus(target)
    print(f"Loaded {len(items)} JS items from {target}")
    if not items:
        sys.exit(0)
    if combined:
        all_code = "\n;\n".join(f"try {{\n{c}\n}} catch (e) {{}}" for _, c in items)
        items = [("COMBINED_ALL", all_code)]

    jit_args = ["--useJIT=true", "--thresholdForJITAfterWarmUp=0", "--thresholdForJITSoon=0"]
    llint_args = ["--useJIT=false"]
    crashes = 0
    for name, code in items:
        rc_j, out_j, err_j = run_one(name, code, jit_args)
        if rc_j != 0 or "HAR_ITEM_OK" not in out_j:
            rc_l, out_l, err_l = run_one(name, code, llint_args)
            print(f"[FAIL] {name} ({len(code)} bytes): JIT rc={rc_j} vs LLInt rc={rc_l}")
            if err_j:
                print(err_j[:1500])
            crashes += 1
        else:
            print(f"[PASS] {name} ({len(code)} bytes)")
    print(f"SUMMARY: {len(items)-crashes}/{len(items)} passed, {crashes} failed/crashed")
    sys.exit(1 if crashes else 0)

if __name__ == "__main__":
    main()
