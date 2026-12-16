// CapiGuard · neutral replacement for Google Publisher Tag. MIT License.
(function () {
  "use strict";
  const noop = function () {};
  const chain = target => new Proxy(target, {
    get(object, key) {
      if (key in object) return object[key];
      return function () { return chain({}); };
    },
  });
  const slot = () => chain({
    getSlotElementId: () => "", getAdUnitPath: () => "", getTargeting: () => [], getTargetingKeys: () => [],
    getResponseInformation: () => null, getSizes: () => [],
  });
  const pubads = chain({
    addEventListener: () => pubads, removeEventListener: () => pubads, getSlots: () => [], getTargeting: () => [],
    getTargetingKeys: () => [], isInitialLoadDisabled: () => false, refresh: noop, display: noop,
  });
  const run = callback => { try { if (typeof callback === "function") callback(); } catch {} };
  const previous = window.googletag && Array.isArray(window.googletag.cmd) ? window.googletag.cmd : [];
  const googletag = chain({
    apiReady: true, pubadsReady: true,
    cmd: { push: (...callbacks) => { callbacks.forEach(run); return 0; } },
    pubads: () => pubads, companionAds: () => chain({}), content: () => chain({}),
    defineSlot: slot, defineOutOfPageSlot: slot, destroySlots: () => true, display: noop,
    enableServices: noop, getVersion: () => "", sizeMapping: () => chain({ build: () => [] }),
  });
  window.googletag = googletag;
  previous.forEach(run);
})();
