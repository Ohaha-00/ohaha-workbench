// Ohaha 工作台 Service Worker
const CACHE_NAME = 'ohaha-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json'
];

// 安装：预缓存核心资源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// 激活：清理旧缓存
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

// 请求拦截：缓存优先，网络更新
self.addEventListener('fetch', event => {
  // 跳过非 GET 请求和 chrome-extension
  if (event.request.method !== 'GET') return;
  
  event.respondWith(
    caches.match(event.request).then(cached => {
      // 同时发起网络请求更新缓存
      const fetchPromise = fetch(event.request).then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => null);
      
      // 返回缓存（如果有），否则等网络
      return cached || fetchPromise;
    })
  );
});

// 每日自动检查更新
self.addEventListener('message', event => {
  if (event.data === 'check-update') {
    self.registration.update();
  }
});
