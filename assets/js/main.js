/* Meridian Digital: page behaviour. No dependencies. */
(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  window.__mdReady = true;
  const $ = (s) => document.querySelector(s);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1025px)').matches;

  /* ---------- smooth, momentum scrolling (Lenis, self-hosted) ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({
      lerp: reduced ? 0.2 : 0.075,   // lower = more glide; gentler and shorter when reduced motion is on
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,               // phones keep their own native momentum
      anchors: true,                  // in-page links glide to their section (header clearance comes from scroll-padding-top)
    });
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* ---------- hero copy drifts up and fades as you leave it ---------- */
  const heroInner = $('.hero-inner');
  const heroEl = $('.hero');
  if (heroInner && heroEl) {
    const drift = () => {
      const h = heroEl.offsetHeight;
      const y = Math.min(window.scrollY, h);
      const k = reduced ? 0.08 : 0.28;
      heroInner.style.transform = 'translate3d(0,' + (-y * k).toFixed(1) + 'px,0)';
      heroInner.style.opacity = String(Math.max(0, 1 - (y / h) * 1.25).toFixed(3));
    };
    if (lenis) lenis.on('scroll', drift); else window.addEventListener('scroll', drift, { passive: true });
    drift();
  }

  /* ---------- scroll-linked motion ----------
     One animation loop reads the scroll position and speed each frame and drives:
     the hero background (slower than the page), parallax text and cards,
     the scrolling band (speeds up and follows scroll direction), and the
     particle background (reads window.__md.vel). */
  const md = (window.__md = { vel: 0 });
  const small = window.matchMedia('(max-width: 767px)').matches;
  const depth = (reduced ? 0.35 : 1) * (small ? 0.55 : 1);

  // Parallax layers: cache each element's resting position, then offset by distance from screen centre.
  const layers = [...document.querySelectorAll('[data-speed]')].map((el) => ({ el, speed: parseFloat(el.dataset.speed) || 0, top: 0, h: 0, y: 0 }));
  const measure = () => {
    const sy = window.scrollY;
    layers.forEach((l) => {
      const r = l.el.getBoundingClientRect();
      l.top = r.top + sy - l.y; // remove our own offset from the measurement
      l.h = r.height;
    });
  };
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(document.body);

  // Hero background layers move slower than the page.
  const heroBg = [$('#net')].filter(Boolean);

  // Scroll-reactive marquee.
  const track = $('.marquee-track');
  let mx = 0, mdir = -1, marqueeOn = true;
  if (track && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { marqueeOn = e.isIntersecting; }).observe(track);
  }

  let lastY = window.scrollY;
  const motion = () => {
    const sy = window.scrollY;
    const vh = window.innerHeight;
    const raw = sy - lastY;
    lastY = sy;
    md.vel += (raw - md.vel) * 0.25;          // smoothed px per frame, signed
    if (Math.abs(md.vel) < 0.01) md.vel = 0;

    // hero background
    if (sy < vh * 1.5) {
      const off = (sy * 0.35 * depth).toFixed(1);
      heroBg.forEach((c) => { c.style.translate = '0 ' + off + 'px'; });
    }

    // parallax layers (only those near the screen)
    const centre = sy + vh / 2;
    for (const l of layers) {
      if (l.top + l.h < sy - 200 || l.top > sy + vh + 200) continue;
      const d = l.top + l.h / 2 - centre;
      const y = Math.max(-70, Math.min(70, -d * l.speed * depth));
      if (Math.abs(y - l.y) > 0.1) {
        l.y = y;
        l.el.style.translate = '0 ' + y.toFixed(1) + 'px';
      }
    }

    // marquee: steady drift, boosted by scroll speed, direction follows scroll
    if (track && marqueeOn) {
      if (md.vel > 0.5) mdir = -1; else if (md.vel < -0.5) mdir = 1;
      const base = reduced ? 0.25 : 0.6;
      mx += mdir * (base + Math.min(14, Math.abs(md.vel) * 0.6) * (reduced ? 0.3 : 1));
      const half = track.scrollWidth / 2;
      if (half > 0) { if (mx <= -half) mx += half; if (mx > 0) mx -= half; }
      track.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,0,0)';
    }

    requestAnimationFrame(motion);
  };
  requestAnimationFrame(motion);

  /* ---------- magnetic liquid-metal buttons ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.pill').forEach((btn) => {
      const pull = reduced ? 0.08 : 0.22;
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        btn.style.setProperty('--mx', x + 'px');
        btn.style.setProperty('--my', y + 'px');
        btn.style.translate = ((x - r.width / 2) * pull).toFixed(1) + 'px ' + ((y - r.height / 2) * pull * 1.3).toFixed(1) + 'px';
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.translate = '';
        btn.style.removeProperty('--mx');
        btn.style.removeProperty('--my');
      });
    });
  }

  /* ---------- typed headline ---------- */
  const typed = $('#typed');
  const words = ['local trades', 'HVAC pros', 'roofers', 'landscapers', 'plumbers', 'electricians'];
  if (typed) {
    let w = 0, i = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      if (deleting) {
        i--;
        if (i <= 0) { deleting = false; w = (w + 1) % words.length; }
      } else {
        i++;
        if (i >= words[w].length) { deleting = true; typed.textContent = words[w]; return setTimeout(tick, 2200); }
      }
      typed.textContent = (deleting ? word : words[w]).slice(0, Math.max(0, i));
      setTimeout(tick, deleting ? 40 : 75);
    };
    setTimeout(tick, 2600);
  }

  /* ---------- hero network canvas ---------- */
  const canvas = $('#net');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, pts = [], raf = 0, visible = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const mouse = { x: -9999, y: -9999 };

    const init = () => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, (W * H) / 16000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const max = 150;
      for (let a = 0; a < pts.length; a++) {
        const p = pts[a];
        {
          const k = reduced ? 0.35 : 1;
          p.x += p.vx * k; p.y += p.vy * k;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
        }
        for (let b = a + 1; b < pts.length; b++) {
          const q = pts[b];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < max) {
            ctx.strokeStyle = `rgba(216,180,254,${(1 - d / max) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        const md = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        if (md < 200) {
          ctx.strokeStyle = `rgba(216,180,254,${(1 - md / 200) * 0.45})`;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(216,180,254,0.6)';
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      if (visible) raf = requestAnimationFrame(draw);
    };
    init(); draw();
    window.addEventListener('resize', () => { cancelAnimationFrame(raf); init(); draw(); });
    canvas.parentElement.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;

    });
    canvas.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    }).observe(canvas);
  }

  /* ---------- custom cursor ---------- */
  const cursor = $('#cursor');
  if (cursor && fine) {
    root.classList.add('wt-cursor-ready');
    const dot = cursor.querySelector('.cursor-dot');
    const ring = cursor.querySelector('.cursor-ring');
    let x = -100, y = -100, rx = -100, ry = -100, running = false;
    const loop = () => {
      rx += (x - rx) * (reduced ? 1 : 0.18);
      ry += (y - ry) * (reduced ? 1 : 0.18);
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (Math.abs(x - rx) > 0.2 || Math.abs(y - ry) > 0.2) requestAnimationFrame(loop); else running = false;
    };
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      cursor.classList.toggle('is-hover', !!e.target.closest('a, button, summary, input, select, textarea, label'));
    });
    document.addEventListener('pointerleave', () => { x = y = -100; });
  }

  /* ---------- header progress, back-to-top ring ---------- */
  const progress = $('#progress');
  const totop = $('#totop');
  const bar = $('#totopBar');
  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? window.scrollY / max : 0;
    progress.style.transform = `scaleX(${p.toFixed(4)})`;
    bar.style.strokeDashoffset = (132 * (1 - p)).toFixed(1);
    totop.classList.toggle('on', window.scrollY > window.innerHeight * 0.8);
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const burger = $('#burger');
  const menu = $('#menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    if (lenis) { open ? lenis.stop() : lenis.start(); } else { document.body.style.overflow = open ? 'hidden' : ''; }
  };
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (open) menu.querySelector('a').focus(); // move keyboard / screen-reader focus into the menu
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (menu.hidden) return;
    if (e.key === 'Escape') { setMenu(false); burger.focus(); return; }
    if (e.key === 'Tab') {
      // keep Tab inside the open menu (its links plus the close button)
      const items = [burger, ...menu.querySelectorAll('a')];
      const i = items.indexOf(document.activeElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i === -1 || i === items.length - 1 ? 0 : i + 1);
      e.preventDefault();
      items[next].focus();
    }
  });

  /* ---------- in-page links move focus too ----------
     Smooth scrolling handles the movement; this makes keyboard and screen-reader users
     continue from the section they jumped to (skip link, nav links, back to top). */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- reveals ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
        const delay = el.dataset.delay != null ? Number(el.dataset.delay) * (reduced ? 0.4 : 1) : Math.min(sibs.indexOf(el), 5) * 90;
        el.style.transitionDelay = delay + 'ms';
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  /* ---------- letter-by-letter heading reveal ----------
     Headings are split into words and letters (or just words for the long quote).
     Screen readers get the original text via aria-label; the pieces are hidden from them.
     Plays as a heading scrolls into view; resets only when it drops back below the
     screen (scrolling up), so scrolling down again replays it. */
  const splitTargets = document.querySelectorAll('.hero-title, .h2, .card-title, .step h3, .statement-quote, .foot-logo');
  const splitEl = (el) => {
    const mode = el.dataset.split === 'words' ? 'words' : 'chars';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.setAttribute('aria-hidden', 'true');
            if (mode === 'words') {
              w.classList.add('ch');
              w.style.setProperty('--i', i++);
              const inner = document.createElement('span');
              inner.className = 'chi';
              inner.textContent = part;
              w.appendChild(inner);
            } else {
              [...part].forEach((c) => {
                const ch = document.createElement('span');
                ch.className = 'ch';
                ch.style.setProperty('--i', i++);
                const inner = document.createElement('span');
                inner.className = 'chi';
                inner.textContent = c;
                ch.appendChild(inner);
                w.appendChild(ch);
              });
            }
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          if (child.classList.contains('typed')) {
            // the rotating typed word animates as one piece, after the letters before it
            child.classList.add('ch-unit');
            child.setAttribute('aria-hidden', 'true');
            child.style.setProperty('--i', i + 4);
          } else if (child.tagName !== 'BR') {
            walk(child);
          }
        }
      });
    };
    walk(el);
    el.prepend(sr);
    el.classList.add('is-split');
  };
  splitTargets.forEach(splitEl);

  // Once the last letter has landed, freeze the letters and let the steel finish settle in.
  const playIn = (el) => {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    const pieces = el.querySelectorAll('.ch, .ch-unit').length;
    const stagger = parseFloat(getComputedStyle(el).getPropertyValue('--stagger')) || 26;
    const longest = reduced ? 650 : 1350; // longest single-letter transition, plus a little
    clearTimeout(el._doneTimer);
    el._doneTimer = setTimeout(() => el.classList.add('is-done'), (pieces + 4) * stagger + longest);
  };
  const reset = (el) => {
    clearTimeout(el._doneTimer);
    el.classList.remove('is-in', 'is-done');
  };

  if ('IntersectionObserver' in window) {
    const sio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const el = en.target;
        if (en.isIntersecting) {
          playIn(el);
        } else if (en.boundingClientRect.top > 0) {
          reset(el); // left through the bottom: ready to replay
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.2 });
    splitTargets.forEach((el) => sio.observe(el));
  } else {
    splitTargets.forEach((el) => { el.classList.add('is-in', 'is-done'); });
  }

  /* ---------- quote form (Formspree) ---------- */
  const form = $('#quoteForm');
  const status = $('#formStatus');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.className = 'form-status';
    let bad = null;
    form.querySelectorAll('[required]').forEach((f) => {
      const ok = f.checkValidity();
      f.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = f;
    });
    if (bad) {
      status.textContent = 'Please fill in your name, business, email, trade and the service you are interested in.';
      status.classList.add('err');
      bad.focus();
      return;
    }
    // Placeholder guard: remove once the real Formspree ID is in place.
    if (form.action.includes('YOUR_FORM_ID')) {
      status.textContent = 'This form is not connected yet. Add the Formspree form ID in index.html.';
      status.classList.add('err');
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.textContent = 'Sending...';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      form.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid'));
      status.textContent = 'Thank you. Your request is in, and we will be in touch.';
      status.classList.add('ok');
    } catch {
      status.textContent = 'Something went wrong sending that. Please try again in a moment.';
      status.classList.add('err');
    } finally {
      btn.disabled = false;
    }
  });
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) e.target.setAttribute('aria-invalid', 'false');
  });

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
