// Minimal browser DOM shim so real-world HAR/page JS executes deep under standalone jsc
(function(g) {
  function makeElem(tag) {
    const attrs = Object.create(null);
    const style = new Proxy({}, { get: (t,k) => t[k] || "", set: (t,k,v) => { t[k]=v; return true; } });
    const cls = new Set();
    const el = {
      tagName: (tag || "DIV").toUpperCase(),
      nodeName: (tag || "DIV").toUpperCase(),
      nodeType: 1,
      style,
      dataset: Object.create(null),
      children: [],
      childNodes: [],
      attributes: [],
      classList: {
        add: (...a) => a.forEach(x => cls.add(x)),
        remove: (...a) => a.forEach(x => cls.delete(x)),
        contains: x => cls.has(x),
        toggle: x => cls.has(x) ? (cls.delete(x), false) : (cls.add(x), true),
      },
      getAttribute: k => attrs[k] ?? null,
      setAttribute: (k,v) => { attrs[k] = String(v); },
      removeAttribute: k => { delete attrs[k]; },
      hasAttribute: k => k in attrs,
      appendChild: c => { if (c) { el.children.push(c); el.childNodes.push(c); c.parentNode = el; c.parentElement = el; } return c; },
      insertBefore: (c) => el.appendChild(c),
      removeChild: c => c,
      remove: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
      querySelector: () => makeElem("div"),
      querySelectorAll: () => [],
      getElementsByTagName: () => [],
      getElementsByClassName: () => [],
      getBoundingClientRect: () => ({ top:0, left:0, right:100, bottom:100, width:100, height:100 }),
      cloneNode: () => makeElem(tag),
      focus: () => {},
      blur: () => {},
      innerHTML: "",
      textContent: "",
      value: "",
      id: "",
      className: "",
      parentNode: null,
      parentElement: null,
    };
    return el;
  }
  g.window = g;
  g.self = g;
  g.globalThis = g;
  g.top = g;
  g.parent = g;
  g.frames = g;
  g.innerWidth = 1280;
  g.innerHeight = 720;
  g.devicePixelRatio = 1;
  g.screen = { width: 1280, height: 720, availWidth: 1280, availHeight: 720, colorDepth: 24 };
  g.location = {
    href: "https://www.google.com/",
    protocol: "https:",
    host: "www.google.com",
    hostname: "www.google.com",
    pathname: "/",
    search: "",
    hash: "",
    origin: "https://www.google.com",
    assign: () => {},
    replace: () => {},
  };
  g.navigator = {
    userAgent: "Mozilla/5.0 (X11; Linux ppc) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
    language: "en-US",
    languages: ["en-US", "en"],
    platform: "Linux ppc",
    cookieEnabled: true,
    onLine: true,
    hardwareConcurrency: 2,
    sendBeacon: () => true,
    mediaDevices: {},
    permissions: { query: () => Promise.resolve({ state: "prompt" }) },
  };
  g.history = { length: 1, state: null, pushState: () => {}, replaceState: () => {}, back: () => {}, forward: () => {} };
  const store = Object.create(null);
  g.localStorage = g.sessionStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k,v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; },
    clear: () => { for (const k in store) delete store[k]; },
  };
  const timers = [];
  g.setTimeout = (fn) => { if (typeof fn === "function" && timers.length < 64) timers.push(fn); return timers.length; };
  g.clearTimeout = () => {};
  g.setInterval = () => 1;
  g.clearInterval = () => {};
  g.requestAnimationFrame = (fn) => { if (typeof fn === "function" && timers.length < 64) timers.push(fn); return 1; };
  g.cancelAnimationFrame = () => {};
  g.queueMicrotask = (fn) => Promise.resolve().then(fn);
  g.addEventListener = () => {};
  g.removeEventListener = () => {};
  g.dispatchEvent = () => true;
  g.matchMedia = (q) => ({ matches: false, media: q, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {} });
  g.getComputedStyle = () => new Proxy({}, { get: () => "" });
  g.performance = {
    now: () => Date.now(),
    timeOrigin: Date.now(),
    timing: { navigationStart: Date.now() - 100 },
    mark: () => {},
    measure: () => {},
    getEntriesByType: () => [],
    getEntriesByName: () => [],
    navigation: { type: 0 },
  };
  g.console = { log: () => {}, warn: () => {}, error: () => {}, info: () => {}, debug: () => {}, trace: () => {}, time: () => {}, timeEnd: () => {} };
  g.Event = function Event(t, o) { this.type = t; Object.assign(this, o); };
  g.CustomEvent = function CustomEvent(t, o) { this.type = t; this.detail = o && o.detail; };
  g.Element = function Element() {};
  g.HTMLElement = function HTMLElement() {};
  g.Node = { ELEMENT_NODE: 1, TEXT_NODE: 3, DOCUMENT_NODE: 9 };
  g.MutationObserver = function MutationObserver() { this.observe = () => {}; this.disconnect = () => {}; this.takeRecords = () => []; };
  g.IntersectionObserver = function IntersectionObserver() { this.observe = () => {}; this.disconnect = () => {}; this.unobserve = () => {}; };
  g.ResizeObserver = function ResizeObserver() { this.observe = () => {}; this.disconnect = () => {}; this.unobserve = () => {}; };
  g.PerformanceObserver = function PerformanceObserver() { this.observe = () => {}; this.disconnect = () => {}; };
  g.AbortController = function AbortController() { this.signal = { aborted: false, addEventListener: () => {} }; this.abort = () => {}; };
  g.XMLHttpRequest = function XMLHttpRequest() { this.open = () => {}; this.send = () => {}; this.setRequestHeader = () => {}; this.addEventListener = () => {}; };
  g.fetch = () => Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(""), json: () => Promise.resolve({}) });
  g.Image = function Image() { return makeElem("img"); };
  g.URL = g.URL || function URL(u) { this.href = u; this.searchParams = new Map(); };
  g.URLSearchParams = g.URLSearchParams || Map;
  g.TextEncoder = g.TextEncoder || function TextEncoder() { this.encode = s => new Uint8Array([...s].map(c => c.charCodeAt(0))); };
  g.TextDecoder = g.TextDecoder || function TextDecoder() { this.decode = () => ""; };
  g.crypto = { getRandomValues: (a) => { for (let i=0;i<a.length;i++) a[i] = (i*17+3)&255; return a; }, subtle: {} };
  const body = makeElem("body");
  const head = makeElem("head");
  const docEl = makeElem("html");
  docEl.appendChild(head); docEl.appendChild(body);
  g.document = {
    nodeType: 9,
    documentElement: docEl,
    head,
    body,
    readyState: "complete",
    visibilityState: "visible",
    hidden: false,
    cookie: "",
    title: "Google",
    domain: "www.google.com",
    URL: "https://www.google.com/",
    referrer: "",
    compatMode: "CSS1Compat",
    defaultView: g,
    currentScript: makeElem("script"),
    scripts: [],
    styleSheets: [],
    forms: [],
    images: [],
    links: [],
    createElement: (t) => makeElem(t),
    createElementNS: (ns, t) => makeElem(t),
    createTextNode: (t) => ({ nodeType: 3, textContent: t }),
    createDocumentFragment: () => makeElem("#fragment"),
    createComment: (t) => ({ nodeType: 8, textContent: t }),
    getElementById: () => makeElem("div"),
    getElementsByTagName: () => [makeElem("script")],
    getElementsByClassName: () => [],
    querySelector: () => makeElem("div"),
    querySelectorAll: () => [],
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    hasFocus: () => true,
  };
  g.__flushTimers = function() {
    let n = 0;
    while (timers.length && n < 64) {
      const fn = timers.shift();
      try { fn(); } catch (e) {}
      n++;
    }
  };
})(this);
