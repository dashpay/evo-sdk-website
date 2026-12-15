// Tombstone for the retired caching service worker.
//
// Earlier versions of the site registered this file as a cache-first service
// worker. It was removed (every query and transition needs the network, and it
// served stale modules), but browsers that registered it keep it until they see
// a different script at this URL. This version installs, deletes the caches the
// old worker created, and unregisters itself, after which the page is served
// straight from the network again. Nothing registers it any more.
//
// Safe to delete once the old worker can no longer be in anyone's browser.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter(name => name.startsWith('evo-sdk-cache-') || name.startsWith('wasm-sdk-cache-'))
        .map(name => caches.delete(name)),
    );
    await self.registration.unregister();
  })());
});
