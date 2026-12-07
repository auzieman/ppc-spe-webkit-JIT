# PowerPC32 / SPE JavaScript JIT (AmigaOne A1222+ / e500v2)

Native **32-bit Big-Endian PowerPC SPE (`powerpcspe`, Freescale e500v2)** **LLInt + Baseline JIT** backend for **WebKitGTK / JavaScriptCore 2.52.6**, tested on real **AmigaOne A1222+ (Tabor)** hardware (dual-core 1.2 GHz NXP P1022 e500v2 SPE, Radeon Polaris RX 550) running Midori / WebKitGTK.

> Previously, `powerpcspe` had to fall back to WebKit's slow C++ `C_LOOP` interpreter with no JIT. This patchset adds a native PowerPC32/SPE `offlineasm` LLInt backend and full Baseline JIT + Inline Cache + YARR RegExp JIT support.

## Repository Layout

- [`webkit/`](webkit/) — Standalone `tabor-ppc-spe-jit.patch` for WebKitGTK 2.52.6 + build & runtime notes
- [`harness/`](harness/) — Reusable JS engine test harness (HAR/live-site JS runner with DOM shim, mixed-tier LLInt ↔ JIT interop tests, and browser TTFB/DOM/Paint timing page)
- [`spidermonkey/`](spidermonkey/) — Planned PowerPC32/SPE JIT & harness port for SpiderMonkey

## Target Hardware & ABI Highlights

The e500v2 (`powerpcspe`, `powerpc-linux-gnuspe`) has **no classic PowerPC FPRs (`f0..f31`)**. Instead, 64-bit IEEE-754 doubles live in the 64-bit SPE upper+lower halves of GPRs (`r0..r31`) using SPE instructions (`evldd`, `evstdd`, `efdadd`, `efdsub`, `efdmul`, `efddiv`, `efdcmp*`, `evmergehi`/`evmergelo`), with the **PowerPC32 SysV Big-Endian ABI**:

- **Big-endian `JSVALUE32_64`:** `TagOffset = 0`, `PayloadOffset = 4`. C++ `EncodedJSValue` (`int64_t`) and `double` return in `(r3 = high/tag, r4 = low/payload)`; JSC `JSValueRegs` expects `(payloadGPR = r3, tagGPR = r4)`.
- **Even-register-pair alignment:** 64-bit `EncodedJSValue` and `double` C++ arguments align to even GPR pairs (`r3:r4`, `r5:r6`, `r7:r8`, `r9:r10`).
- **Stack arguments:** SysV PPC32 reserves `[sp+0]` (backchain) and `[sp+4]` (callee LR save slot), so stack-spilled C arguments start at `[sp+8]` (`POKE_ARGUMENT_OFFSET = 2`, `maxFrameExtentForSlowPathCall = 40`).
- **C++ structs by value:** `powerpc-linux-gnuspe-g++` passes C++ structs/classes (including 4-byte `JSC::PropertyName` in DOM custom getters/setters) by pointer.
- **Big-endian 64-bit GC FreeList:** `FreeCell::scrambledBits ^ FreeList::m_secret` stores `lengthInBytes` at `+0` (upper 32 bits) and `offsetToNext` at `+4` (lower 32 bits).
- **Branch range safety:** Functions whose Baseline JIT code exceeds PowerPC's ±32 MB relative branch (`b rel26`) limit gracefully fall back to LLInt instead of aborting.

## Verified Results on AmigaOne A1222+ (1.2 GHz e500v2 SPE)

### Standalone `jsc` Forced-JIT (`--thresholdForJITAfterWarmUp=0 --thresholdForJITSoon=0`) & Mixed-Tier Suites
| Suite | Result | Notes |
|---|---|---|
| **SunSpider (26 tests)** | **26 / 26 PASS** | `regexp-dna`: 1770 ms (LLInt) → **1110 ms (JIT, 1.6×)**; `bitops-nsieve-bits`: 1126 ms → **999 ms** |
| **Octane (applicable JS)** | **12 / 12 PASS** | Richards (39.7), DeltaBlue (57.7), Crypto (98.3), RayTrace (61.1), EarleyBoyer (230), RegExp (46.2), Splay/SplayLatency (311/741), NavierStokes (134), CodeLoad (838), GameBoy (351), Box2D (61.2), PdfJS (443) |
| **YouTube live JS bundles** | **41 / 41 PASS** | Includes 10.97 MB `kevlar_base_module`/`kevlar_main_module`, `webcomponents-sd.js`, `spf.js` (forced-JIT + mixed-tier) |
| **Google live JS bundles** | **15 / 15 PASS** | Plus 120s zero-crash on the 19.2 MB Google Closure bundle |
| **Mixed-tier LLInt ↔ JIT** | **PASS** | `test_tier_interop.js`, `test_osr_return.js`, `test_varargs_interop.js`, `test_resolve_scope.js` |

### Real Browser (`MiniBrowser` / `Midori` on WebKitGTK 2.52.6, Polaris RX 550)
- **`https://www.google.com` (60s soak):** Single `WebKitWebProcess` stayed alive the full 60s, settled to ~57% CPU / 239 MB RSS, **zero crashes**.
- **`https://auzietek.com` (60s soak):** Single `WebKitWebProcess`, **zero crashes**.
- **Interactive Midori browsing:** Live search & AI chat pages render and respond smoothly on `:0`.
- **DOM + Paint benchmark (`harness/timing.html`, 400 styled cards + 80k-iter compute, `JSC_useJIT=1`):**
  - **TTFB:** `420 ms`
  - **JS + 400 DOM cards build:** `488 ms`
  - **DOMContentLoaded:** `1,450 ms`
  - **TTLB (`loadEventEnd`):** `1,753 ms`
  - **First 2 Painted Frames (`2×rAF`):** `3,018 ms`
