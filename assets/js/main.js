/* Makilesh M · portfolio
   Progressive enhancement only: every section, link and case study works
   without this file. */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const liveRegion = document.getElementById('live-region');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------------------------------------------------------------- helpers */

  function announce(message) {
    if (!liveRegion) return;
    liveRegion.textContent = '';
    window.setTimeout(() => { liveRegion.textContent = message; }, 60);
  }

  async function copyText(text, host) {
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
    (host || document.body).append(area);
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

  function icon(id) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  }

  /* ------------------------------------------------- header: state, progress */

  function initHeader() {
    const header = document.querySelector('[data-header]');
    const bar = document.querySelector('[data-progress]');
    if (!header) return;
    let queued = false;
    const update = () => {
      queued = false;
      const y = window.scrollY;
      header.toggleAttribute('data-scrolled', y > 8);
      if (bar) {
        const max = root.scrollHeight - window.innerHeight;
        bar.style.setProperty('--progress', max > 0 ? Math.min(1, y / max).toFixed(4) : '0');
      }
    };
    const request = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    update();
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

  /* ------------------------------------------------------ case-study dialog */

  function initProjectDialog() {
    const dialog = document.getElementById('project-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') {
      // Very old browsers: show the case studies inline instead.
      root.classList.add('no-dialog');
      document.querySelectorAll('[data-details]').forEach((button) => { button.hidden = true; });
      return;
    }

    const titleEl = dialog.querySelector('[data-dialog-title]');
    const kickerEl = dialog.querySelector('[data-dialog-kicker]');
    const bodyEl = dialog.querySelector('[data-dialog-body]');
    const linksEl = dialog.querySelector('[data-dialog-links]');
    const closeButton = dialog.querySelector('[data-dialog-close]');
    const copyButton = dialog.querySelector('[data-copy-link]');
    let project = null;
    let trigger = null;

    const visibleText = (element) => {
      const clone = element.cloneNode(true);
      clone.querySelectorAll('.sr-only, svg').forEach((node) => node.remove());
      return clone.textContent.replace(/\s+/g, ' ').trim();
    };

    function buildLink(source) {
      const href = source.getAttribute('href');
      const isRepo = /^https:\/\/github\.com\/[^/]+\/[^/?#]+\/?$/.test(href);
      let label = visibleText(source);
      if (!label || label === 'Code') label = 'Code on GitHub';
      const link = document.createElement('a');
      link.className = 'btn btn-ghost btn-small';
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener';
      if (isRepo) link.append(icon('i-github'), document.createTextNode(label));
      else link.append(document.createTextNode(label), icon('i-ext'));
      const note = document.createElement('span');
      note.className = 'sr-only';
      note.textContent = ' (opens in a new tab)';
      link.append(note);
      return link;
    }

    function open(projectEl, from) {
      const details = projectEl.querySelector('[data-details-content]');
      if (!details) return;
      project = projectEl;
      trigger = from;

      const title = projectEl.querySelector('[data-title]');
      titleEl.textContent = title ? title.textContent.trim() : '';

      kickerEl.replaceChildren();
      const kicker = projectEl.querySelector('.project-meta');
      // Spans are separated by a space so the parts are read as separate words.
      const addPart = (part) => {
        if (kickerEl.childNodes.length) kickerEl.append(' ');
        kickerEl.append(part);
      };
      if (kicker) {
        kicker.querySelectorAll(':scope > span').forEach((span) => addPart(span.cloneNode(true)));
      } else {
        const tags = [...projectEl.querySelectorAll('.index-tags li')].map((li) => li.textContent.trim());
        const year = projectEl.querySelector('.index-year');
        [tags.join(', '), year && year.textContent.trim()].filter(Boolean).forEach((text) => {
          const span = document.createElement('span');
          span.textContent = text;
          addPart(span);
        });
      }

      // Inside the dialog, the case-study headings sit directly under its h2.
      const body = details.cloneNode(true);
      body.querySelectorAll('h4, h5').forEach((heading) => {
        const h3 = document.createElement('h3');
        h3.append(...heading.childNodes);
        heading.replaceWith(h3);
      });
      bodyEl.replaceChildren(...body.childNodes);
      linksEl.replaceChildren(...[...projectEl.querySelectorAll('[data-link]')].map(buildLink));

      dialog.showModal();
      bodyEl.scrollTop = 0;
    }

    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-details]');
      if (button) {
        const projectEl = button.closest('[data-project]');
        if (projectEl) open(projectEl, button);
        return;
      }
      // A row in the project index opens like its Details button.
      const row = event.target.closest('.index-row');
      if (row && !event.target.closest('a, button')) {
        const selection = window.getSelection();
        if (selection && selection.toString()) return;
        const rowButton = row.querySelector('[data-details]');
        if (rowButton) open(row, rowButton);
      }
    });

    closeButton.addEventListener('click', () => dialog.close());

    // Close on a click that both starts and ends on the backdrop.
    let pressedBackdrop = false;
    dialog.addEventListener('pointerdown', (event) => { pressedBackdrop = event.target === dialog; });
    dialog.addEventListener('click', (event) => {
      if (pressedBackdrop && event.target === dialog) dialog.close();
      pressedBackdrop = false;
    });

    dialog.addEventListener('close', () => {
      if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
      trigger = null;
    });

    copyButton.addEventListener('click', async () => {
      if (!project) return;
      const url = `${window.location.origin}${window.location.pathname}#${project.id}`;
      const ok = await copyText(url, dialog);
      flashLabel(copyButton, ok ? 'Link copied' : 'Copy failed');
      announce(ok ? 'Link to this project copied' : `Couldn't copy. The link is ${url}`);
    });
  }

  /* --------------------------------------------------------- project filter */

  function initFilters() {
    const group = document.querySelector('[data-filters]');
    if (!group) return;
    const buttons = [...group.querySelectorAll('button[data-filter]')];
    const rows = [...document.querySelectorAll('.index-row')];
    const status = document.querySelector('[data-filter-status]');
    const matches = (row, filter) =>
      filter === 'all' || (row.dataset.tags || '').split(/\s+/).includes(filter);

    buttons.forEach((button) => {
      const count = button.querySelector('[data-count]');
      if (count) count.textContent = String(rows.filter((row) => matches(row, button.dataset.filter)).length);
    });

    function apply(button, silent) {
      const filter = button.dataset.filter;
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      let shown = 0;
      rows.forEach((row) => {
        const show = matches(row, filter);
        const appearing = show && row.hidden;
        row.hidden = !show;
        if (!show) return;
        if (appearing && !reduceMotion.matches && row.animate) {
          row.animate(
            [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
            { duration: 280, delay: shown * 28, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }
          );
        }
        shown += 1;
      });
      if (status && !silent) {
        status.textContent = filter === 'all'
          ? `Showing all ${shown} projects`
          : `Showing ${shown} ${button.dataset.label} project${shown === 1 ? '' : 's'}`;
      }
    }

    group.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-filter]');
      if (button && button.getAttribute('aria-pressed') !== 'true') apply(button, false);
    });

    // Following a link to a project the filter is hiding shows everything first.
    const reveal = (id) => {
      const target = id && document.getElementById(id);
      if (target && target.classList.contains('index-row') && target.hidden) apply(buttons[0], true);
    };
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (link) reveal(decodeURIComponent(link.getAttribute('href').slice(1)));
    }, true);
    window.addEventListener('hashchange', () => reveal(decodeURIComponent(window.location.hash.slice(1))));
  }

  /* ------------------------------------------------------------ copy email */

  function initCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach((button) => {
      button.addEventListener('click', async () => {
        const text = button.dataset.copy;
        const ok = await copyText(text);
        flashLabel(button, ok ? (button.dataset.copyDone || 'Copied') : 'Copy failed');
        announce(ok ? (button.dataset.copyMessage || 'Copied to clipboard') : `Couldn't copy. The address is ${text}`);
      });
    });
  }

  /* ------------------------------------------------------- the hero signal
     A procedural speech signal enters on the left and drifts right through
     the four stages labelled above the canvas:
       Listen   - the raw spectrogram, magma colours
       Retrieve - cut into chunks and quantized, like an index
       Reason   - only the strongest chunks survive, lit as evidence
       Respond  - re-synthesized as clean harmonics, noise removed
     Time runs left to right, frequency bottom to top. Every stage is drawn
     as whole-pixel cells, one spectrogram row per cell, so it stays crisp. */

  function initSignal() {
    const figure = document.querySelector('[data-signal]');
    const canvas = figure && figure.querySelector('canvas');
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;

    const stages = [...figure.querySelectorAll('[data-stage]')];
    if (stages.length !== 4) return;
    const isStatic = figure.hasAttribute('data-static');

    const H = 40;                 // frequency rows
    const CHUNK = 4;              // frames x rows per retrieval chunk
    const ROWS = H / CHUNK;
    const CAP = 1024;             // frame history (power of two)
    const MASK = CAP - 1;
    const BLOCKS = CAP / CHUNK;
    const SPEED = 18;             // frames per second

    const raw = new Float32Array(CAP * H);
    const clean = new Float32Array(CAP * H);
    const blockValue = new Float32Array(BLOCKS * ROWS);
    const blockPick = new Uint8Array(BLOCKS * ROWS);
    const blockTag = new Int32Array(BLOCKS).fill(-1);
    let head = -1;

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
    const EVIDENCE = ramp([[0, 232, 135, 58, 190], [0.55, 255, 184, 102, 255], [1, 255, 228, 184, 255]]);

    /* Seeded, so the reduced-motion frame and social image are repeatable. */
    let seed = 0x2f6b3a91;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const gauss = (x, mu, sigma) => {
      const d = (x - mu) / sigma;
      return Math.exp(-0.5 * d * d);
    };
    const smoothstep = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const toLevel = (energy) => 1 - Math.exp(-2.3 * energy);

    /* Formant targets (in rows) for a handful of vowels. */
    const VOWELS = [[9, 14, 27], [4, 23, 31], [4.5, 10, 26], [6.5, 20, 28], [7, 11, 26], [8.5, 19, 27]];
    const voice = {
      mode: 'pause', left: 4, unitLength: 4, unitTime: 0,
      phraseLeft: 0, phraseLength: 1, pitchStart: 2.9, pitch: 2.9,
      formants: [8, 15, 27], target: [8, 15, 27],
    };
    const harmonicEnv = new Float32Array(32);

    function nextUnit() {
      if (voice.mode !== 'pause' && voice.phraseLeft <= 0) {
        voice.mode = 'pause';
        voice.left = 5 + Math.floor(rand() * 10);
      } else {
        if (voice.mode === 'pause') {
          voice.phraseLength = 22 + Math.floor(rand() * 34);
          voice.phraseLeft = voice.phraseLength;
          voice.pitchStart = 2.45 + rand() * 0.9;
        }
        const r = rand();
        if (r < 0.2) {
          voice.mode = 'fricative';
          voice.left = 2 + Math.floor(rand() * 3);
        } else if (r < 0.3) {
          voice.mode = 'stop';
          voice.left = 2;
        } else {
          voice.mode = 'voiced';
          voice.left = 3 + Math.floor(rand() * 4);
          const vowel = VOWELS[Math.floor(rand() * VOWELS.length)];
          voice.target = vowel.map((f) => f + (rand() - 0.5) * 1.6);
        }
      }
      voice.unitLength = voice.left;
      voice.unitTime = 0;
    }

    function generate() {
      if (voice.left <= 0) nextUnit();
      head += 1;
      const base = (head & MASK) * H;
      const f = voice.formants;
      for (let i = 0; i < 3; i += 1) f[i] += (voice.target[i] - f[i]) * 0.45;
      const progress = 1 - voice.phraseLeft / Math.max(1, voice.phraseLength);
      voice.pitch = voice.pitchStart - 0.55 * progress + 0.16 * Math.sin(head * 0.35) + (rand() - 0.5) * 0.04;

      if (voice.mode === 'voiced') {
        const t = (voice.unitTime + 0.5) / voice.unitLength;
        const amp = Math.pow(Math.sin(Math.PI * t), 0.55) * (0.8 + 0.2 * rand()) * (1 - 0.25 * progress);
        const pitch = voice.pitch;
        let count = 0;
        for (let k = 1; k * pitch < H + 1 && k < harmonicEnv.length; k += 1) {
          const h = k * pitch;
          harmonicEnv[k] = (gauss(h, f[0], 2.3) + 0.78 * gauss(h, f[1], 2.9) + 0.5 * gauss(h, f[2], 3.3) + 0.05) * Math.exp(-h / 48);
          count = k;
        }
        for (let b = 0; b < H; b += 1) {
          let e = 0;
          let c = 0;
          const kLow = Math.max(1, Math.floor((b - 2) / pitch));
          const kHigh = Math.min(count, Math.ceil((b + 2) / pitch));
          for (let k = kLow; k <= kHigh; k += 1) {
            const h = k * pitch;
            e += gauss(b, h, 0.46) * harmonicEnv[k];
            c += gauss(b, h, 0.3) * harmonicEnv[k];
          }
          raw[base + b] = amp * e * 1.15 + amp * 0.035 * rand() + 0.012 * rand();
          clean[base + b] = amp * c * 1.2;
        }
      } else if (voice.mode === 'fricative') {
        for (let b = 0; b < H; b += 1) {
          const band = smoothstep(13, 32, b);
          raw[base + b] = 0.5 * band * (0.45 + 0.55 * rand()) + 0.015 * rand();
          clean[base + b] = 0.07 * band;
        }
      } else if (voice.mode === 'stop') {
        const burst = voice.left === 1;
        for (let b = 0; b < H; b += 1) {
          raw[base + b] = burst ? 0.28 * (0.4 + 0.6 * rand()) * (0.6 + 0.4 * b / H) : 0.012 * rand();
          clean[base + b] = burst ? 0.06 : 0;
        }
      } else {
        for (let b = 0; b < H; b += 1) {
          raw[base + b] = 0.012 * rand();
          clean[base + b] = 0;
        }
      }
      voice.left -= 1;
      voice.unitTime += 1;
      if (voice.mode !== 'pause') voice.phraseLeft -= 1;
    }

    /* Chunk statistics for the retrieve and reason stages, cached per chunk. */
    function chunkSlot(k) {
      const slot = k & (BLOCKS - 1);
      if (blockTag[slot] === k) return slot;
      let max = 0;
      for (let j = 0; j < ROWS; j += 1) {
        let sum = 0;
        for (let fr = k * CHUNK; fr < k * CHUNK + CHUNK; fr += 1) {
          const base = (fr & MASK) * H + j * CHUNK;
          for (let b = 0; b < CHUNK; b += 1) sum += toLevel(raw[base + b]);
        }
        const value = Math.min(1, (sum / (CHUNK * CHUNK)) * 1.4);
        blockValue[slot * ROWS + j] = value;
        if (value > max) max = value;
      }
      let first = -1;
      let second = -1;
      for (let j = 0; j < ROWS; j += 1) {
        const value = blockValue[slot * ROWS + j];
        blockPick[slot * ROWS + j] = 0;
        if (first < 0 || value > blockValue[slot * ROWS + first]) {
          second = first;
          first = j;
        } else if (second < 0 || value > blockValue[slot * ROWS + second]) {
          second = j;
        }
      }
      const floor = Math.max(0.28, max * 0.8);
      [first, second].forEach((j) => {
        if (j >= 0 && max > 0.3 && blockValue[slot * ROWS + j] >= floor) blockPick[slot * ROWS + j] = 1;
      });
      blockTag[slot] = k;
      return slot;
    }

    const rowFade = new Float32Array(H);
    for (let r = 0; r < H; r += 1) rowFade[r] = smoothstep(-1, 7, r);

    const colorA = new Float32Array(4);
    const colorB = new Float32Array(4);
    function colorAt(zone, frame, bin, out) {
      if (frame < 0) {
        out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 0;
        return;
      }
      let lut = MAGMA;
      let level;
      if (zone === 0) {
        level = toLevel(raw[(frame & MASK) * H + bin]);
      } else if (zone === 3) {
        lut = CLEAN;
        level = toLevel(clean[(frame & MASK) * H + bin]);
      } else {
        const k = Math.floor(frame / CHUNK);
        if (k * CHUNK + CHUNK - 1 > head) {
          level = toLevel(raw[(frame & MASK) * H + bin]);
        } else {
          const index = chunkSlot(k) * ROWS + Math.floor(bin / CHUNK);
          const value = blockValue[index];
          if (zone === 1) level = Math.round(value * 6) / 6;
          else if (blockPick[index]) { lut = EVIDENCE; level = value; }
          else level = value * 0.3;
        }
      }
      const i = Math.max(0, Math.min(255, Math.round(level * 255))) * 4;
      out[0] = lut[i]; out[1] = lut[i + 1]; out[2] = lut[i + 2]; out[3] = lut[i + 3];
    }

    const buffer = document.createElement('canvas');
    const bctx = buffer.getContext('2d');
    let image = null;
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let colW = 6;
    let rowH = 1;
    let W = 0;
    let bounds = [0, 0, 0, 0];

    function measure() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      cssW = rect.width;
      cssH = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      // CSS sizes the band at 40 cells, so a row is a whole number of pixels;
      // columns match it, making every cell square.
      rowH = cssH / H;
      colW = Math.max(3, Math.round(rowH));
      W = Math.ceil(cssW / colW) + 2;
      buffer.width = W;
      buffer.height = H;
      image = bctx.createImageData(W, H);
      bounds = stages.map((stage) => stage.getBoundingClientRect().left - rect.left);
      while (head < W + CHUNK * 2) generate();
      return true;
    }

    function render(offset) {
      if (!image) return;
      const data = image.data;
      const half = colW * CHUNK * 0.5;

      for (let x = 0; x < W; x += 1) {
        const frame = head - x;
        const cx = (x - 0.5 + offset) * colW;
        let zone = 0;
        while (zone < 3 && cx >= bounds[zone + 1]) zone += 1;
        // Cross-fade one chunk wide around each stage boundary.
        let za = zone;
        let zb = zone;
        let t = 0;
        if (zone < 3 && bounds[zone + 1] - cx < half) {
          zb = zone + 1;
          t = 0.5 - (bounds[zone + 1] - cx) / (2 * half);
        } else if (zone > 0 && cx - bounds[zone] < half) {
          za = zone - 1;
          t = 0.5 + (cx - bounds[zone]) / (2 * half);
        }
        t = t * t * (3 - 2 * t);

        for (let r = 0; r < H; r += 1) {
          const bin = H - 1 - r;
          colorAt(za, frame, bin, colorA);
          if (za !== zb) {
            colorAt(zb, frame, bin, colorB);
            for (let c = 0; c < 4; c += 1) colorA[c] += (colorB[c] - colorA[c]) * t;
          }
          const o = (r * W + x) * 4;
          data[o] = colorA[0];
          data[o + 1] = colorA[1];
          data[o + 2] = colorA[2];
          data[o + 3] = colorA[3] * rowFade[r];
        }
      }
      bctx.putImageData(image, 0, 0);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, cssW, cssH);
      // Snap the scroll to device pixels so cells keep hard edges as they move.
      const snap = (v) => Math.round(v * dpr) / dpr;
      const dx = snap((offset - 1) * colW);

      // Every stage: nearest-neighbour cells, never a smoothed upscale.
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buffer, 0, 0, W, H, dx, 0, W * colW, cssH);

      // Retrieve and Reason: cut the index chunks apart.
      const x0 = bounds[1];
      const x1 = bounds[3];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, 0, x1 - x0, cssH);
      ctx.clip();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      const gap = Math.max(1, Math.round(colW * 0.3));
      for (let x = 0; x < W; x += 1) {
        if ((((head - x) % CHUNK) + CHUNK) % CHUNK !== CHUNK - 1) continue;
        const lx = dx + x * colW;
        if (lx < x0 - colW || lx > x1 + colW) continue;
        ctx.fillRect(snap(lx - gap / 2), 0, gap, cssH);
      }
      for (let j = 1; j < ROWS; j += 1) {
        const y = cssH - j * CHUNK * rowH;
        ctx.fillRect(x0, snap(y - gap / 2), x1 - x0, gap);
      }
      ctx.restore();

      // Stage boundaries continue the rules beside the labels (--line-2 on --bg).
      ctx.fillStyle = 'rgba(94, 88, 80, .6)';
      bounds.forEach((bx) => ctx.fillRect(Math.round(bx), 0, 1, cssH));
    }

    let running = false;
    let raf = 0;
    let last = 0;
    let offset = 0;
    let inView = true;

    function tick(now) {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      offset += dt * SPEED;
      while (offset >= 1) {
        generate();
        offset -= 1;
      }
      render(offset);
      raf = window.requestAnimationFrame(tick);
    }
    function start() {
      if (running || isStatic || reduceMotion.matches || !inView || document.hidden || !image) return;
      running = true;
      last = performance.now();
      raf = window.requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
    function draw() {
      if (!measure()) return;
      render(offset);
      figure.setAttribute('data-ready', '');
      start();
    }

    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
    else window.addEventListener('resize', draw);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        if (inView) start();
        else stop();
      }).observe(figure);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) stop();
      else start();
    });
  }

  /* ------------------------------------------------------------------- boot */

  [initHeader, initNav, initScrollSpy, initProjectDialog, initFilters, initCopyButtons, initSignal]
    .forEach((init) => {
      try {
        init();
      } catch (error) {
        // One broken enhancement should never take the others down.
        console.error(error);
      }
    });
})();
