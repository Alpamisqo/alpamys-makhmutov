/* Alpamys Makhmutov | site interactions (no dependencies) */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* =========================================================
     INTRO: ALPAMYS MAKHMUTOV appears first, then the story
     flashes full-screen behind it, frame by frame, in order.
     ========================================================= */
  const FRAMES = [
    'fun6', 'fun7', 'fishing2', 'fun112',             // childhood in Nukus
    'still-costume', 'fun5', 'new',                   // Karakalpak roots, the medal
    'quail3', 'still-quailmic', 'emergency5',         // quail farm, alert device
    'filter1', 'still-school', 'unicef', 'new2',      // clean water, climate
    'new3', 'still-zamon', 'new6',                    // podiums, TV, stage
    'still-shoot', 'fishingnew',                      // rod & rifle
    'still-reaction', 'profile'                       // Cornell
  ];
  const FRAME_MS = 105;
  const NAME_FIRST_MS = 1100;

  const intro = $('#intro');
  let introDone = false;
  let skipRequested = false;

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    root.classList.remove('intro-on');
    root.classList.add('ready');
    if (intro) {
      intro.classList.add('leave');
      setTimeout(() => intro.remove(), 1000);
    }
    endFlock();
    document.removeEventListener('keydown', onIntroKey);
    startAfterIntro();
  }
  function onIntroKey(e) {
    if (e.key !== 'Escape') return;
    skipRequested = true;
    finishIntro();
  }

  async function runIntro() {
    if (!root.classList.contains('intro-on') || !intro) {
      root.classList.add('ready');
      endFlock(true);
      startAfterIntro();
      return;
    }
    $('.intro-skip', intro).addEventListener('click', () => { skipRequested = true; finishIntro(); });
    document.addEventListener('keydown', onIntroKey);

    const orn = $('.intro-orn', intro);
    const count = $('.intro-count', intro);
    const stage = $('.intro-frames', intro);
    const size = window.innerWidth > 900 ? 'md' : 'sm';

    // Phase 1: the name is already rising (CSS). Preload frames; the ornament draws as they arrive.
    const imgs = FRAMES.map((n) => { const im = new Image(); im.decoding = 'async'; im.alt = ''; im.src = `assets/img/${size}/${n}.jpg`; return im; });
    const finalImg = new Image(); finalImg.alt = ''; finalImg.src = `assets/img/${size}/shanarak.jpg`;
    let loaded = 0;
    const setP = (p) => {
      orn.style.setProperty('--p', p.toFixed(3));
      count.textContent = String(Math.round(p * 100)).padStart(2, '0');
    };
    const all = Promise.all(imgs.map((im) => new Promise((res) => {
      const done = () => { loaded++; setP(loaded / imgs.length); res(); };
      if (im.complete) done(); else { im.onload = done; im.onerror = done; }
    })));
    await Promise.all([Promise.race([all, wait(3200)]), wait(NAME_FIRST_MS)]);
    setP(1);
    if (skipRequested) return;

    // Phase 2: full-screen frames behind the name, fast and in order.
    for (const im of imgs) {
      if (skipRequested) return;
      if (!im.naturalWidth) continue;
      const f = im.cloneNode();
      stage.appendChild(f);
      if (stage.children.length > 3) stage.firstElementChild.remove();
      await wait(FRAME_MS);
    }
    if (skipRequested) return;

    // Phase 3: land on the shanaraq, then dissolve into the karauy hero.
    finalImg.className = 'final';
    stage.appendChild(finalImg);
    await wait(650);
    finishIntro();
  }

  /* =========================================================
     FLOCK: little pointer-arrows that swarm the name.
     They only live during the intro, then fade away.
     ========================================================= */
  const flock = $('.flock');
  const fctx = flock && flock.getContext('2d');
  let boids = [];
  let fW = 0, fH = 0;
  let flockOn = false;
  const pointer = { x: 0, y: 0, active: false, last: 0 };
  const BOID_COLORS = ['#ffffff', '#ff4a1c', '#f2f2f0', '#ff8a5c', '#9a9aa3'];

  function sizeFlock() {
    if (!flock) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fW = window.innerWidth; fH = window.innerHeight;
    flock.width = fW * dpr; flock.height = fH * dpr;
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function initFlock() {
    if (!flock || reduce || !root.classList.contains('intro-on')) return;
    sizeFlock();
    const n = window.innerWidth < 700 ? 22 : 40;
    boids = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * fW, y: Math.random() * fH,
      vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3,
      c: BOID_COLORS[i % BOID_COLORS.length], s: 0.85 + Math.random() * 0.5
    }));
    window.addEventListener('pointermove', onFlockPointer, { passive: true });
    flockOn = true;
  }
  function onFlockPointer(e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; pointer.last = performance.now(); }
  function endFlock(immediate) {
    if (!flock) return;
    window.removeEventListener('pointermove', onFlockPointer);
    if (immediate) { flockOn = false; flock.remove(); return; }
    flock.classList.add('gone');
    setTimeout(() => { flockOn = false; flock.remove(); }, 900);
  }
  function tickFlock(now) {
    if (!fctx || !boids.length) return;
    if (now - pointer.last > 2000) pointer.active = false;
    // Without a pointer, they orbit the name in the middle of the screen.
    const tx = pointer.active ? pointer.x : fW / 2;
    const ty = pointer.active ? pointer.y : fH / 2;
    const orbit = pointer.active ? 80 : Math.min(fW, fH) * 0.32;
    fctx.clearRect(0, 0, fW, fH);
    for (const b of boids) {
      let sx = 0, sy = 0, ax = 0, ay = 0, n = 0;
      for (const o of boids) {
        if (o === b) continue;
        const dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < 3600) {
          n++; ax += o.vx; ay += o.vy;
          if (d2 < 520) { sx -= dx / (d2 + 1) * 18; sy -= dy / (d2 + 1) * 18; }
        }
      }
      if (n) { b.vx += (ax / n - b.vx) * 0.05; b.vy += (ay / n - b.vy) * 0.05; }
      b.vx += sx * 0.05; b.vy += sy * 0.05;
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
      const pull = d > orbit ? 0.11 : -0.06;
      b.vx += (dx / d) * pull + (-dy / d) * 0.09;
      b.vy += (dy / d) * pull + (dx / d) * 0.09;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const max = 4.2, min = 1.2;
      if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
      if (sp < min) { b.vx *= min / sp; b.vy *= min / sp; }
      b.x += b.vx; b.y += b.vy;

      fctx.save();
      fctx.translate(b.x, b.y);
      fctx.rotate(Math.atan2(b.vy, b.vx));
      fctx.scale(b.s, b.s);
      fctx.beginPath();
      fctx.moveTo(9, 0); fctx.lineTo(-6, -6); fctx.lineTo(-2.5, 0); fctx.lineTo(-6, 6); fctx.closePath();
      fctx.fillStyle = b.c;
      fctx.globalAlpha = 0.9;
      fctx.fill();
      fctx.restore();
    }
  }

  /* =========================================================
     HERO: ceiling parallax, shanaraq pin, sunbeam dust
     ========================================================= */
  const hero = $('.karauy');
  const par = $('.k-par');
  const pin = $('.k-pin');
  const beam = $('.k-beam');
  const IMG_W = 1280, IMG_H = 853;
  const RING = { pinX: 446, pinY: 150, cx: 750 }; // points on the shanaraq, in source-image pixels
  let heroVisible = true;
  let heroW = 0, heroH = 0, ringCx = 0;

  function layoutCrown() {
    if (!hero) return;
    heroW = hero.clientWidth; heroH = hero.clientHeight;
    const ceil = $('.k-ceiling');
    const cw = ceil ? ceil.clientWidth : heroW, ch = ceil ? ceil.clientHeight : heroH;
    const s = Math.max(cw / IMG_W, ch / IMG_H);
    const ox = (cw - IMG_W * s) * 0.58;
    const oy = (ch - IMG_H * s) * 0.20;
    if (pin) {
      const narrow = heroW < 600; // the nav covers the upper arc on phones
      pin.style.left = `${ox + (narrow ? 432 : RING.pinX) * s}px`;
      pin.style.top = `${oy + (narrow ? 262 : RING.pinY) * s}px`;
    }
    const originX = cw * 0.58;
    ringCx = originX + (ox + RING.cx * s - originX) * 1.16;
    if (beam) beam.style.setProperty('--bx', `${ringCx}px`);
  }

  let mx = 0, my = 0, cx = 0, cy = 0, sp = 0;
  if (finePointer && !reduce) {
    window.addEventListener('pointermove', (e) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }
  function tickCeiling() {
    if (!par || reduce) return;
    const p = clamp(window.scrollY / Math.max(1, heroH), 0, 1);
    cx += (mx - cx) * 0.05; cy += (my - cy) * 0.05; sp += (p - sp) * 0.12;
    par.style.transform =
      `translate3d(${(-cx * 18).toFixed(2)}px, ${(-cy * 12 + sp * heroH * 0.22).toFixed(2)}px, 0) ` +
      `rotate(${(sp * 6 + cx * 0.8).toFixed(3)}deg) scale(${(1 + sp * 0.18).toFixed(4)})`;
  }

  const dust = $('.k-dust');
  const dctx = dust && dust.getContext('2d');
  let motes = [];
  function sizeDust() {
    if (!dust) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dust.width = heroW * dpr; dust.height = heroH * dpr;
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    motes = Array.from({ length: heroW < 700 ? 30 : 64 }, () => newMote(true));
  }
  function newMote(anywhere) {
    return { y: anywhere ? Math.random() * heroH * 0.85 : -10, t: Math.random() * 1000, spread: Math.random() - 0.5, r: 0.5 + Math.random() * 1.6, v: 0.08 + Math.random() * 0.2, a: 0.2 + Math.random() * 0.5 };
  }
  function tickDust(time) {
    if (!dctx || reduce) return;
    dctx.clearRect(0, 0, heroW, heroH);
    const topW = Math.min(heroW * 0.7, 900) * 0.18, botW = Math.min(heroW * 0.7, 900);
    for (const m of motes) {
      m.y += m.v; m.t += 0.01;
      if (m.y > heroH * 0.9) Object.assign(m, newMote(false));
      const k = m.y / heroH;
      const x = ringCx + m.spread * (topW + (botW - topW) * k) + Math.sin(m.t + m.spread * 9) * 14;
      const tw = 0.55 + 0.45 * Math.sin(time * 0.002 + m.t * 7);
      dctx.beginPath();
      dctx.fillStyle = `rgba(255, 236, 214, ${(m.a * tw * (1 - k * 0.8)).toFixed(3)})`;
      dctx.arc(x, m.y, m.r, 0, Math.PI * 2);
      dctx.fill();
    }
  }

  /* =========================================================
     MAIN LOOP
     ========================================================= */
  function loop(now) {
    if (!document.hidden) {
      if (heroVisible) { tickCeiling(); tickDust(now); }
      if (flockOn) tickFlock(now);
    }
    requestAnimationFrame(loop);
  }

  /* =========================================================
     SCROLL: progress bar, solid nav, active link
     ========================================================= */
  const nav = $('#nav');
  const bar = $('.progress span');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${clamp(window.scrollY / Math.max(1, max), 0, 1)})`;
      if (nav) nav.classList.toggle('solid', window.scrollY > 40);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  const links = $$('.nav-links a');
  const sectionIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${en.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => sectionIO.observe(s));

  const menuBtn = $('.menu-btn');
  const menu = $('#mobile-menu');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    if (open) nav.classList.add('solid');
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  }

  /* =========================================================
     REVEAL + COUNT-UP
     ========================================================= */
  const revealEls = $$('[data-reveal]');
  revealEls.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.hasAttribute('data-reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--rd', `${Math.min(i * 0.06, 0.36)}s`);
  });

  function countUp(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const end = Number(el.dataset.count);
    const dec = Number(el.dataset.dec || 0);
    const sep = el.hasAttribute('data-sep');
    const fmt = (v) => {
      if (dec) return v.toFixed(dec);
      return sep ? Math.round(v).toLocaleString('en-US') : String(Math.round(v));
    };
    if (reduce) { el.textContent = fmt(end); return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const k = clamp((t - t0) / dur, 0, 1);
      el.textContent = fmt(end * (1 - Math.pow(2, -10 * k)));
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(end);
    };
    requestAnimationFrame(step);
  }

  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      $$('[data-count]', en.target).forEach(countUp);
      if (en.target.hasAttribute('data-count')) countUp(en.target);
      revealIO.unobserve(en.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

  /* =========================================================
     VIDEOS: muted, looping, play while on screen, pausable
     ========================================================= */
  const videos = $$('.loop-video');
  const videoIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting && !v.dataset.userPaused) v.play().catch(() => {});
      else v.pause();
    });
  }, { threshold: 0.2 });
  videos.forEach((v) => {
    v.muted = true;
    v.defaultMuted = true;
    // Reduced-motion visitors see the poster frame instead of a looping clip.
    if (reduce) v.dataset.userPaused = '1';
    videoIO.observe(v);
  });

  /* =========================================================
     CAMERA ROLL marquee
     ========================================================= */
  const roll = $('.roll');
  const set = $('.roll-set');
  if (set && !reduce) {
    Array.from(set.children).forEach((n) => {
      const c = n.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('tabindex', '-1');
      set.appendChild(c);
    });
  }
  const rollBtn = $('.roll-toggle');
  if (rollBtn) {
    if (reduce) rollBtn.hidden = true;
    rollBtn.addEventListener('click', () => {
      const paused = roll.classList.toggle('paused');
      rollBtn.setAttribute('aria-pressed', String(paused));
      rollBtn.textContent = paused ? 'Play' : 'Pause';
    });
  }

  /* =========================================================
     LIGHTBOX
     ========================================================= */
  const lb = $('.lightbox');
  if (lb && typeof lb.showModal === 'function') {
    const lbImg = $('img', lb), lbCap = $('.lb-cap', lb);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-lightbox]');
      if (!a) return;
      e.preventDefault();
      lbImg.src = a.getAttribute('href');
      lbImg.alt = a.dataset.lightbox;
      lbCap.textContent = a.dataset.lightbox;
      lb.showModal();
    });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  /* =========================================================
     COPY EMAIL
     ========================================================= */
  const copyBtn = $('.copy-email');
  const copyStatus = $('.copy-status');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
        copyStatus.textContent = `Copied ${email} to your clipboard.`;
      } catch {
        copyStatus.textContent = `Couldn't copy automatically. The address is ${email}.`;
      }
      setTimeout(() => { copyStatus.textContent = ''; }, 4000);
    });
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function startAfterIntro() {
    revealEls.forEach((el) => revealIO.observe(el));
  }

  layoutCrown();
  sizeDust();
  initFlock();
  if (hero) new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }, { threshold: 0 }).observe(hero);
  let rT;
  window.addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { layoutCrown(); sizeDust(); if (flockOn) sizeFlock(); }, 120);
  });
  onScroll();
  requestAnimationFrame(loop);
  runIntro();
})();
