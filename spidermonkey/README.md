# SpiderMonkey PowerPC32 / SPE JIT (Planned)

This directory is reserved for porting the PowerPC32/SPE (`powerpcspe`, e500v2) JIT work and ABI lessons learned from WebKit/JavaScriptCore over to **SpiderMonkey**.

The shared test harness in [`../harness/`](../harness/) (`dom_shim.js`, `run_har.py`, mixed-tier interop tests, plus Octane/SunSpider/live-site JS bundles) is designed to run against both JSC's `jsc` shell and SpiderMonkey's `js` shell.
