// Cold LLInt caller calls a function that OSR-enters Baseline JIT mid-loop and returns to LLInt!
function osrCallee(n) {
  let s = 0;
  for (let i = 0; i < n; i++) s += (i & 7);
  return s;
}

function coldApplyCaller() {
  let a = osrCallee.apply(null, [5000]);
  let b = osrCallee.apply(null, [5000]);
  return a + b;
}

print("OSR_RETURN_OK", coldApplyCaller());
