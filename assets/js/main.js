/* Makilesh M, portfolio
   Progressive enhancement only: every section, link and detail works
   without this file. */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const liveRegion = document.getElementById('live-region');

  /* ---------------------------------------------------------------- helpers */

  function announce(message) {
    if (!liveRegion) return;
    liveRegion.textContent = '';
    window.setTimeout(() => { liveRegion.textContent = message; }, 60);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* fall back below */
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    area.remove();
    return ok;
  }

  const labelTimers = new WeakMap();
  function flashLabel(button, text) {
    const label = button.querySelector('[data-label]');
    if (!label) return;
    if (!label.dataset.original) label.dataset.original = label.textContent;
    label.textContent = text;
    window.clearTimeout(labelTimers.get(button));
    labelTimers.set(button, window.setTimeout(() => {
      label.textContent = label.dataset.original;
    }, 2200));
  }

  /* ------------------------------------------------------------------ header */

  function initHeader() {
    const header = document.querySelector('[data-header]');
    if (!header) return;
    let queued = false;
    const update = () => {
      queued = false;
      header.toggleAttribute('data-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    update();

    // The name joins the header only once the hero's name has scrolled under it.
    const name = document.getElementById('name');
    if (!name || !('IntersectionObserver' in window)) {
      header.setAttribute('data-past-name', '');
      return;
    }
    new IntersectionObserver(([entry]) => {
      // Out of view and above, i.e. scrolled under the header (never below: it's the first thing on the page).
      header.toggleAttribute('data-past-name', !entry.isIntersecting && entry.boundingClientRect.bottom < window.innerHeight / 2);
    }, { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` }).observe(name);
  }

  /* ------------------------------------------------------------- mobile menu */

  function initNav() {
    const toggle = document.querySelector('[data-nav-toggle]');
    const list = document.getElementById('nav-list');
    const nav = toggle && toggle.closest('.site-nav');
    if (!toggle || !list || !nav) return;

    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
    const setOpen = (open) => toggle.setAttribute('aria-expanded', String(open));

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    list.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    nav.addEventListener('focusout', (event) => {
      if (isOpen() && event.relatedTarget && !nav.contains(event.relatedTarget)) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (isOpen() && !nav.contains(event.target)) setOpen(false);
    });
    window.matchMedia('(min-width: 861px)').addEventListener('change', (event) => {
      if (event.matches) setOpen(false);
    });
  }

  /* -------------------------------------------------------------- scroll spy */

  function initScrollSpy() {
    const links = [...document.querySelectorAll('.nav-list a[href^="#"]')];
    const sections = links
      .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
      .filter(Boolean);
    if (!sections.length || !('IntersectionObserver' in window)) return;

    const inBand = new Set();
    let current = null;
    const setCurrent = (id) => {
      if (id === current) return;
      current = id;
      links.forEach((link) => {
        if (id && link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    const resolve = () => {
      const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 4;
      if (atBottom) return setCurrent(sections[sections.length - 1].id);
      const active = sections.find((section) => inBand.has(section));
      return setCurrent(active ? active.id : null);
    };

    // A section is current while it crosses a thin band just above mid-screen.
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) inBand.add(entry.target);
        else inBand.delete(entry.target);
      });
      resolve();
    }, { rootMargin: '-42% 0px -56% 0px' });
    sections.forEach((section) => observer.observe(section));

    let queued = false;
    window.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(() => { queued = false; resolve(); });
    }, { passive: true });
  }

  /* ------------------------------------------------------------ copy email */

  function initCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach((button) => {
      button.hidden = false;
      button.addEventListener('click', async () => {
        const text = button.dataset.copy;
        const ok = await copyText(text);
        flashLabel(button, ok ? (button.dataset.copyDone || 'Copied') : 'Copy failed');
        announce(ok ? (button.dataset.copyMessage || 'Copied to clipboard') : `Couldn't copy. The address is ${text}`);
      });
    });
  }

  /* ------------------------------------------------------------- printing
     A printout or a saved PDF should carry the details too: open every
     "How it works" for the print, then put them back as they were. */

  function initPrint() {
    let opened = [];
    window.addEventListener('beforeprint', () => {
      opened = [...document.querySelectorAll('details:not([open])')];
      opened.forEach((details) => { details.open = true; });
    });
    window.addEventListener('afterprint', () => {
      opened.forEach((details) => { details.open = false; });
      opened = [];
    });
  }

  /* -------------------------------------------------------------- the turn
     One exchange with the voice agent, drawn as a spectrogram on a time axis
     and played back at real speed: time runs left to right, frequency
     bottom to top. The caller's voice is drawn raw, in the magma colours;
     Alex's synthesized voice is drawn as clean harmonics in amber.

     Every time comes from the markup: the .seg bars give when each voice is
     speaking and the .ev labels give the measured gaps, so the drawing, the
     brackets and the no-script fallback can never disagree. The gaps are
     the voice engine's measured results; the speech itself is generated. */

  function initTurn() {
    const figure = document.querySelector('[data-turn]');
    const canvas = figure && figure.querySelector('canvas');
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;

    const isStatic = figure.hasAttribute('data-static');
    const replay = figure.querySelector('[data-replay]');
    const num = (el, prop) => parseFloat(el.style.getPropertyValue(prop));
    const total = num(figure, '--total');
    if (!(total > 0)) return;

    const segments = [...figure.querySelectorAll('.seg')].map((el) => ({
      alex: el.classList.contains('seg-alex'),
      from: num(el, '--from'),
      to: num(el, '--to'),
    }));
    // A speaker label appears when its voice starts; a gap's value when the gap closes.
    const events = [...figure.querySelectorAll('.ev')].map((el) => ({
      el,
      at: el.classList.contains('ev-gap') ? num(el, '--to') : num(el, '--at'),
    }));

    const H = 40;          // frequency rows
    const FPS = 50;        // analysis frames per second of timeline
    const N = Math.ceil(total * FPS);

    /* Colour ramps: [position, r, g, b, alpha] */
    function ramp(stops) {
      const lut = new Uint8ClampedArray(256 * 4);
      for (let i = 0; i < 256; i += 1) {
        const t = i / 255;
        let k = 0;
        while (k < stops.length - 2 && t > stops[k + 1][0]) k += 1;
        const a = stops[k];
        const b = stops[k + 1];
        const u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
        for (let c = 0; c < 4; c += 1) lut[i * 4 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * u;
      }
      return lut;
    }
    const MAGMA = ramp([
      [0, 15, 12, 23, 0], [0.12, 42, 18, 64, 110], [0.3, 92, 34, 112, 225], [0.44, 122, 44, 124, 255],
      [0.62, 201, 70, 110, 255], [0.78, 232, 135, 58, 255], [0.9, 255, 184, 102, 255], [1, 255, 232, 196, 255],
    ]);
    const CLEAN = ramp([
      [0, 15, 12, 23, 0], [0.18, 74, 42, 52, 80], [0.42, 196, 108, 62, 225], [0.68, 255, 184, 102, 255], [1, 255, 241, 216, 255],
    ]);

    /* Seeded, so every replay, the reduced-motion frame and the social card match. */
    function seeded(seed) {
      let s = seed;
      return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const gauss = (x, mu, sigma) => {
      const d = (x - mu) / sigma;
      return Math.exp(-0.5 * d * d);
    };
    const smoothstep = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const toLevel = (energy) => 1 - Math.exp(-2.3 * energy);

    /* A small source-filter voice: harmonics of a falling pitch shaped by
       three moving formants, with fricatives, stop bursts and short pauses
       between phrases. Lengths are in frames of 20 ms. */
    const VOWELS = [[9, 14, 27], [4, 23, 31], [4.5, 10, 26], [6.5, 20, 28], [7, 11, 26], [8.5, 19, 27]];

    // holdEnd: seconds before each span's end with no pauses, so a voice that
    // is cut off (Alex at the barge-in) is visibly mid-word when it stops.
    function speak(spans, seed, pitchLow, pitchHigh, clean, holdEnd = 0) {
      const out = new Float32Array(N * H);
      const rand = seeded(seed);
      const env = new Float32Array(40);
      spans.forEach(({ from, to }) => {
        const first = Math.max(0, Math.round(from * FPS));
        const last = Math.min(N, Math.round(to * FPS));
        const v = {
          mode: 'pause', left: 0, length: 1, time: 0,
          phraseLeft: 0, phraseLength: 1, pitchStart: pitchLow, pitch: pitchLow,
          formants: [8, 15, 27], target: [8, 15, 27],
        };
        const startPhrase = () => {
          v.phraseLength = 30 + Math.floor(rand() * 40);
          v.phraseLeft = v.phraseLength;
          v.pitchStart = pitchLow + rand() * (pitchHigh - pitchLow);
        };
        const hold = Math.round(holdEnd * FPS);
        const nextUnit = (inTail) => {
          if (inTail) {
            v.mode = 'voiced';
            v.left = 6 + Math.floor(rand() * 5);
            const vowel = VOWELS[Math.floor(rand() * VOWELS.length)];
            v.target = vowel.map((f) => f + (rand() - 0.5) * 1.6);
          } else if (v.mode !== 'pause' && v.phraseLeft <= 0) {
            v.mode = 'pause';
            v.left = 5 + Math.floor(rand() * 7);
          } else {
            if (v.mode === 'pause') startPhrase();
            const r = rand();
            if (r < 0.18) {
              v.mode = 'fricative';
              v.left = 3 + Math.floor(rand() * 4);
            } else if (r < 0.28) {
              v.mode = 'stop';
              v.left = 3;
            } else {
              v.mode = 'voiced';
              v.left = 5 + Math.floor(rand() * 6);
              const vowel = VOWELS[Math.floor(rand() * VOWELS.length)];
              v.target = vowel.map((f) => f + (rand() - 0.5) * 1.6);
            }
          }
          v.length = v.left;
          v.time = 0;
        };
        // Speech starts on a voiced sound, not on a pause.
        startPhrase();
        v.mode = 'voiced';
        v.left = 6;
        v.length = 6;

        for (let fr = first; fr < last; fr += 1) {
          const inTail = fr >= last - hold;
          if (inTail && v.mode !== 'voiced') v.left = 0;
          if (v.left <= 0) nextUnit(inTail);
          const base = fr * H;
          const edge = Math.min(1, (fr - first + 1) / 3, (last - fr) / (clean ? 1 : 3));
          const f = v.formants;
          for (let i = 0; i < 3; i += 1) f[i] += (v.target[i] - f[i]) * 0.3;
          const progress = 1 - v.phraseLeft / Math.max(1, v.phraseLength);
          v.pitch = v.pitchStart - 0.5 * progress + 0.14 * Math.sin(fr * 0.21) + (rand() - 0.5) * 0.04;

          if (v.mode === 'voiced') {
            const t = (v.time + 0.5) / v.length;
            const amp = edge * Math.pow(Math.sin(Math.PI * t), 0.5) * (0.82 + 0.18 * rand()) * (1 - 0.22 * progress);
            const pitch = v.pitch;
            let count = 0;
            for (let k = 1; k * pitch < H + 1 && k < env.length; k += 1) {
              const h = k * pitch;
              env[k] = (gauss(h, f[0], 2.3) + 0.78 * gauss(h, f[1], 2.9) + 0.5 * gauss(h, f[2], 3.3) + 0.05) * Math.exp(-h / 48);
              count = k;
            }
            for (let b = 0; b < H; b += 1) {
              let e = 0;
              const kLow = Math.max(1, Math.floor((b - 2) / pitch));
              const kHigh = Math.min(count, Math.ceil((b + 2) / pitch));
              for (let k = kLow; k <= kHigh; k += 1) {
                e += gauss(b, k * pitch, clean ? 0.3 : 0.46) * env[k];
              }
              out[base + b] = clean
                ? amp * e * 1.2
                : amp * e * 1.15 + amp * 0.035 * rand() + 0.01 * rand();
            }
          } else if (v.mode === 'fricative') {
            for (let b = 0; b < H; b += 1) {
              const band = smoothstep(13, 32, b);
              out[base + b] = edge * (clean ? 0.08 * band : 0.5 * band * (0.45 + 0.55 * rand()) + 0.015 * rand());
            }
          } else if (v.mode === 'stop') {
            const burst = v.left === 1;
            for (let b = 0; b < H; b += 1) {
              const high = smoothstep(14, 30, b);
              out[base + b] = burst ? edge * high * (clean ? 0.05 : 0.14 * (0.4 + 0.6 * rand())) : (clean ? 0 : 0.01 * rand());
            }
          } else if (!clean) {
            for (let b = 0; b < H; b += 1) out[base + b] = 0.01 * rand();
          }
          v.left -= 1;
          v.time += 1;
          if (v.mode !== 'pause') v.phraseLeft -= 1;
        }
      });
      return out;
    }

    const caller = speak(segments.filter((s) => !s.alex), 0x2f6b3a91, 2.45, 3.0, false);
    const alex = speak(segments.filter((s) => s.alex), 0x51c3e7d5, 3.1, 3.6, true, 0.55);

    // High frequencies fade into the page at the top of the band.
    const rowFade = new Float32Array(H);
    for (let r = 0; r < H; r += 1) rowFade[r] = smoothstep(-1, 7, r);

    const buffer = document.createElement('canvas');
    const bctx = buffer.getContext('2d');
    let cols = 0;
    let cell = 3;
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let ready = false;

    function measure() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      cssW = rect.width;
      cssH = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      // CSS sizes the band at 40 cells, so a row is a whole number of pixels;
      // columns match it, so every cell is square and every edge is crisp.
      cell = cssH / H;
      cols = Math.ceil(cssW / cell);
      buffer.width = cols;
      buffer.height = H;

      const image = bctx.createImageData(cols, H);
      const data = image.data;
      for (let c = 0; c < cols; c += 1) {
        const t0 = (c * cell / cssW) * total;
        const t1 = ((c + 1) * cell / cssW) * total;
        const f0 = Math.min(N - 1, Math.floor(t0 * FPS));
        const f1 = Math.min(N, Math.max(f0 + 1, Math.floor(t1 * FPS)));
        for (let r = 0; r < H; r += 1) {
          const bin = H - 1 - r;
          let a = 0;
          let b = 0;
          for (let fr = f0; fr < f1; fr += 1) {
            a = Math.max(a, caller[fr * H + bin]);
            b = Math.max(b, alex[fr * H + bin]);
          }
          const i = Math.round(toLevel(a) * 255) * 4;
          const j = Math.round(toLevel(b) * 255) * 4;
          // Alex's voice over the caller's, where they overlap at the barge-in.
          const ab = CLEAN[j + 3] / 255;
          const aa = (MAGMA[i + 3] / 255) * (1 - ab);
          const alpha = ab + aa;
          const o = (r * cols + c) * 4;
          if (alpha > 0) {
            data[o] = (CLEAN[j] * ab + MAGMA[i] * aa) / alpha;
            data[o + 1] = (CLEAN[j + 1] * ab + MAGMA[i + 1] * aa) / alpha;
            data[o + 2] = (CLEAN[j + 2] * ab + MAGMA[i + 2] * aa) / alpha;
          }
          data[o + 3] = alpha * 255 * rowFade[r];
        }
      }
      bctx.putImageData(image, 0, 0);
      return true;
    }

    let time = 0;
    let playing = false;
    let raf = 0;
    let last = 0;
    let visible = false;

    function render() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      const x = (time / total) * cssW;
      const shown = Math.min(cols, Math.floor(x / cell));
      if (shown > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(buffer, 0, 0, shown, H, 0, 0, shown * cell, cssH);
      }
      if (playing || (time > 0 && time < total)) {
        // The playhead, snapped to device pixels.
        ctx.fillStyle = 'rgba(243, 237, 228, .55)';
        ctx.fillRect(Math.round(x * dpr) / dpr, 0, 1, cssH);
      }
    }

    function sync() {
      events.forEach(({ el, at }) => el.toggleAttribute('data-on', time >= at - 1e-6));
    }

    function tick(now) {
      raf = 0;
      if (!playing) return;
      if (!visible || document.hidden) {
        // Hold the moment offscreen and pick it up again on return.
        playing = false;
        figure.setAttribute('data-paused', '');
        return;
      }
      time = Math.min(total, time + Math.min(0.1, Math.max(0, (now - last) / 1000)));
      last = now;
      sync();
      render();
      if (time >= total) {
        playing = false;
        figure.removeAttribute('data-paused');
        if (replay) replay.hidden = false;
        render();
        return;
      }
      raf = window.requestAnimationFrame(tick);
    }

    function run() {
      if (playing || !ready) return;
      playing = true;
      figure.removeAttribute('data-paused');
      last = performance.now();
      raf = window.requestAnimationFrame(tick);
    }

    function play() {
      time = 0;
      figure.setAttribute('data-armed', '');
      sync();
      render();
      run();
    }

    function showWhole() {
      playing = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      time = total;
      figure.removeAttribute('data-paused');
      sync();
      render();
    }

    const still = () => isStatic || reduceMotion.matches;
    let started = false;

    function draw() {
      if (!measure()) return;
      if (!ready) {
        ready = true;
        figure.setAttribute('data-ready', '');
        if (still()) {
          showWhole();
        } else {
          figure.setAttribute('data-armed', '');
          time = 0;
          sync();
        }
      }
      render();
    }

    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
    else window.addEventListener('resize', draw);

    if (replay && !isStatic) {
      replay.addEventListener('click', () => {
        if (reduceMotion.matches) showWhole();
        else play();
      });
    }

    if (still()) return;

    // Play once, the first time most of the drawing is on screen.
    const band = canvas.parentElement;
    const start = () => {
      if (started || !ready) return;
      started = true;
      window.setTimeout(play, 350);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        visible = entry.isIntersecting;
        if (!visible) return;
        if (!started && entry.intersectionRatio >= 0.75) start();
        else if (figure.hasAttribute('data-paused')) run();
      }, { threshold: [0, 0.75] }).observe(band);
    } else {
      visible = true;
      start();
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && visible && figure.hasAttribute('data-paused')) run();
    });
    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) showWhole();
    });
  }

  /* ------------------------------------------------------------------- boot */

  [initHeader, initNav, initScrollSpy, initCopyButtons, initPrint, initTurn]
    .forEach((init) => {
      try {
        init();
      } catch (error) {
        // One broken enhancement should never take the others down.
        console.error(error);
      }
    });
})();
