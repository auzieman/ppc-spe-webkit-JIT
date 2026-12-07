var gVar = 10;
let gLet = 20;
const gConst = 30;
globalThis.gProp = 40;

// 1. ClosureVar + eval (WithVarInjectionChecks)
function makeClosure(x) {
  let y = x + 1;
  var z = x + 2;
  return function inner(useEval) {
    if (useEval) eval("var injected = 99;");
    return x + y + z + gVar + gLet + gConst + gProp;
  };
}

// 2. Dynamic scope via with()
function testWith(obj) {
  let local = 5;
  with (obj) {
    return a + b + local + gVar + gLet + gProp;
  }
}

// 3. Global property added/deleted to invalidate globalLexicalBindingEpoch
function testEpoch() {
  return gVar + gLet + gConst + gProp;
}

// 4. Deep closure chain (>= 8 levels to hit localScopeDepth >= 8 loop!)
function deepClosure() {
  let d0 = 1;
  return (function() { let d1 = 2;
  return (function() { let d2 = 3;
  return (function() { let d3 = 4;
  return (function() { let d4 = 5;
  return (function() { let d5 = 6;
  return (function() { let d6 = 7;
  return (function() { let d7 = 8;
  return (function() { let d8 = 9;
  return (function() { let d9 = 10;
    return () => d0 + d1 + d2 + d3 + d4 + d5 + d6 + d7 + d8 + d9;
  })(); })(); })(); })(); })(); })(); })(); })(); })();
}

// 5. Proxy in with()
const pObj = new Proxy({ a: 100, b: 200 }, {
  has(t, k) { return k in t; },
  get(t, k) { return t[k]; }
});

const f = makeClosure(1);
const deep = deepClosure();
let total = 0;
for (let i = 0; i < 200; i++) {
  total += f(i === 50);
  total += testWith({ a: 1, b: 2 });
  total += testWith(pObj);
  total += testEpoch();
  total += deep();
}
print("RESOLVE_SCOPE_OK", total);
