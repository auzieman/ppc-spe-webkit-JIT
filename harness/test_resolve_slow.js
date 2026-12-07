var gVar = 10;
let gLet = 20;
globalThis.gProp = 40;

function readGlobals() {
  return gVar + gLet + gProp + (typeof unres === "undefined" ? 0 : unres);
}

// Warm up & JIT compile readGlobals
let s = 0;
for (let i = 0; i < 50; i++) s += readGlobals();

// Now bump globalLexicalBindingEpoch via indirect eval("let ...")!
(0, eval)("let bumpedEpochVar = 123;");
// And define previously unresolved global!
(0, eval)("let unres = 7;");

for (let i = 0; i < 50; i++) s += readGlobals();
print("RESOLVE_SLOW_OK", s);
