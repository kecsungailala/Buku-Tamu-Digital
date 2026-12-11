// Service worker minimal: syarat agar aplikasi bisa dipasang. Tidak menyimpan cache,
// jadi data dan tampilan selalu yang terbaru.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
