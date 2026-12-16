// Service worker for the home-screen (PWA) version on GitHub Pages. It is only registered on https pages that aren't
// inside a frame (index.html checks), so the Electron app (app://) and the Artifact preview (an iframe) never use it.
// - The page (index.html) is network first: a new build shows up on the next launch with a connection, and the
//   cached copy runs offline.
// - Icons, the manifest and the audio are cache first. Bump VERSION when a music file or icon changes, so phones
//   fetch the new one.
// - The music plays through <audio>, and iPhones ask for it in byte ranges. A cached file answers those with a
//   206 slice; an uncached one goes to the network and the whole file is cached in the background.
const VERSION = "v1";
const CORE = "cza-core-" + VERSION, MEDIA = "cza-media-" + VERSION, FONTS = "cza-fonts";
const CORE_FILES = ["./", "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/favicon-32.png"];
const MEDIA_FILES = ["music/menu.mp3", "music/night.mp3", "music/boss.mp3", "music/arcade.mp3", "music/endless.mp3",
  "music/sfx/zap.mp3", "music/sfx/flame.mp3"].concat([1, 2, 3, 4, 5, 6].map(i => "music/sfx/groan" + i + ".mp3"));

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(CORE_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keep = [CORE, MEDIA, FONTS];
    for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
  // Fill the audio cache in the background so the music works offline too. Not awaited: the game doesn't wait on it.
  warmMedia();
});

let warming = null;
function warmMedia() {
  if (warming) return warming;
  warming = (async () => {
    const c = await caches.open(MEDIA);
    for (const f of MEDIA_FILES) {
      const u = new URL(f, self.registration.scope).href;
      if (await c.match(u)) continue;
      try { const r = await fetch(u); if (r.ok && r.status === 200) await c.put(u, r); } catch (err) { /* offline: try again later */ }
    }
  })().finally(() => { warming = null; });
  return warming;
}

self.addEventListener("message", e => { if (e.data === "warm") warmMedia(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) { e.respondWith(page(req)); return; }
    if (/\.mp3$/.test(url.pathname)) { e.respondWith(media(req, url)); return; }
    e.respondWith(cacheFirst(req, CORE));
    return;
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") e.respondWith(fontCache(req));
});

async function page(req) {
  const c = await caches.open(CORE);
  try {
    const r = await fetch(req, { cache: "no-cache" });
    if (r.ok) c.put("./", r.clone());
    return r;
  } catch (err) {
    return (await c.match("./")) || (await c.match(req, { ignoreSearch: true })) || Response.error();
  }
}

async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok && r.status === 200) c.put(req, r.clone());
  return r;
}

async function media(req, url) {
  const c = await caches.open(MEDIA);
  const key = url.origin + url.pathname;
  const hit = await c.match(key);
  const range = req.headers.get("range");
  if (hit) return range ? slice(hit, range) : hit;
  if (range) {
    // Let the browser stream it as usual, and cache the whole file for next time.
    const r = fetch(req);
    r.then(() => fetch(key)).then(full => { if (full.ok && full.status === 200) return c.put(key, full); }).catch(() => {});
    return r;
  }
  const r = await fetch(req);
  if (r.ok && r.status === 200) c.put(key, r.clone());
  return r;
}

async function slice(res, range) {
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = 0, end = size - 1;
  if (m) {
    if (m[1] === "" && m[2] !== "") { start = Math.max(0, size - Number(m[2])); }
    else { start = Number(m[1] || 0); if (m[2] !== "") end = Math.min(size - 1, Number(m[2])); }
  }
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { "Content-Type": res.headers.get("Content-Type") || "audio/mpeg", "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + size, "Accept-Ranges": "bytes" }
  });
}

async function fontCache(req) {
  const c = await caches.open(FONTS);
  const hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}
