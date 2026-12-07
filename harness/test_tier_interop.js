// Mixed-tier LLInt <-> Baseline JIT boundary test:
// Cold LLInt caller invokes hot Baseline-JIT callee across every call/return/unwind path!

function hotAdd(a, b, c, d) {
  let s = (a|0) + (b|0) + (c|0) + (d|0);
  for (let i = 0; i < 5; i++) s += i;
  return s;
}

function hotVarargs(...args) {
  let s = 0;
  for (let i = 0; i < args.length; i++) s += (args[i] | 0);
  return s;
}

function hotUnderApplied(a, b, c, d, e) {
  return (a || 0) + (b || 0) + (c || 0) + (d || 0) + (e || 0);
}

function hotThrower(flag) {
  if (flag) throw new Error("boom");
  return 42;
}

function HotCtor(a, b, c) {
  this.sum = (a|0) + (b|0) + (c|0);
}

function hotTailTarget(x) {
  "use strict";
  return x * 2 + 1;
}

function hotTailCaller(x) {
  "use strict";
  return hotTailTarget(x);
}

// Warm up ONLY the callees so they compile to Baseline JIT while callers stay in LLInt!
for (let i = 0; i < 300; i++) {
  hotAdd(1, 2, 3, 4);
  hotVarargs(1, 2, 3, 4, 5);
  hotUnderApplied(1, 2);
  hotThrower(false);
  new HotCtor(1, 2, 3);
  hotTailCaller(i);
}

// Now call each hot JIT callee ONCE from a cold LLInt function (never warmed up!)
function coldCallerDirect() {
  let r1 = hotAdd(10, 20, 30, 40);
  let r2 = hotAdd(1, 2, 3, 4);
  return r1 + r2;
}

function coldCallerApply() {
  let args = [10, 20, 30, 40];
  let r1 = hotAdd.apply(null, args);
  let r2 = hotVarargs.apply(null, [1, 2, 3, 4, 5, 6]);
  let r3 = hotUnderApplied.apply(null, [7]); // arityFixup + varargs!
  return r1 + r2 + r3;
}

function coldCallerSpread() {
  let args = [1, 2, 3, 4, 5];
  let r1 = hotVarargs(...args);
  let r2 = hotAdd(...[2, 3, 4, 5]);
  return r1 + r2;
}

function coldCallerConstruct() {
  let o1 = new HotCtor(3, 4, 5);
  let args = [6, 7, 8];
  let o2 = new HotCtor(...args);
  return o1.sum + o2.sum;
}

function coldCallerException() {
  let caught = 0;
  try {
    hotThrower(true);
  } catch (e) {
    caught = 1;
  }
  try {
    hotThrower.apply(null, [true]);
  } catch (e) {
    caught += 10;
  }
  return caught;
}

function coldCallerTail() {
  "use strict";
  let a = hotTailCaller(20);
  let b = hotTailCaller.apply(null, [30]);
  return a + b;
}

// Also test JIT caller calling a COLD LLInt callee!
function coldCallee(a, b, c) {
  return a + b + c;
}
function hotCallerOfCold(fn) {
  let s = 0;
  for (let i = 0; i < 10; i++) s += fn(1, 2, 3);
  return s;
}
for (let i = 0; i < 300; i++) hotCallerOfCold((a,b,c) => a+b+c);

let out = [
  coldCallerDirect(),
  coldCallerApply(),
  coldCallerSpread(),
  coldCallerConstruct(),
  coldCallerException(),
  coldCallerTail(),
  hotCallerOfCold(coldCallee),
];
print("TIER_INTEROP_OK", out.join(","));
