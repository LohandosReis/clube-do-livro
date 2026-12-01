const CACHE_NAME = 'clube-do-livro-shell-v11';
const SHELL_FILES = [
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './src/css/style.css',
  './src/js/core/config.js',
  './src/js/auth/auth.js',
  './src/js/livros/api.js',
  './src/js/livros/escritores.js',
  './src/js/comunidade/interacoes.js',
  './src/js/leitura/progresso.js',
  './src/js/leitura/cartao.js',
  './src/js/leitura/estante-pessoal.js',
  './src/js/ui/perfis.js',
  './src/js/ui/notificacoes.js',
  './src/js/ui/metricas.js',
  './src/js/ui/biblioteca.js',
  './src/js/ui/visitas.js',
  './src/js/app.js'
];
const SHELL_URLS = new Set(
  SHELL_FILES.map(file => new URL(file, self.registration.scope).href)
);
const INDEX_URL = new URL('./index.html', self.registration.scope);
const CACHE_PREFIX = 'clube-do-livro-shell-';

self.addEventListener('push', event => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch {
    dados = { titulo: 'Clube do Livro', mensagem: 'Você tem uma nova atividade.' };
  }

  const tipo = dados.tipo || 'postagem';
  const emojis = {
    comentario: '💬',
    resposta: '↩️',
    curtida: '❤️',
    progresso: '📊',
    postagem: '📚',
    indicacao: '📌',
    resenha: '✍️'
  };
  const titulo = `${emojis[tipo] || '🔔'} ${dados.titulo || 'Nova notificação'}`;
  const opcoes = {
    body: dados.mensagem || 'Abra o app para ver os detalhes.',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    data: { url: dados.url_destino || './' },
    tag: dados.tag || `clube-${Date.now()}`
  };

  event.waitUntil(self.registration.showNotification(titulo, opcoes));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const destino = event.notification.data?.url || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
      for (const cliente of lista) {
        if ('focus' in cliente) {
          cliente.navigate(destino);
          return cliente.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(destino);
    })
  );
});

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(INDEX_URL, response.clone());
        return response;
      } catch {
        const cachedPage = await cache.match(INDEX_URL);
        return cachedPage || Response.error();
      }
    })());
    return;
  }

  if (!SHELL_URLS.has(requestUrl.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cachedAsset = await cache.match(request);

    const networkUpdate = fetch(request)
      .then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      })
      .catch(() => new Response('', { status: 503 }));

    return cachedAsset || networkUpdate || Response.error();
  })());
});
