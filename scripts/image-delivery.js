// Embedded before stylesheets by sync_image_delivery.py. Keep all URLs in the
// original HTML usable with scripts off, offline and on development hosts.
(() => {
  'use strict';
  const hosts = ['https://ai-xiaomin.onrender.com', 'https://smwswk.github.io'];
  const home = hosts.indexOf(location.origin);
  const preload = document.querySelector('link[imagesrcset]');
  if (home < 0 || !('loading' in HTMLImageElement.prototype) || !window.IntersectionObserver) {
    if (preload) preload.media = 'all';
    return;
  }
  const key = 'studio.imageRoute.v1';
  const ttl = 10 * 60 * 1000;
  const connection = navigator.connection;
  const network = () => connection?.type || connection?.effectiveType || '';
  const saving = () => !!connection?.saveData;
  let best = home, expires = 0, generation = 0, changing = false;
  let healthy = new Set();
  const now = Date.now();
  try {
    const last = JSON.parse(localStorage.getItem(key));
    if (last && (last.site === 0 || last.site === 1) && last.network === network()
        && last.until > now && last.until <= now + ttl && !saving()) {
      best = last.site;
      expires = last.until;
      healthy.add(best);
    }
  } catch {}
  function remember(site, duration) {
    best = site;
    expires = Date.now() + duration;
    healthy.add(site);
    try {
      localStorage.setItem(key, JSON.stringify({site, until:expires, network:network()}));
    } catch {}
  }
  // Both endpoints serve the same 214-byte mark. Image decoding also rejects
  // captive portal HTML. A slow or unreachable host never blocks the first frame.
  function measure() {
    if (changing || saving() || Date.now() < expires || navigator.onLine === false) return;
    const round = ++generation;
    changing = true;
    const sample = '/studio/mark.svg?route=' + Math.floor(Date.now() / ttl);
    const done = [false, false], elapsed = [Infinity, Infinity];
    const start = performance.now();
    function finish() {
      if (generation !== round || !changing) return;
      changing = false;
      if (!healthy.size) {
        expires = Date.now() + 30000;
        return;
      }
      const other = 1 - home;
      remember(elapsed[other] + 100 < elapsed[home] ? other : home, ttl);
    }
    healthy = new Set();
    hosts.forEach((origin, i) => {
      const probe = new Image();
      probe.referrerPolicy = 'no-referrer';
      probe.fetchPriority = 'low';
      probe.onload = probe.onerror = event => {
        if (generation !== round || !changing) return;
        done[i] = true;
        if (event.type === 'load' && probe.naturalWidth) {
          healthy.add(i);
          elapsed[i] = performance.now() - start;
          setTimeout(finish, 110);
        }
        if (done[1 - i]) finish();
      };
      probe.src = origin + sample;
    });
    setTimeout(finish, 3200);
  }
  function changed() {
    generation++;
    changing = false;
    best = home;
    expires = 0;
    healthy.clear();
    try { localStorage.removeItem(key); } catch {}
    measure();
  }
  let networkID = network();
  connection?.addEventListener?.('change', () => {
    if (networkID === network()) return;
    networkID = network();
    changed();
  });
  window.addEventListener('online', changed);
  // Keep responsive selection native. Limit only small-screen previews to
  // roughly 2 device pixels per CSS pixel (1 on a data-saving connection).
  function sizes(value) {
    const scale = (saving() ? 1 : 2) / (devicePixelRatio || 1);
    const slot = value?.match(/([\d.]+)vw/);
    if (!slot || scale >= 1) return value;
    return '(max-width:480px) ' + (Number(slot[1]) * scale).toFixed(2) + 'vw, ' + value;
  }
  function choices(set, site) {
    return set.replace(/(^|,\s*)(\/studio\/[^,\s]+)/g, (_, sep, path) => sep + hosts[site] + path);
  }
  const first = best;
  if (preload) {
    preload.setAttribute('imagesizes', sizes(preload.getAttribute('imagesizes')));
    preload.setAttribute('imagesrcset', choices(preload.getAttribute('imagesrcset'), first));
    preload.media = 'all';
  }
  measure();
  const pending = new WeakMap();
  const grid = new WeakMap();
  const near = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const img = entry.target;
      const item = pending.get(img);
      near.unobserve(img);
      if (item) start(img, item);
    }
  }, {rootMargin:saving() ? '60px 0px' : '210px 0px'});
  function detach(img) {
    near.unobserve(img);
    const last = pending.get(img);
    if (last?.clear) last.clear();
    pending.delete(img);
  }
  function start(img, item) {
    measure();
    let site = item.fixed ?? best;
    let retried = false, timer;
    function request() {
      if (item.set) {
        img.sizes = sizes(item.sizes);
        img.srcset = choices(item.set, site);
      } else img.removeAttribute('srcset');
      img.src = hosts[site] + item.path;
      img.loading = 'eager';
      img.style.removeProperty('visibility');
      img.style.removeProperty('min-width');
      if (!retried && !saving()) {
        timer = setTimeout(() => {
          if (!img.complete && !document.hidden && navigator.onLine !== false) retry();
        }, item.set ? 4500 : 10000);
      }
    }
    function retry() {
      if (retried) {
        detach(img);
        return;
      }
      clearTimeout(timer);
      retried = true;
      site = 1 - site;
      request();
    }
    function loaded() {
      if (retried && best !== site) {
        generation++;
        changing = false;
        remember(site, 120000);
      }
      detach(img);
    }
    item.clear = () => {
      clearTimeout(timer);
      img.removeEventListener('load', loaded);
      img.removeEventListener('error', retry);
    };
    img.addEventListener('load', loaded);
    img.addEventListener('error', retry);
    request();
  }
  function schedule(img, item, immediate) {
    detach(img);
    pending.set(img, item);
    if (immediate) start(img, item);
    else {
      // Do not let the intrinsic width of an unloaded image widen a grid track.
      img.style.minWidth = '0';
      img.style.visibility = 'hidden';
      img.removeAttribute('srcset');
      img.removeAttribute('src');
      near.observe(img);
    }
  }
  function prepare(img) {
    if (grid.has(img) || !img.closest('main') || !img.hasAttribute('srcset')) return;
    const path = img.getAttribute('src');
    if (!path?.startsWith('/studio/') && !path?.startsWith('/photo/thumbs/')) return;
    const item = {path, set:img.getAttribute('srcset'), sizes:img.sizes};
    const high = img.getAttribute('fetchpriority') === 'high';
    if (high && preload) item.fixed = first;
    grid.set(img, item);
    schedule(img, item, high);
  }
  // Lazy markup gives the observer one microtask before the browser's own
  // distance threshold would enqueue the rest of a long gallery.
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.tagName === 'IMG') prepare(node);
      else if (node.childElementCount) node.querySelectorAll('img[srcset]').forEach(prepare);
    }
  });
  observer.observe(document.documentElement, {childList:true, subtree:true});
  function original(img, href, immediate = true) {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || !/^\/(creator|photo|lit-visual)\//.test(url.pathname)) return false;
    schedule(img, {path:url.pathname}, immediate);
    return true;
  }
  window.studioImages = {
    original,
    layout(img, href, large) {
      if (!grid.has(img)) return false;
      if (large) return original(img, href, false);
      schedule(img, {...grid.get(img), fixed:undefined}, false);
      return true;
    }
  };
})();
