# WebKitGTK 2.52.6 PowerPC32 / SPE LLInt + Baseline JIT

## Applying the Patch

`tabor-ppc-spe-jit.patch` applies cleanly with `-p1 -F 0` on top of upstream **WebKitGTK 2.52.6**:

```bash
tar -xf webkitgtk-2.52.6.tar.xz
cd webkitgtk-2.52.6
patch -p1 < /path/to/webkit/tabor-ppc-spe-jit.patch
```

## Build Notes (`powerpcspe`)

1. **Disable `BIND_NOW` on `powerpcspe`:**
   In Debian `debian/rules`, use `hardening=-bindnow` for `powerpcspe` to avoid multi-second dynamic linker stalls at startup on `libjavascriptcoregtk-4.1.so.0` and `libwebkit2gtk-4.1.so.0`.
2. **Fast JSC-only iteration:**
   Because `libwebkit2gtk-4.1.so.0` links dynamically to `libjavascriptcoregtk-4.1.so.0`, JIT/LLInt updates only need `JavaScriptCore` rebuilt (`ninja JavaScriptCore` or standalone `ninja jsc`).
3. **Recommended runtime wrapper on A1222+ (Polaris / radeonsi):**
   ```sh
   #!/bin/sh
   export WEBKIT_FORCE_COMPOSITING_MODE=1
   export GALLIUM_THREAD=0   # avoids radeonsi threaded-context big-endian bug
   exec /usr/bin/midori "$@"
   ```
   *(In Midori, disabling `libadblock.so` in `~/.config/midori/config` also avoids main-thread regex overhead.)*

## What the Patch Implements

- `Source/WTF/wtf/PlatformCPU.h`, `PlatformEnable.h`, `StackPointer.cpp`: enables `CPU(PPC)`, `ENABLE(JIT)`, `ENABLE(LLINT)`, and `ENABLE(YARR_JIT)` on 32-bit PowerPC SPE.
- `Source/JavaScriptCore/offlineasm/ppc.rb`, `backends.rb`, `LowLevelInterpreter*.asm`: native PowerPC32/SPE `offlineasm` LLInt backend (including SPE `evldd`/`evstdd`/`efd*` ops, `lr` SPR handling, and correct `push`/`pop` operand ordering).
- `Source/JavaScriptCore/assembler/PPCAssembler.h`, `PPCRegisters.h`, `MacroAssemblerPPC.h`: native PowerPC32/SPE assembler & macro assembler with graceful ±32 MB branch-overflow fallback.
- `Source/JavaScriptCore/jit/*` & `bytecode/InlineCacheCompiler.cpp`: full big-endian `JSVALUE32_64` + PPC32 SysV ABI marshalling (`CCallHelpers.h`, `GPRInfo.h`, `FPRInfo.h`, `RegisterSet.cpp`, `OperationResult.h`, `SpecializedThunkJIT.h`, `CallFrameShuffler.cpp`, `ThunkGenerators.cpp`, `AssemblyHelpers.cpp` big-endian GC FreeList, and DOM `PropertyName` pass-by-pointer in `InlineCacheCompiler.cpp`).
