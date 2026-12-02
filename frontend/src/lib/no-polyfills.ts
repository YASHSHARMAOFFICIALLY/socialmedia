// Stands in for next/dist/build/polyfills/polyfill-module (aliased in next.config.ts).
// That module polyfills Array.prototype.at, flat, Object.hasOwn, String.prototype.trimEnd and similar,
// which every browser in Next's supported list (Chrome/Edge/Firefox 111, Safari 16.4) already has.
// Lighthouse flags it as ~14 KiB of legacy JavaScript in the first-load framework chunk.
// The one exception is URL.canParse (Chrome 120, Firefox 115, Safari 17), which Next itself calls.
if (typeof URL !== "undefined" && !("canParse" in URL)) {
  Object.defineProperty(URL, "canParse", {
    configurable: true,
    writable: true,
    value: (url: string | URL, base?: string | URL) => {
      try {
        return !!new URL(url, base);
      } catch {
        return false;
      }
    },
  });
}

export {};
