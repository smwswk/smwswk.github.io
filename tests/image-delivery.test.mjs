import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../scripts/image-delivery.js', import.meta.url), 'utf8');
const origin = 'https://ai-xiaomin.onrender.com';
const mirror = 'https://smwswk.github.io';
const shot = '/creator/2077/images/2077-01.jpg';

function browser({ host = origin, cached, saving = false } = {}) {
  let clock = cached ? 1000 : 0, saved = cached;
  const probes = [], timers = new Map(), events = {}, seen = new Set();
  const now = 1797310000000;
  class Photo extends EventTarget {
    loading = 'lazy';
    style = { removeProperty() {} };
    removeAttribute(name) { delete this[name]; }
    emit(name) { this.dispatchEvent(new Event(name)); }
  }
  Photo.prototype.loading = "auto";
  const env = {
    location: { origin: host, href: host + '/' },
    window: { addEventListener: (name, callback) => { events[name] = callback; } },
    localStorage: {
      getItem: () => JSON.stringify(saved),
      setItem: (_, value) => { saved = JSON.parse(value); },
      removeItem: () => { saved = undefined; },
    },
    navigator: { connection: { effectiveType: '4g', saveData: saving } },
    document: { querySelector() { return null; } },
    URL,
    setTimeout: (fn, ms) => { timers.set(fn, ms); return fn; },
    clearTimeout: fn => timers.delete(fn),
    performance: { now: () => clock },
    Date: { now: () => now + clock },
    MutationObserver: class { observe() {} },
    IntersectionObserver: class {
      observe(img) { seen.add(img); }
      unobserve(img) { seen.delete(img); }
    },
    HTMLImageElement: Photo,
    Image: class { constructor() { probes.push(this); } },
  };
  env.window.IntersectionObserver = env.IntersectionObserver;
  runInNewContext(source, env);
  return {
    probes, events, timers, api: env.window.studioImages,
    cache: () => saved,
    finish(i, time, ok = true) {
      clock = time;
      probes[i].naturalWidth = ok ? 34 : 0;
      probes[i].onload({type: ok ? 'load' : 'error'});
    },
    full() {
      const image = new Photo();
      assert.ok(env.window.studioImages.original(image, shot));
      return image;
    },
  };
}

test('the image starts immediately, subsequent images use the measured host', () => {
  const run = browser();
  assert.equal(run.probes.length, 2);
  const first = run.full();
  run.finish(1, 20);
  run.finish(0, 290);
  assert.equal(first.src, origin + shot);
  assert.equal(run.full().src, mirror + shot);
  const revisit = browser({cached:run.cache()});
  assert.equal(revisit.probes.length, 0);
  assert.equal(revisit.full().src, mirror + shot);
  revisit.events.online();
  assert.equal(revisit.probes.length, 2);
  revisit.finish(0, 40);
  revisit.finish(1, 190);
  assert.equal(revisit.full().src, origin + shot);
});

test('a close result favors the current site, either host can win', () => {
  const close = browser();
  close.finish(1, 100);
  close.finish(0, 175);
  assert.equal(close.full().src, origin + shot);
  const reverse = browser({host:mirror});
  reverse.finish(0, 80);
  reverse.finish(1, 220);
  assert.equal(reverse.full().src, origin + shot);
});

test('failed images try once, in-flight probes cannot undo a successful fallback', () => {
  const run = browser();
  const full = run.full();
  full.emit('error');
  assert.equal(full.src, mirror + shot);
  full.emit('load');
  run.finish(0, 10);
  run.finish(1, 300);
  assert.equal(run.full().src, mirror + shot);
  const both = run.full();
  both.emit('error');
  assert.equal(both.src, origin + shot);
  both.emit('error');
  assert.equal(both.src, origin + shot);
});

test('timeouts retry once and a simultaneous probe failure is not cached', () => {
  const run = browser();
  run.finish(0, 20, false);
  run.finish(1, 40, false);
  assert.equal(run.cache(), undefined);
  const image = run.full();
  const [timer] = [...run.timers].find(([,ms]) => ms === 10000);
  timer();
  assert.equal(image.src, mirror + shot);
  image.emit('error');
  assert.equal(image.src, mirror + shot);
});

test('data saver, stale preferences, unknown hosts and external URLs', () => {
  assert.equal(browser({saving:true}).probes.length, 0);
  assert.equal(browser({host:'https://unrelated.example'}).api, undefined);
  for (const cached of [
    {site:1,until:1000,network:'4g'},
    {site:'https://unrelated.example',until:1797310300000,network:'4g'},
    {site:1,until:1797310300000,network:'3g'},
  ]) {
    const run = browser({cached});
    assert.equal(run.probes.length, 2);
    assert.equal(run.api.original({}, 'https://unrelated.example/image.jpg'), false);
    assert.equal(run.api.original({}, '/other/file'), false);
  }
});
