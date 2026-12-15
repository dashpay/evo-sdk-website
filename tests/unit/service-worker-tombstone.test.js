import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

// Run the real service-worker-simple.js against a fake service worker global.
function loadServiceWorker(cacheNames) {
  const listeners = {};
  const deleted = [];
  const registration = { unregister: vi.fn(async () => true) };
  const self = {
    registration,
    skipWaiting: vi.fn(),
    addEventListener: (type, handler) => { listeners[type] = handler; },
  };
  const caches = {
    keys: vi.fn(async () => cacheNames),
    delete: vi.fn(async name => { deleted.push(name); return true; }),
  };
  vm.runInNewContext(read('public/service-worker-simple.js'), { self, caches });
  return { listeners, deleted, registration, self };
}

describe('service-worker-simple.js tombstone', () => {
  it('only reacts to install/activate and has no fetch handler (never serves from a cache)', () => {
    const { listeners } = loadServiceWorker([]);
    expect(Object.keys(listeners).sort()).toEqual(['activate', 'install']);
  });

  it('activates immediately on install', () => {
    const { listeners, self } = loadServiceWorker([]);
    listeners.install();
    expect(self.skipWaiting).toHaveBeenCalled();
  });

  it('deletes the old evo-sdk/wasm-sdk caches, leaves others, then unregisters itself', async () => {
    const { listeners, deleted, registration } = loadServiceWorker([
      'evo-sdk-cache-v3', 'evo-sdk-cache-v1', 'wasm-sdk-cache-v2', 'someone-elses-cache',
    ]);
    let pending;
    listeners.activate({ waitUntil: promise => { pending = promise; } });
    await pending;
    expect(deleted.sort()).toEqual(['evo-sdk-cache-v1', 'evo-sdk-cache-v3', 'wasm-sdk-cache-v2']);
    expect(registration.unregister).toHaveBeenCalledTimes(1);
  });
});

describe('no page registers a service worker any more', () => {
  it.each([
    'public/src/main.js',
    'public/index.html',
    'public/playground.html',
    'scripts/generate_docs.py',
  ])('%s does not call serviceWorker.register', path => {
    expect(read(path)).not.toMatch(/serviceWorker\s*\.\s*register/);
  });
});
