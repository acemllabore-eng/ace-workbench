/* ACE Workbench service worker: keeps the panel and every app page on the device so the Workbench opens with no signal.
   Only files from this site are kept. Google Sheet sync (script.google.com) and satellite tiles always go to the network.
   VERSION is stamped by build-pages.py from the files' content; a new VERSION makes phones fetch the new files. */
const VERSION = "e1ddb94b54e8";
const CACHE = "aw-" + VERSION;
const FILES = [
  "./", "index.html", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/logo.svg", "icons/favicon-64.png",
  "apps/dashboard.html", "apps/unit-desk.html", "apps/staff-guide.html", "apps/suggestions.html", "apps/scanner.html","apps/time-log.html", "apps/calendar.html", "apps/chat.html", "apps/databases.html", "apps/claim-monitor.html", "apps/fx/fx.css", "apps/fx/fx.js", "apps/fx/diagram.css", "apps/fx/diagram-srdesk.css", "apps/fx/diagram-srflow.css", "apps/fx/table-tools.js", "apps/sr-desk.html", "apps/sr-dashboard.html", "apps/rss-desk.html", "apps/nl-desk.html", "apps/change-log.html", "apps/award-limit.html", "apps/submitted-attachments.html", "apps/title-to-shapefile.html",
  "apps/vendor/leaflet.css", "apps/vendor/leaflet.js", "apps/vendor/proj4.js", "apps/vendor/fflate.js",
  "apps/vendor/pdfjs/pdf.min.mjs", "apps/vendor/pdfjs/pdf.worker.min.mjs",
  "apps/vendor/control-points.js", "apps/vendor/e2c-template.js",
  "apps/vendor/images/layers.png", "apps/vendor/images/layers-2x.png",
  "apps/vendor/images/marker-icon.png", "apps/vendor/images/marker-icon-2x.png", "apps/vendor/images/marker-shadow.png",
  // SR Desk document models (scans, names covered)
  "apps/dm/plan.jpg", "apps/dm/title1.jpg", "apps/dm/title2.jpg", "apps/dm/title3.jpg",
  "apps/dm/fnc1.jpg", "apps/dm/fnc2.jpg", "apps/dm/fnc3.jpg", "apps/dm/fnc4.jpg",
  "apps/dm/ldc.jpg", "apps/dm/profile.jpg", "apps/dm/joint.jpg", "apps/dm/award.jpg",
  "apps/dm/sym_center_creek.png", "apps/dm/sym_river_easement.png", "apps/dm/sym_shoreline_easement.jpg",
];

self.addEventListener("install", e => {
  // A file left out of the build (for example a vendor file not published) must not stop the rest from being kept.
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("aw-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // Sheets, tiles: network only, untouched
  // Page first from the device (fast, works offline), then refreshed in the background for next time.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    return r || (req.mode === "navigate" ? c.match("index.html") : Response.error());
  }));
});
