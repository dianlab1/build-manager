// Change the version with every release, or phones keep the old files
const CACHE_PREFIX = "paint-inventory-";
const CACHE_NAME = CACHE_PREFIX + "v6.0";

// The text reader is large and rarely changes, so it has its own cache
// that survives app updates. It fills up when Add paint is first opened.
const SCANNER_PREFIX = "hobby-lair-scanner-";
const SCANNER_CACHE = SCANNER_PREFIX + "5.1.1";
const SCANNER_PATH = "/lib/tesseract/";

// Every file a page loads must be listed here, or that page breaks offline
const urlsToCache = [
    "./",
    "index.html",
    "upload-paint.html",
    "paint-inventory.html",
    "build-inventory.html",
    "upload-build.html",
    "manifest.json",
    "style.css",
    "ui.js",
    "sw-register.js",
    "storage.js",
    "backup.js",
    "main.js",
    "upload-paint.js",
    "paint-color.js",
    "paint-inventory.js",
    "upload-build.js",
    "build-inventory.js",
    "lib/tesseract/tesseract.min.js",
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/apple-touch-icon.png",
    "images/workshop.webp",
    "images/ui-icons.svg",
    "fonts/barlow-latin-400-normal.woff2",
    "fonts/barlow-latin-600-normal.woff2",
    "fonts/barlow-condensed-latin-600-normal.woff2",
    "fonts/barlow-condensed-latin-700-normal.woff2"
];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            // "reload" skips the browser's own cache, which may hold old files
            return cache.addAll(urlsToCache.map(function (url) {
                return new Request(url, { cache: "reload" });
            }));
        })
    );
});

self.addEventListener("fetch", function (event) {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== "GET" || url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(answer(event, request, url));
});

async function answer(event, request, url) {
    const isPage = request.mode === "navigate";
    const appCache = await caches.open(CACHE_NAME);
    const saved = await appCache.match(request, { ignoreSearch: isPage });

    if (saved) {
        return saved;
    }

    if (url.pathname.includes(SCANNER_PATH)) {
        return answerScannerFile(event, request);
    }

    try {
        return await fetch(request);
    } catch (error) {
        if (isPage) {
            return appCache.match("index.html");
        }
        throw error;
    }
}

async function answerScannerFile(event, request) {
    const cache = await caches.open(SCANNER_CACHE);
    const saved = await cache.match(request);

    if (saved) {
        return saved;
    }

    const response = await fetch(request);

    if (response.status === 200) {
        event.waitUntil(cache.put(request, response.clone()).catch(function (error) {
            console.error("Scanner file not saved for offline use:", error);
        }));
    }

    return response;
}

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (cacheNames) {
            return Promise.all(
                cacheNames.map(function (cacheName) {
                    // Other apps can share this address, so only touch our own caches
                    const isOurs =
                        cacheName.startsWith(CACHE_PREFIX) ||
                        cacheName.startsWith(SCANNER_PREFIX);

                    if (isOurs && cacheName !== CACHE_NAME && cacheName !== SCANNER_CACHE) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(function () {
            return self.clients.claim();
        })
    );
});

// Only takes over when the page explicitly tells it to
self.addEventListener("message", function (event) {
    if (event.data && event.data.type === "SKIP_WAITING") {
        self.skipWaiting();
    }
});
