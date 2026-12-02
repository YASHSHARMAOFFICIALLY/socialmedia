// Stands in for next/dist/build/polyfills/polyfill-module (aliased in next.config.ts).
// That module polyfills Array.prototype.at, flat, Object.hasOwn, String.prototype.trimEnd and similar,
// which every browser in Next's supported list (Chrome/Edge/Firefox 111, Safari 16.4) already has.
// Lighthouse flags it as ~14 KiB of legacy JavaScript in the first-load framework chunk.
export {};
