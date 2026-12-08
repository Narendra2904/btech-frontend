/**
 * Vercel Web Analytics & Speed Insights integration.
 * Initializes global queues and forwards window.trackEvent calls to Vercel Web Analytics.
 */
(function () {
  "use strict";

  window.va = window.va || function () {
    (window.vaq = window.vaq || []).push(arguments);
  };
  window.si = window.si || function () {
    (window.siq = window.siq || []).push(arguments);
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());

  function toVercelEventData(params) {
    if (!params || typeof params !== "object") return undefined;
    var data = {};
    var hasKeys = false;
    Object.keys(params).forEach(function (key) {
      var val = params[key];
      if (
        val === null ||
        typeof val === "string" ||
        typeof val === "number" ||
        typeof val === "boolean"
      ) {
        data[key] = val;
        hasKeys = true;
      }
    });
    return hasKeys ? data : undefined;
  }

  window.trackEvent = function (name, params) {
    try {
      window.dataLayer.push(Object.assign({ event: name }, params || {}));
      if (typeof window.gtag === "function") {
        window.gtag("event", name, params || {});
      }
      if (typeof window.va === "function") {
        var vaData = toVercelEventData(params);
        window.va("event", vaData ? { name: name, data: vaData } : { name: name });
      }
    } catch (e) {}
  };
})();
