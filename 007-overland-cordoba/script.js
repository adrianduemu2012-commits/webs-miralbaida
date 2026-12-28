(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('menuBtn');
  const nav = document.getElementById('navLinks');
  const header = document.querySelector('.site-header');
  const progress = document.getElementById('progressBar');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let io = null;

  // Progressive enhancement: without this class (JS blocked/failed) the
  // entire page and mobile nav stay visible and usable.
  root.classList.add('js-ready');

  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      const hash = a.getAttribute('href');
      const target = hash && hash.startsWith('#') ? document.querySelector(hash) : null;
      setMenu(false);
      if (target) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    }));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  // Reveal on scroll in both directions; reduced-motion users always see content.
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  function syncMotion() {
    if (mqReduce.matches || !('IntersectionObserver' in window)) {
      if (io) { io.disconnect(); io = null; }
      root.classList.remove('reveal-ready');
      reveals.forEach(el => el.classList.add('visible'));
      return;
    }
    if (!io) {
      io = new IntersectionObserver((entries) => {
        entries.forEach(e => e.target.classList.toggle('visible', e.isIntersecting));
      }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
      root.classList.add('reveal-ready');
      reveals.forEach(el => {
        el.classList.remove('visible');
        io.observe(el);
      });
    }
  }
  syncMotion();
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', syncMotion);

  let lastY = window.scrollY;
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const y = window.scrollY;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
      if (header) {
        const down = y > lastY && y > 120;
        header.classList.toggle('hide', down && !(nav && nav.classList.contains('open')));
      }
      lastY = y;
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* Piloto 07 · MotionSites «Plano de taller vivo»: scroll ligado en ambos sentidos */
(() => {
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  // 1) Titulares h2 ensamblados palabra a palabra (conserva <em> y color de acento)
  const splitHeading = (el) => {
    if (el.dataset.msSplit) return;
    el.dataset.msSplit = '1';
    const label = (el.textContent || '').replace(/\s+/g, ' ').trim();
    let idx = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) { walk(child); return; }
        if (child.nodeType !== Node.TEXT_NODE) return;
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const outer = document.createElement('span');
          outer.className = 'hw';
          outer.setAttribute('aria-hidden', 'true');
          const inner = document.createElement('span');
          inner.className = 'hwi';
          inner.style.setProperty('--wi', String(idx++));
          inner.textContent = part;
          outer.appendChild(inner);
          frag.appendChild(outer);
        });
        node.replaceChild(frag, child);
      });
    };
    el.setAttribute('aria-label', label);
    walk(el);
  };
  document.querySelectorAll('.section-head h2, .about-panel h2, .contact-card h2').forEach(splitHeading);

  // 2) Párrafo que se ilumina palabra a palabra (técnica 10)
  const sr = document.querySelector('.ms-sr');
  let srSpans = [];
  if (sr && !sr.dataset.msSrDone) {
    sr.dataset.msSrDone = '1';
    const highlights = new Set(['Poniente', 'Norte.', 'C.', 'Albolafia,']);
    const walker = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) { walker(child); return; }
        if (child.nodeType !== Node.TEXT_NODE) return;
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.className = highlights.has(part) ? 'sp hl' : 'sp';
          s.textContent = part;
          frag.appendChild(s);
        });
        node.replaceChild(frag, child);
      });
    };
    walker(sr);
    srSpans = Array.from(sr.querySelectorAll('.sp'));
  }

  // 3) Elementos ligados al scroll
  const ghost = document.querySelector('.ms-ghost');
  const hero = document.querySelector('.hero');
  const strip = document.querySelector('.local-strip');
  const rails = strip ? Array.from(strip.querySelectorAll('.ms-rail')) : [];
  const setWidths = new WeakMap();
  const measure = () => {
    rails.forEach((row) => {
      const set = row.querySelector('.ms-set');
      if (set) setWidths.set(row, set.getBoundingClientRect().width || 1);
    });
  };
  measure();

  const grid = document.querySelector('.services-grid');
  const cards = grid ? Array.from(grid.querySelectorAll('.service')) : [];
  const header = document.querySelector('.site-header');

  const resetMotion = () => {
    rails.forEach((row) => { row.style.transform = ''; });
    srSpans.forEach((s) => { s.style.opacity = ''; });
    cards.forEach((c) => { c.style.scale = ''; });
    if (ghost) ghost.style.transform = '';
  };

  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight || 800;
    const y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('ms-scrolled', y > 16);
    if (reduceMQ.matches) return;

    // Wordmark fantasma: parallax vertical + deriva horizontal suave dentro del hero
    if (ghost && hero) {
      const hr = hero.getBoundingClientRect();
      if (hr.bottom > 0 && hr.top < vh) {
        const gx = clamp(-y * 0.06, -56, 0);
        const gy = y * 0.22;
        ghost.style.transform = `translate3d(calc(-50% + ${gx.toFixed(1)}px), ${gy.toFixed(1)}px, 0)`;
      }
    }

    // Cintas opuestas: se desplazan al bajar y revierten al subir, sin cortes
    if (strip && rails.length) {
      const srRect = strip.getBoundingClientRect();
      if (srRect.bottom > -200 && srRect.top < vh + 200) {
        const offset = (vh - srRect.top) * 0.45;
        rails.forEach((row) => {
          const dir = parseFloat(row.dataset.dir || '1');
          const setW = setWidths.get(row) || 1;
          const norm = ((offset % setW) + setW) % setW;
          const x = dir > 0 ? (-setW + norm) : (-setW - norm);
          row.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
        });
      }
    }

    // Iluminación palabra a palabra según posición de lectura
    if (sr && srSpans.length) {
      const r = sr.getBoundingClientRect();
      if (r.bottom > -80 && r.top < vh + 80) {
        const p = clamp((0.82 * vh - r.top) / (0.6 * vh + r.height), 0, 1);
        const N = srSpans.length;
        srSpans.forEach((s, i) => {
          const a = i / N - 0.08, b = i / N + 0.05;
          const t = clamp((p - a) / (b - a), 0, 1);
          s.style.opacity = (0.22 + 0.78 * t).toFixed(3);
        });
      }
    }

    // Láminas apiladas en móvil (técnica 5: escala 1 - (n-1-i)*0.03)
    if (grid && cards.length && window.innerWidth <= 980) {
      const gr = grid.getBoundingClientRect();
      if (gr.bottom > 0 && gr.top < vh) {
        const n = cards.length;
        const tops = cards.map((c) => c.getBoundingClientRect().top);
        const heights = cards.map((c) => c.offsetHeight || 1);
        cards.forEach((card, i) => {
          const depth = n - 1 - i;
          if (depth <= 0) { card.style.scale = '1'; return; }
          const stickTop = 86 + i * 14;
          const nextTop = tops[i + 1];
          const t = clamp((stickTop + heights[i] - nextTop) / heights[i], 0, 1);
          const target = 1 - depth * 0.03;
          card.style.scale = (1 + (target - 1) * t).toFixed(4);
        });
      }
    }
  };

  const onScroll = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { measure(); onScroll(); }, { passive: true });
  if (reduceMQ.addEventListener) {
    reduceMQ.addEventListener('change', () => { if (reduceMQ.matches) resetMotion(); update(); });
  }
  update();
})();
