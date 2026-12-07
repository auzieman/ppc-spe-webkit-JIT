function target(a, b, c, d, e) { return (a||0)+(b||0)+(c||0)+(d||0)+(e||0); }
const bound1 = target.bind(null, 10);
const bound5 = target.bind(null, 1, 2, 3, 4);
const prox = new Proxy(target, { apply(fn, thisArg, args) { return fn.apply(thisArg, args); } });

// Warm up targets & bound functions
for (let i = 0; i < 300; i++) {
  target(1,2,3,4,5);
  bound1(1,2,3,4);
  bound5(5);
  prox(1,2,3,4,5);
}

// Cold LLInt caller doing op_call_varargs across every callee type!
function coldVarargs() {
  let a = [1, 2, 3, 4, 5];
  let r = 0;
  r += target.apply(null, a);
  r += bound1.apply(null, [2, 3, 4, 5]);
  r += bound5.apply(null, [5]);
  r += prox.apply(null, a);
  r += Math.max.apply(null, a);
  r += Array.prototype.concat.apply([], [[1,2],[3,4]]).length;
  // Polymorphic varargs callsite in cold LLInt
  let fns = [target, bound1, bound5, prox, Math.max];
  for (let i = 0; i < fns.length; i++) {
    r += fns[i].apply(null, [1, 2]);
  }
  return r;
}

print("VARARGS_INTEROP_OK", coldVarargs());
