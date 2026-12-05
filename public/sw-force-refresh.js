self.addEventListener('activate', (event) => {
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => Promise.all(
        windowClients.map((client) => {
          const url = new URL(client.url);
          if (url.origin !== self.location.origin || !url.pathname.startsWith('/staff')) {
            return Promise.resolve();
          }
          return client.navigate(client.url).catch(() => undefined);
        }),
      )),
  );
});
