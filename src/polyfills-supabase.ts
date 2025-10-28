// Polyfill pour Buffer dans le navigateur
(window as any).global = window;
(window as any).Buffer = (window as any).Buffer || {};
(window as any).process = (window as any).process || {
  env: {},
  nextTick: (fn: Function) => setTimeout(fn, 0)
};