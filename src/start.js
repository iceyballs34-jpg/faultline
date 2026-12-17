'use strict';
(async () => {
  const libraries = [
    ['THREE', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js', 'vendor/three.min.js'],
    ['CANNON', 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js', 'vendor/cannon.min.js'],
  ];
  async function load([name, url, file]) {
    if (window[name]) return window[name];
    if (location.protocol !== 'file:' && !location.hostname.endsWith('.github.io') && navigator.onLine) {
      let timeout;
      try {
        return await Promise.race([
          import(url),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(Error('CDN timeout')), 2500);
          }),
        ]);
      } catch {
        // A local copy of the same pinned release also works offline.
      } finally {
        clearTimeout(timeout);
      }
    }
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = file;
      script.onload = resolve;
      script.onerror = () =>
        reject(Error('Missing ' + file + '. Extract the complete ZIP before opening the game.'));
      document.head.append(script);
    });
    return window[name];
  }
  try {
    const [[T, C]] = await Promise.all([
      Promise.all(libraries.map(load)),
      Promise.all([
        document.fonts.load('400 48px Anton'),
        document.fonts.load('700 48px Barlow'),
        document.fonts.ready,
      ]),
    ]);
    FL.launch(T, C);
  } catch (e) {
    console.error(e);
    document.querySelector('#deploy span').textContent = 'Unavailable';
    document.getElementById('error').textContent = e.message.includes('WebGL')
      ? 'WebGL could not start. Enable hardware acceleration in your browser and reload.'
      : e.message;
  }
})();
