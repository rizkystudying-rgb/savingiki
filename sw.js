var KH_CACHE = 'kotakhub-shell-v6';
var KH_ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(KH_CACHE).then(function(cache) {
      return cache.addAll(KH_ASSETS);
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== KH_CACHE; }).map(function(k) { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = req.url || '';
  // Jangan cache panggilan API dinamis (Apps Script, GitHub API, MyQuran, Geocode, IP)
  if (
    url.indexOf('script.google.com') !== -1 ||
    url.indexOf('script.googleusercontent.com') !== -1 ||
    url.indexOf('api.github.com') !== -1 ||
    url.indexOf('kotakhub-config.json') !== -1 ||
    url.indexOf('api.myquran.com') !== -1 ||
    url.indexOf('bigdatacloud.net') !== -1 ||
    url.indexOf('nominatim.openstreetmap.org') !== -1 ||
    url.indexOf('geojs.io') !== -1 ||
    url.indexOf('ipwho.is') !== -1
  ) {
    return;
  }
  // Network-first untuk HTML/shell agar update GitHub Pages selalu masuk saat online,
  // dan fallback instan ke cache saat offline / tanpa kuota.
  if (req.mode === 'navigate' || url.indexOf(self.location.origin) === 0) {
    event.respondWith(
      fetch(req).then(function(res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(KH_CACHE).then(function(cache) {
            cache.put(req, copy);
          });
        }
        return res;
      }).catch(function() {
        return caches.match(req).then(function(cached) {
          return cached || caches.match('./index.html') || caches.match('./');
        });
      })
    );
  }
});
