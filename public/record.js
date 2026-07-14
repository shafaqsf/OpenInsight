/**
 * OpenInsight recorder — paste this on your site:
 *
 *   <script src="https://YOUR-APP/record.js"
 *           data-project-key="YOUR_PROJECT_KEY"
 *           data-endpoint="https://YOUR-APP"></script>
 *
 * It loads rrweb, captures the DOM/interaction stream plus console errors and
 * failed network calls, and ships batches to /api/ingest. No build step needed.
 */
(function () {
  "use strict";

  var script = document.currentScript;
  var PROJECT_KEY = script && script.getAttribute("data-project-key");
  var ENDPOINT =
    (script && script.getAttribute("data-endpoint")) ||
    new URL(script.src).origin;
  // Self-hosted from our own /public: some CDNs (e.g. jsDelivr) serve the
  // .cjs extension as MIME type "application/node", which browsers refuse
  // to execute as a <script src>. Serving our own copy with a .js extension
  // sidesteps that and keeps the recorder working on any customer's site.
  var RRWEB_SRC =
    (script && script.getAttribute("data-rrweb")) ||
    ENDPOINT.replace(/\/$/, "") + "/vendor/rrweb.min.js";

  if (!PROJECT_KEY) {
    console.warn("[OpenInsight] missing data-project-key; recorder disabled");
    return;
  }

  var SESSION_ID = uuid();
  var VISITOR_ID = getVisitorId();
  var FLUSH_MS = 5000;
  var buffer = [];
  var seq = 0;

  function uuid() {
    if (crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function getVisitorId() {
    try {
      var k = "oi_visitor";
      var v = localStorage.getItem(k);
      if (!v) {
        v = uuid();
        localStorage.setItem(k, v);
      }
      return v;
    } catch (_) {
      return uuid();
    }
  }

  function push(event) {
    buffer.push(event);
  }

  function flush(useBeacon) {
    if (buffer.length === 0) return;
    var batch = buffer;
    buffer = [];
    var body = JSON.stringify({
      projectKey: PROJECT_KEY,
      sessionId: SESSION_ID,
      visitorId: VISITOR_ID,
      userAgent: navigator.userAgent,
      seqStart: seq,
      events: batch,
    });
    seq += batch.length;
    var url = ENDPOINT.replace(/\/$/, "") + "/api/ingest";
    if (useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    } else {
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body,
        keepalive: true,
      }).catch(function () {
        /* swallow — never break the host page */
      });
    }
  }

  // ---- custom event helpers (structurally rrweb Custom events, type 5) ----
  function custom(tag, payload) {
    push({ type: 5, timestamp: Date.now(), data: { tag: tag, payload: payload } });
  }

  function patchConsole() {
    ["error", "warn"].forEach(function (level) {
      var orig = console[level];
      console[level] = function () {
        try {
          custom("openinsight:console", {
            level: level,
            message: Array.prototype.map
              .call(arguments, function (a) {
                return typeof a === "string" ? a : safeString(a);
              })
              .join(" "),
          });
        } catch (_) {}
        return orig.apply(console, arguments);
      };
    });
    window.addEventListener("error", function (e) {
      custom("openinsight:console", {
        level: "error",
        message: e.message + (e.filename ? " @ " + e.filename : ""),
      });
    });
    window.addEventListener("unhandledrejection", function (e) {
      custom("openinsight:console", {
        level: "error",
        message: "Unhandled promise rejection: " + safeString(e.reason),
      });
    });
  }

  function safeString(v) {
    try {
      return typeof v === "object" ? JSON.stringify(v) : String(v);
    } catch (_) {
      return String(v);
    }
  }

  function patchNetwork() {
    var origFetch = window.fetch;
    if (origFetch) {
      window.fetch = function (input, init) {
        var start = Date.now();
        var method = (init && init.method) || "GET";
        var url = typeof input === "string" ? input : input && input.url;
        return origFetch.apply(this, arguments).then(
          function (res) {
            custom("openinsight:network", {
              url: url,
              method: method,
              status: res.status,
              duration: Date.now() - start,
            });
            return res;
          },
          function (err) {
            custom("openinsight:network", {
              url: url,
              method: method,
              status: 0,
              duration: Date.now() - start,
            });
            throw err;
          },
        );
      };
    }
    var origOpen = XMLHttpRequest.prototype.open;
    var origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      this.__oi = { method: method, url: url, start: 0 };
      return origOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      var xhr = this;
      if (xhr.__oi) {
        xhr.__oi.start = Date.now();
        xhr.addEventListener("loadend", function () {
          custom("openinsight:network", {
            url: xhr.__oi.url,
            method: xhr.__oi.method,
            status: xhr.status,
            duration: Date.now() - xhr.__oi.start,
          });
        });
      }
      return origSend.apply(this, arguments);
    };
  }

  function startRecording(rrweb) {
    rrweb.record({
      emit: push,
      maskAllInputs: true, // privacy by default
      recordCanvas: false,
    });
    patchConsole();
    patchNetwork();
    setInterval(function () {
      flush(false);
    }, FLUSH_MS);
    window.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") flush(true);
    });
    window.addEventListener("pagehide", function () {
      flush(true);
    });
  }

  function loadRrweb(cb) {
    if (window.rrweb) return cb(window.rrweb);
    var s = document.createElement("script");
    s.src = RRWEB_SRC;
    s.onload = function () {
      cb(window.rrweb);
    };
    s.onerror = function () {
      console.warn("[OpenInsight] failed to load rrweb from " + RRWEB_SRC);
    };
    document.head.appendChild(s);
  }

  loadRrweb(function (rrweb) {
    if (rrweb && rrweb.record) startRecording(rrweb);
  });
})();
