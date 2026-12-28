/* ============================================================
   PRANSHUL SUTHAR — PORTFOLIO JS
   Vanilla · GPU-friendly · rAF-driven
   ============================================================ */
(() => {
'use strict';

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp  = (a, b, t) => a + (b - a) * t;

const isTouch  = matchMedia('(hover:none),(pointer:coarse)').matches;
const isMobile = () => innerWidth < 900;
const reduced  = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============================================================
   1. PRELOADER — particle name assembly
   ============================================================ */
function initPreloader() {
  const pre    = $('#preloader');
  const hero   = $('#hero');
  const canvas = $('#preCanvas');

  document.body.classList.add('no-scroll');

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    pre.classList.add('done');
    document.body.classList.remove('no-scroll');
    hero.classList.add('ready');
    setTimeout(() => {
      $$('.hero .reveal-fade, .hero .reveal-up').forEach((el, i) => {
        el.style.transitionDelay = (0.45 + i * 0.12) + 's';
        el.classList.add('in-view');
      });
    }, 120);
    setTimeout(() => pre.remove(), 900);
  };

  if (reduced || !canvas || !canvas.getContext) {
    finish();
    return;
  }

  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0;

  const resize = () => {
    W = innerWidth; H = innerHeight;
    canvas.width  = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const sampleName = () => {
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const o = off.getContext('2d', { willReadFrequently: true });
    const twoLine = W < 680;
    const fs = twoLine ? Math.min(W * 0.16, 96) : Math.min(W * 0.085, 110);
    o.fillStyle = '#fff';
    o.font = `900 ${fs}px Archivo, system-ui, sans-serif`;
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    if (twoLine) {
      o.fillText('PRANSHUL', W / 2, H / 2 - fs * 0.55);
      o.fillText('SUTHAR',   W / 2, H / 2 + fs * 0.55);
    } else {
      o.fillText('PRANSHUL SUTHAR', W / 2, H / 2);
    }
    const gap = isMobile() ? 4 : 3;
    const data = o.getImageData(0, 0, W, H).data;
    const pts = [];
    for (let y = 0; y < H; y += gap) {
      for (let x = 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] > 140) pts.push({ x, y });
      }
    }
    return pts;
  };

  const easeOut = t => 1 - Math.pow(1 - t, 3);

  const run = (targets) => {
    const n = targets.length;
    if (!n) { setTimeout(finish, 400); return; }

    const maxP = isMobile() ? 1400 : 2800;
    let pts = targets;
    if (n > maxP) {
      const step = Math.ceil(n / maxP);
      pts = [];
      for (let i = 0; i < n; i += step) pts.push(targets[i]);
    }

    const N = pts.length;
    const P = new Array(N);
    for (let i = 0; i < N; i++) {
      const t = pts[i];
      const kind = Math.random();
      let sx, sy;
      if (kind < 0.35) {
        sx = Math.random() * W;
        sy = Math.random() < 0.5 ? -30 - Math.random() * H * 0.35 : H + 30 + Math.random() * H * 0.35;
      } else if (kind < 0.7) {
        sx = Math.random() < 0.5 ? -30 - Math.random() * W * 0.35 : W + 30 + Math.random() * W * 0.35;
        sy = Math.random() * H;
      } else {
        const a = Math.random() * Math.PI * 2;
        const r = Math.max(W, H) * (0.4 + Math.random() * 0.5);
        sx = W / 2 + Math.cos(a) * r;
        sy = H / 2 + Math.sin(a) * r;
      }
      P[i] = {
        sx, sy,
        x: sx, y: sy,
        tx: t.x, ty: t.y,
        ox: t.x, oy: t.y,
        delay: Math.random() * 0.35,
        size: Math.random() < 0.16 ? 1.6 : 1,
        bx: 0, by: 0, burst: false
      };
    }

    const T_IN = 1.7;
    const T_HOLD = 0.55;
    const T_OUT = 0.75;
    const TOTAL = T_IN + T_HOLD + T_OUT;
    const start = performance.now();

    const frame = (now) => {
      const el = (now - start) / 1000;
      ctx.clearRect(0, 0, W, H);

      for (let i = 0; i < N; i++) {
        const p = P[i];
        let alpha = 1;

        if (el < T_IN) {
          const raw = clamp((el - p.delay) / (T_IN * 0.7), 0, 1);
          const e = easeOut(raw);
          p.x = lerp(p.sx, p.tx, e);
          p.y = lerp(p.sy, p.ty, e);
          alpha = clamp(raw * 2.5, 0, 1);
        } else if (el < T_IN + T_HOLD) {
          const wob = (el - T_IN) / T_HOLD;
          p.x = p.ox + Math.sin(el * 16 + i * 0.9) * 0.5;
          p.y = p.oy + Math.cos(el * 13 + i * 0.6) * 0.5;
          alpha = 1 - wob * 0.05;
        } else {
          if (!p.burst) {
            p.burst = true;
            const a = Math.atan2(p.oy - H / 2, p.ox - W / 2) + (Math.random() - 0.5) * 1.1;
            const dist = 100 + Math.random() * Math.max(W, H) * 0.5;
            p.bx = p.ox + Math.cos(a) * dist;
            p.by = p.oy + Math.sin(a) * dist - 60;
            p.x = p.ox; p.y = p.oy;
          }
          const bu = clamp((el - T_IN - T_HOLD) / T_OUT, 0, 1);
          const e = easeOut(bu);
          p.x = lerp(p.ox, p.bx, e);
          p.y = lerp(p.oy, p.by, e);
          alpha = 1 - e;
        }

        if (alpha <= 0.02) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.size > 1 ? '#ffffff' : '#d0d0d0';
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      ctx.globalAlpha = 1;

      if (el < TOTAL) requestAnimationFrame(frame);
      else finish();
    };

    requestAnimationFrame(frame);
  };

  const begin = () => {
    if (finished) return;
    resize();
    run(sampleName());
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => setTimeout(begin, 100));
  } else {
    setTimeout(begin, 250);
  }

  setTimeout(finish, 7000);
}

/* ============================================================
   2. CURSOR — default system cursor (no custom cursor)
   ============================================================ */
function initCursor() {
  // intentionally disabled: normal browser cursor everywhere
}

/* ============================================================
   3. NAV + SCROLL PROGRESS + MENU
   ============================================================ */
function initNav() {
  const nav  = $('#nav');
  const prog = $('#scrollProgress');
  const btn  = $('#menuBtn');
  const ov   = $('#menuOverlay');
  const timeEl = $('#menuTime');

  $$('.menu-row').forEach((el, i) => el.style.setProperty('--i', i));

  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 40);
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const openMenu = () => {
    ov.classList.add('open'); btn.classList.add('open');
    document.body.classList.add('no-scroll');
    $('.menu-btn-text', btn).textContent = 'CLOSE';
    if (window.spawnMenuButterflies) window.spawnMenuButterflies();
  };
  const closeMenu = () => {
    ov.classList.remove('open'); btn.classList.remove('open');
    document.body.classList.remove('no-scroll');
    $('.menu-btn-text', btn).textContent = 'MENU';
    $$('.menu-row-text').forEach(t => {
      t.classList.remove('is-active');
      $$('.tl', t).forEach(l => l.classList.remove('on', 'on-prev', 'tl-wave'));
    });
  };
  btn.addEventListener('click', () =>
    ov.classList.contains('open') ? closeMenu() : openMenu());
  $$('.menu-row').forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  const tickTime = () => {
    if (!timeEl) return;
    timeEl.textContent = new Date().toLocaleTimeString('en-GB',
      { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST';
  };
  tickTime(); setInterval(tickTime, 20000);

  // smooth anchors — works from nav, menu rows, footer, anywhere
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      if (ov.classList.contains('open')) closeMenu();
      window.scrollTo({ top: t.getBoundingClientRect().top + scrollY, behavior: reduced ? 'auto' : 'smooth' });
    });
  });
}

/* ============================================================
   4. SCROLL REVEALS + LINE SPLIT
   ============================================================ */
function splitLines() {
  $$('.split-lines').forEach(el => {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    const span = document.createElement('span');
    span.className = 'sl-line';
    const inner = document.createElement('span');
    inner.className = 'sl-inner';
    inner.textContent = words.join(' ');
    span.appendChild(inner);
    el.appendChild(span);
  });
}

function initReveals() {
  splitLines();
  const targets = $$(
    '.section-head, .reveal-up, .reveal-fade, .split-lines, ' +
    '.timeline-item, .contact-title, .gh-card, .about-card, ' +
    '.about-photo, .reveal-portrait, .project'
  );
  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach(t => t.classList.add('in-view'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); }
    });
  }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
  targets.forEach(t => io.observe(t));
}

/* ============================================================
   5. COUNTERS
   ============================================================ */
function initCounters() {
  const nums = $$('[data-count]');
  if (!nums.length) return;
  const io = new IntersectionObserver(es => {
    es.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, end = +el.dataset.count;
      let s = null;
      const step = ts => {
        if (!s) s = ts;
        const p = clamp((ts - s) / 1100, 0, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    });
  }, { threshold: .5 });
  nums.forEach(n => io.observe(n));
}

/* ============================================================
   6. HERO — mouse parallax + scroll fade
   ============================================================ */
function initHero() {
  const hero = $('#hero');
  const title = $('.hero-title');
  const lines = $$('.hero-title .line');
  const portrait = $('#heroPortrait');
  const portraitImg = $('#portraitImg');

  let tx = 0, ty = 0, cx = 0, cy = 0;
  if (!isTouch && !reduced) {
    addEventListener('mousemove', e => {
      tx = (e.clientX / innerWidth - .5);
      ty = (e.clientY / innerHeight - .5);
    }, { passive: true });
  }

  const render = () => {
    cx = lerp(cx, tx, .06);
    cy = lerp(cy, ty, .06);
    lines.forEach(l => {
      const f = parseFloat(l.dataset.parallax || 0.02) * 100;
      l.style.translate = `${cx * f}px ${cy * f * .5}px`;
    });

    // portrait counter-parallax + subtle scale
    if (portrait && !reduced) {
      portrait.style.translate = `${cx * -22}px ${cy * -16}px`;
    }
    if (portraitImg && !reduced) {
      portraitImg.style.translate = `${cx * -10}px ${cy * -8}px`;
    }

    const rect = hero.getBoundingClientRect();
    const p = clamp(-rect.top / Math.max(rect.height, 1), 0, 1);
    if (title && !reduced) {
      title.style.opacity = String(1 - p * 1.25);
      title.style.transform = `scale(${1 - p * .12}) translateY(${p * -40}px)`;
    }
    if (portrait && !reduced) {
      portrait.style.opacity = String(clamp(1 - p * 1.4, 0, 1));
      portrait.style.scale = String(1 - p * .06);
    }
    requestAnimationFrame(render);
  };
  render();

  // portrait hover: extra lift handled by CSS; add gentle tilt
  if (portrait && !isTouch && !reduced) {
    portrait.addEventListener('mousemove', e => {
      const r = portrait.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      const shot = portrait.querySelector('.portrait-mask');
      if (shot) shot.style.transform = `perspective(900px) rotateY(${px * 7}deg) rotateX(${py * -6}deg)`;
    });
    portrait.addEventListener('mouseleave', () => {
      const shot = portrait.querySelector('.portrait-mask');
      if (shot) shot.style.transform = 'perspective(900px) rotateY(0) rotateX(0)';
    });
  }
}

/* ============================================================
   7. MAGNETIC BUTTONS
   ============================================================ */
function initMagnetic() {
  if (isTouch || reduced) return;
  $$('.magnetic').forEach(el => {
    let rx = 0, ry = 0, tx = 0, ty = 0, active = false, raf = null;

    const loop = () => {
      rx = lerp(rx, tx, .16); ry = lerp(ry, ty, .16);
      el.style.transform = `translate(${rx}px, ${ry}px)`;
      if (Math.abs(rx - tx) > .1 || Math.abs(ry - ty) > .1 || active) raf = requestAnimationFrame(loop);
      else { el.style.transform = 'translate(0,0)'; raf = null; }
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(loop); };

    el.addEventListener('mouseenter', () => { active = true; start(); });
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      tx = (e.clientX - r.left - r.width / 2) * .28;
      ty = (e.clientY - r.top - r.height / 2) * .38;
      start();
    });
    el.addEventListener('mouseleave', () => { active = false; tx = 0; ty = 0; start(); });
  });
}

/* ============================================================
   8. TILT CARDS
   ============================================================ */
function initTilt() {
  if (isTouch || reduced) return;
  $$('[data-tilt]').forEach(el => {
    const inner = $('.project-visual-inner', el) || el;
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 9;
      const ry = (px - 0.5) * 11;
      inner.style.transform =
        (inner.classList.contains('project-visual-inner') ? 'scale(1.045) ' : '') +
        `rotateX(${rx}deg) rotateY(${ry}deg)`;
      el.style.setProperty('--mx', (px * 100) + '%');
      el.style.setProperty('--my', (py * 100) + '%');
    });
    el.addEventListener('mouseleave', () => {
      inner.style.transform = inner.classList.contains('project-visual-inner')
        ? 'scale(1) rotateX(0) rotateY(0)'
        : 'rotateX(0) rotateY(0)';
    });
  });
}

/* ============================================================
   9. ORBIT GALLERY SCROLL
   ============================================================ */
function initWork() {
  const section = $('#work');
  const track   = $('#workTrack');
  const bar     = $('#workProgress');
  if (!section || !track) return;

  const projects = $$('.project', track);
  if (!projects.length) return;

  let currentPosition = 0, targetPosition = 0;
  let currentDrop = 0, targetDrop = 0;
  let maxDrop = 0;
  const mobileLayout = () => innerWidth <= 900;

  const measure = () => {
    if (mobileLayout()) {
      section.style.removeProperty('height');
      track.style.transform = '';
      projects.forEach(project => {
        project.style.transform = '';
        project.style.opacity = '';
        project.style.zIndex = '';
        project.style.pointerEvents = '';
        project.removeAttribute('inert');
      });
      maxDrop = 0;
      return;
    }

    const count = projects.length;
    section.style.height = `${(count + 1) * 100}vh`;
    const trackTop = track.getBoundingClientRect().top - currentDrop;
    const tallestProject = Math.max(...projects.map(project => project.offsetHeight));
    maxDrop = Math.max(
      0,
      innerHeight - trackTop - track.clientHeight / 2 - tallestProject / 2 - 24
    );
  };

  const onScroll = () => {
    if (mobileLayout()) { if (bar) bar.style.width = '100%'; return; }
    const rect = section.getBoundingClientRect();
    const total = section.offsetHeight - innerHeight;
    const p = clamp(-rect.top / Math.max(total, 1), 0, 1);
    const count = projects.length;
    const orbitEnd = count > 1 ? (count - 1) / count : 0;
    targetPosition = orbitEnd > 0
      ? clamp(p / orbitEnd, 0, 1) * (count - 1)
      : 0;
    const exitProgress = clamp((p - orbitEnd) / Math.max(1 - orbitEnd, .001), 0, 1);
    targetDrop = exitProgress * maxDrop;
    if (bar) bar.style.width = (p * 100) + '%';
  };

  const loop = () => {
    if (!mobileLayout()) {
      currentPosition = reduced ? targetPosition : lerp(currentPosition, targetPosition, .11);
      currentDrop = reduced ? targetDrop : lerp(currentDrop, targetDrop, .11);
      track.style.transform = `translate3d(0,${currentDrop.toFixed(2)}px,0)`;

      projects.forEach((project, index) => {
        const distance = Math.abs(index - currentPosition);
        const verticalOffset = (index - currentPosition) * 96;
        const scale = 1 - Math.min(distance, 1) * .055;
        project.style.transform =
          `translate3d(-50%,-50%,0) translateY(${verticalOffset.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        project.style.opacity = String(distance < 1 ? Math.pow(1 - distance, 1.65) : 0);
        project.style.zIndex = String(projects.length - Math.round(distance));
        project.style.pointerEvents = distance < .9 ? 'auto' : 'none';
        project.toggleAttribute('inert', distance >= .9);
      });
    }
    requestAnimationFrame(loop);
  };

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); });
  measure(); onScroll(); loop();
}

/* ============================================================
   9b. PROJECT DETAIL VIEWS
   ============================================================ */
function initProjectDetails() {
  const modal = $('#projectDetail');
  const content = $('#projectDetailContent');
  const closeButton = $('#projectDetailClose');
  const projects = window.PORTFOLIO_PROJECT_DETAILS;
  if (!modal || !content || !closeButton) return;
  if (!projects) {
    console.error('Project details data is missing.');
    return;
  }

  let returnFocus = null;
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  const addBadges = (container, values, planned) => {
    values.forEach(value => container.appendChild(make('span', planned ? 'is-planned' : '', value)));
  };

  const setProjectImage = (image, project) => {
    image.src = project.image;
    image.alt = project.imageAlt;
    image.addEventListener('error', () => {
      console.error(`Project image failed to load: ${project.image}`);
    }, { once: true });
    const caption = image.parentElement
      ? image.parentElement.querySelector('.project-asset-caption')
      : null;
    if (caption) caption.textContent = project.imageLabel;
  };

  $$('[data-project-id]').forEach(card => {
    const project = projects[card.dataset.projectId];
    const image = $('[data-project-image]', card);
    if (!project || !image) {
      console.error(`Project image configuration is missing for "${card.dataset.projectId}".`);
      return;
    }
    setProjectImage(image, project);
  });

  const render = project => {
    content.replaceChildren();

    const shell = make('div', 'project-detail-shell');
    const bar = make('div', 'project-detail-bar');
    bar.append(
      make('span', '', `SELECTED WORK / ${project.number}`),
      make('span', '', 'PROJECT PROFILE')
    );

    const grid = make('div', 'project-detail-grid');
    const preview = make('div', `project-detail-preview project-detail-asset ${project.name.toLowerCase()}-detail-preview`);
    const previewImage = make('img', 'project-asset-image');
    setProjectImage(previewImage, project);
    preview.append(previewImage, make('span', 'project-asset-caption', project.imageLabel));

    const copy = make('section', 'project-detail-copy');
    copy.setAttribute('aria-labelledby', 'projectDetailTitle');
    const title = make('h2', '', project.name);
    title.id = 'projectDetailTitle';
    copy.append(
      make('span', 'project-detail-status', project.status),
      title,
      make('p', 'project-detail-category', project.category),
      make('p', 'project-detail-description', project.description),
      make('h3', 'project-detail-section-title', 'FEATURES')
    );

    const featureList = make('ul', 'project-detail-features');
    project.features.forEach(feature => featureList.appendChild(make('li', '', feature)));
    copy.append(featureList, make('h3', 'project-detail-section-title', 'TECH STACK'));

    const stack = make('div', 'project-detail-stack');
    addBadges(stack, project.technologies, false);
    addBadges(stack, project.plannedTechnologies, true);
    copy.appendChild(stack);

    const links = make('div', 'project-detail-links');
    const github = make('a', 'project-detail-link', 'GITHUB ↗');
    github.href = project.github;
    github.target = '_blank';
    github.rel = 'noopener noreferrer';
    links.appendChild(github);

    if (project.demo) {
      const demo = make('a', 'project-detail-link project-detail-demo', 'LIVE DEMO ↗');
      demo.href = project.demo;
      demo.target = '_blank';
      demo.rel = 'noopener noreferrer';
      links.appendChild(demo);
    } else {
      const demo = make('button', 'project-detail-link project-detail-demo is-disabled', 'LIVE DEMO · LINK NOT SET');
      demo.type = 'button';
      demo.disabled = true;
      links.appendChild(demo);
    }

    copy.appendChild(links);
    grid.append(preview, copy);
    shell.append(bar, grid);
    content.appendChild(shell);
  };

  const close = () => {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    if (returnFocus && returnFocus.isConnected) returnFocus.focus();
  };

  $$('.project-detail-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const project = projects[trigger.dataset.projectDetails];
      if (!project) {
        console.error(`Project details not found for "${trigger.dataset.projectDetails}".`);
        return;
      }
      returnFocus = trigger;
      render(project);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      closeButton.focus();
    });
  });

  closeButton.addEventListener('click', close);
  modal.addEventListener('click', event => {
    if (event.target === modal) close();
  });
  addEventListener('keydown', event => {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = $$('button:not(:disabled),a[href]', modal);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

/* ============================================================
   10. TIMELINE DRAW
   ============================================================ */
function initTimeline() {
  const tl = $('#timeline'), fill = $('#timelineFill');
  if (!tl || !fill) return;

  $$('.timeline-content li').forEach((li, i) => li.style.setProperty('--n', i % 6));

  const draw = () => {
    const r = tl.getBoundingClientRect();
    const start = innerHeight * 0.8;
    const p = clamp((start - r.top) / Math.max(r.height * 0.85, 1), 0, 1);
    fill.style.height = (p * 100) + '%';
  };
  addEventListener('scroll', draw, { passive: true });
  addEventListener('resize', draw);
  draw();
}

/* ============================================================
   11. TAGS — float + mouse repel
   ============================================================ */
function initTags() {
  const field = $('#tagsField');
  if (!field) return;
  const tags = $$('.tag', field);
  const desc = $('#tagDesc');
  const state = tags.map(() => ({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, ph: Math.random() * 6.28 }));

  tags.forEach((t, i) => {
    t.addEventListener('mouseenter', () => {
      desc.textContent = t.dataset.desc || '';
      desc.classList.add('show');
    });
    t.addEventListener('mouseleave', () => desc.classList.remove('show'));
  });

  if (isTouch || reduced) return;

  let mx = -9999, my = -9999;
  addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });

  const loop = (ts) => {
    const t = ts * 0.001;
    tags.forEach((el, i) => {
      const s = state[i];
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2 + s.x;
      const cy = r.top + r.height / 2 + s.y;

      // floating idle
      s.tx = Math.sin(t * 0.7 + s.ph) * 6;
      s.ty = Math.cos(t * 0.55 + s.ph) * 7;

      // mouse repel
      const dx = cx - mx, dy = cy - my;
      const dist = Math.hypot(dx, dy);
      const R = 170;
      if (dist < R && dist > 0.01) {
        const f = (1 - dist / R) * 46;
        s.tx += (dx / dist) * f;
        s.ty += (dy / dist) * f;
      }

      s.x = lerp(s.x, s.tx, 0.09);
      s.y = lerp(s.y, s.ty, 0.09);
      el.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0)`;
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ============================================================
   11b. MENU ROWS — letter hover on labels
   ============================================================ */
function initMenuTags() {
  const texts = $$('.menu-row-text');
  if (!texts.length) return;

  texts.forEach(textEl => {
    const label = textEl.textContent.trim();
    textEl.setAttribute('aria-label', label);
    textEl.textContent = '';
    const letters = [];
    for (const ch of label) {
      const s = document.createElement('span');
      s.className = ch === ' ' ? 'tl tl-space' : 'tl';
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.setAttribute('aria-hidden', 'true');
      textEl.appendChild(s);
      if (ch !== ' ') letters.push(s);
    }

    if (isTouch || reduced) return;

    let lastIdx = -1;
    const row = textEl.closest('.menu-row') || textEl;
    row.addEventListener('mouseenter', () => textEl.classList.add('is-active'));
    row.addEventListener('mouseleave', () => {
      textEl.classList.remove('is-active');
      letters.forEach(l => l.classList.remove('on', 'on-prev', 'tl-wave'));
      lastIdx = -1;
    });
    row.addEventListener('mousemove', (e) => {
      let nearest = -1;
      let best = Infinity;
      letters.forEach((l, i) => {
        const r = l.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(e.clientX - cx, e.clientY - cy);
        if (d < best) { best = d; nearest = i; }
      });
      if (nearest === lastIdx) return;
      lastIdx = nearest;
      letters.forEach((l, i) => {
        l.classList.remove('on', 'on-prev', 'tl-wave');
        if (i === nearest) l.classList.add('on');
        else if (Math.abs(i - nearest) === 1) l.classList.add('on-prev');
        else if (Math.abs(i - nearest) <= 3) {
          void l.offsetWidth;
          l.style.animationDelay = (Math.abs(i - nearest) * 0.05) + 's';
          l.classList.add('tl-wave');
        }
      });
    });
  });
}

/* ============================================================
   12. GITHUB PROFILE (live API + graceful fallback)
   ============================================================ */
async function initGithub() {
  const card = $('#ghCard');
  if (!card) return;

  // glow position on card
  if (!isTouch && !reduced) {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  }

  const fill = (user, repos) => {
    const set = (id, v) => { const el = $('#' + id); if (el) el.textContent = v; };
    set('ghRepos', user.public_repos ?? '—');
    set('ghFollowers', user.followers ?? '—');
    set('ghFollowing', user.following ?? '—');

    if (repos && repos.length) {
      const list = $('#ghReposList');
      if (list) {
        list.innerHTML = repos.slice(0, 3).map(r =>
          `<li><span class="gh-repo-name">${escapeHtml(r.name)}</span>` +
          `<span class="gh-repo-meta">${escapeHtml((r.language || 'Code'))}</span></li>`
        ).join('');
      }
    }
  };

  try {
    const [uRes, rRes] = await Promise.all([
      fetch('https://api.github.com/users/Pranshulsuthar'),
      fetch('https://api.github.com/users/Pranshulsuthar/repos?sort=updated&per_page=6')
    ]);
    if (!uRes.ok) throw new Error('user fetch failed');
    const user = await uRes.json();
    const repos = rRes.ok ? await rRes.json() : [];
    fill(user, repos);
  } catch (_) {
    // static fallback already in HTML — leave as-is
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ============================================================
   12b. FLOATING PROJECT PREVIEW — removed
   ============================================================ */
function initFloatPreview() {
  // disabled: no cursor-following previews
}

/* ============================================================
   12c. PROJECT IMAGE SCROLL TRANSITIONS
   ============================================================ */
function initProjectMotion() {
  const projects = $$('.project');
  if (!projects.length) return;
  if (!('IntersectionObserver' in window)) {
    projects.forEach(p => p.classList.add('is-active'));
    return;
  }
  const io = new IntersectionObserver(es => {
    es.forEach(en => {
      en.target.classList.toggle('is-active', en.isIntersecting && en.intersectionRatio > .35);
    });
  }, { threshold: [0, .35, .7] });
  projects.forEach(p => io.observe(p));
}

/* ============================================================
   12d. MAGNETIC SOCIAL ROWS
   ============================================================ */
function initSocialMagnetic() {
  if (isTouch || reduced) return;
  $$('.magnetic-row').forEach(el => {
    const label = el.querySelector('.social-label-inner');
    let rx = 0, tx = 0, raf = null, active = false;

    const loop = () => {
      rx = lerp(rx, tx, .14);
      el.style.transform = `translate3d(${rx.toFixed(2)}px,0,0)`;
      if (Math.abs(rx - tx) > .15 || active) raf = requestAnimationFrame(loop);
      else { el.style.transform = 'translate3d(0,0,0)'; raf = null; }
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(loop); };

    el.addEventListener('mouseenter', () => { active = true; start(); });
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      tx = (e.clientX - r.left - r.width / 2) * .04;
      start();
      if (label) {
        const lx = (e.clientX - r.left) * .06;
        label.style.transform = `translateX(${lx.toFixed(1)}px)`;
      }
    });
    el.addEventListener('mouseleave', () => {
      active = false; tx = 0; start();
      if (label) label.style.transform = 'translateX(0)';
    });
  });
}

/* ============================================================
   13. SKILL HOVER — push neighbours
   ============================================================ */
function initSkillPush() {
  if (isTouch || reduced) return;
  $$('.skill-list').forEach(list => {
    const items = $$('.skill', list);
    items.forEach(item => {
      item.addEventListener('mouseenter', () => {
        items.forEach(o => {
          if (o === item) return;
          const dir = items.indexOf(o) > items.indexOf(item) ? -1 : 1;
          o.style.transform = `translateX(${dir * 6}px)`;
          o.style.opacity = '.55';
        });
      });
      item.addEventListener('mouseleave', () => {
        items.forEach(o => { o.style.transform = ''; o.style.opacity = ''; });
      });
    });
  });
}

/* ============================================================
   14. SECTION TRANSITION FLASH
   ============================================================ */
function initSectionFlash() {
  if (reduced) return;
  const flash = document.createElement('div');
  Object.assign(flash.style, {
    position: 'fixed', inset: '0', background: '#fff',
    opacity: '0', pointerEvents: 'none', zIndex: '9500',
    transition: 'opacity .18s ease'
  });
  document.body.appendChild(flash);

  // subtle flash when jumping via menu / anchors
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', () => {
      if (a.getAttribute('href') === '#') return;
      flash.style.opacity = '.05';
      setTimeout(() => flash.style.opacity = '0', 160);
    });
  });
}

/* ============================================================
   14b. CONTACT FORM — WhatsApp direct message (no secrets)
   ============================================================ */
function initContactForm() {
  const form = $('#contactForm');
  if (!form) return;

  const btn    = $('#formSubmitBtn');
  const status = $('#formStatus');
  const WHATSAPP = '919256921690';

  const fields = [
    { id: 'cfName',    msg: 'Please enter your name.' },
    { id: 'cfEmail',   msg: 'Please enter a valid email.' },
    { id: 'cfSubject', msg: 'Please add a subject.' },
    { id: 'cfMessage', msg: 'Please write a message.' }
  ];

  const showErr = (id, msg) => {
    const input = $('#' + id);
    const err = form.querySelector(`.form-error[data-for="${id}"]`);
    if (input) input.classList.add('err');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  };
  const clearErr = (id) => {
    const input = $('#' + id);
    const err = form.querySelector(`.form-error[data-for="${id}"]`);
    if (input) input.classList.remove('err');
    if (err) { err.textContent = ''; err.classList.remove('show'); }
  };

  fields.forEach(f => {
    const el = $('#' + f.id);
    if (el) el.addEventListener('input', () => clearErr(f.id));
  });

  const validate = () => {
    let ok = true;
    fields.forEach(f => clearErr(f.id));
    const name = $('#cfName').value.trim();
    const email = $('#cfEmail').value.trim();
    const subject = $('#cfSubject').value.trim();
    const message = $('#cfMessage').value.trim();

    if (name.length < 2) { showErr('cfName', fields[0].msg); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showErr('cfEmail', fields[1].msg); ok = false; }
    if (subject.length < 2) { showErr('cfSubject', fields[2].msg); ok = false; }
    if (message.length < 8) { showErr('cfMessage', fields[3].msg); ok = false; }
    return ok;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) {
      status.textContent = 'Please fix the highlighted fields.';
      status.className = 'form-status fail';
      return;
    }

    const name = $('#cfName').value.trim();
    const email = $('#cfEmail').value.trim();
    const subject = $('#cfSubject').value.trim();
    const message = $('#cfMessage').value.trim();

    const text = [
      'HEY PRANSHUL,',
      '',
      'I am ' + name + '. I came across your portfolio and would like to connect with you.',
      '',
      'Subject: ' + subject,
      'Email: ' + email,
      '',
      'Message:',
      message,
      '',
      'Looking forward to hearing from you.',
      '— ' + name
    ].join('\n');

    const url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
    window.open(url, '_blank', 'noopener,noreferrer');

    status.textContent = 'Opening WhatsApp — send the chat to reach me.';
    status.className = 'form-status ok';
    form.reset();
  });
}

/* ============================================================
   14c. SCROLL BUTTERFLIES — fly toward section on enter
   ============================================================ */
function initButterflies() {
  if (reduced) return;
  const layer = $('#butterflyLayer');
  if (!layer || !('IntersectionObserver' in window)) return;

  const SVG = `
    <svg viewBox="0 0 64 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="wing wing-l">
        <path d="M32 24 C18 6 4 8 6 22 C7 34 20 36 32 24 Z"
              fill="rgba(245,245,245,.78)" stroke="rgba(5,5,5,.35)" stroke-width="1"/>
        <path d="M32 26 C22 36 10 44 8 34 C7 28 18 24 32 26 Z"
              fill="rgba(180,180,180,.55)" stroke="rgba(5,5,5,.25)" stroke-width=".8"/>
      </g>
      <g class="wing wing-r">
        <path d="M32 24 C46 6 60 8 58 22 C57 34 44 36 32 24 Z"
              fill="rgba(245,245,245,.78)" stroke="rgba(5,5,5,.35)" stroke-width="1"/>
        <path d="M32 26 C42 36 54 44 56 34 C57 28 46 24 32 26 Z"
              fill="rgba(180,180,180,.55)" stroke="rgba(5,5,5,.25)" stroke-width=".8"/>
      </g>
      <ellipse cx="32" cy="26" rx="2.2" ry="8" fill="#1a1a1a"/>
      <path d="M32 19 C30 14 27 11 25 10 M32 19 C34 14 37 11 39 10"
            stroke="#1a1a1a" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    </svg>`;

  let spawned = 0;
  const MAX_ACTIVE = 3;
  const active = new Set();

  const spawn = (section) => {
    if (active.size >= MAX_ACTIVE || spawned > 18) return;
    spawned++;

    const rect = section.getBoundingClientRect();
    const targetX = rect.left + rect.width * (0.25 + Math.random() * 0.5);
    const targetY = rect.top + Math.min(rect.height * 0.35, 220);
    if (targetY < -80 || targetY > innerHeight + 80) return;

    const fromLeft = Math.random() > 0.5;
    const side = fromLeft ? -60 : innerWidth + 60;
    const startY = targetY + (Math.random() * 160 - 80);

    const el = document.createElement('div');
    el.className = 'butterfly';
    el.innerHTML = SVG;

    const dur = 2.4 + Math.random() * 1.6;
    const r0 = fromLeft ? (-20 + Math.random() * 30) : (20 + Math.random() * 30);
    const r1 = fromLeft ? (15 + Math.random() * 25) : (-15 - Math.random() * 25);

    el.style.setProperty('--x0', side + 'px');
    el.style.setProperty('--y0', startY + 'px');
    el.style.setProperty('--x1', targetX + 'px');
    el.style.setProperty('--y1', targetY + 'px');
    el.style.setProperty('--r0', r0 + 'deg');
    el.style.setProperty('--r1', r1 + 'deg');
    el.style.setProperty('--dur', dur + 's');
    el.style.left = '0';
    el.style.top = '0';

    layer.appendChild(el);
    active.add(el);
    requestAnimationFrame(() => el.classList.add('fly'));

    el.addEventListener('animationend', () => {
      active.delete(el);
      el.remove();
    }, { once: true });

    // safety cleanup
    setTimeout(() => {
      if (active.has(el)) { active.delete(el); el.remove(); }
    }, dur * 1000 + 800);
  };

  // menu overlay butterflies
  window.spawnMenuButterflies = () => {
    const ov = $('#menuOverlay');
    if (!ov) return;
    for (let i = 0; i < 1; i++) setTimeout(() => spawn(ov), i * 380);
  };

  const sections = $$('.section').filter(s => s.id && s.id !== 'hero');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting && en.intersectionRatio >= 0.25) {
        if (Math.random() > 0.45) setTimeout(() => spawn(en.target), 200);
        io.unobserve(en.target);
      }
    });
  }, { threshold: [0.25, 0.4], rootMargin: '0px 0px -12% 0px' });

  sections.forEach(s => io.observe(s));
}

/* ============================================================
   15. FOOTER — letter-by-letter name interaction
   ============================================================ */
function initFooter() {
  const name = $('#footerName');
  if (!name) return;

  const text = name.dataset.text || name.textContent.trim();
  name.textContent = '';
  name.setAttribute('aria-label', text);

  const letters = [];
  for (const ch of text) {
    const s = document.createElement('span');
    s.className = ch === ' ' ? 'fl fl-space' : 'fl';
    s.textContent = ch === ' ' ? '\u00A0' : ch;
    s.setAttribute('aria-hidden', 'true');
    name.appendChild(s);
    if (ch !== ' ') letters.push(s);
  }

  if (isTouch || reduced) return;

  let lastIdx = -1;
  name.addEventListener('mouseenter', () => name.classList.add('is-active'));
  name.addEventListener('mouseleave', () => {
    name.classList.remove('is-active');
    letters.forEach(l => l.classList.remove('on', 'on-prev', 'fl-wave'));
    lastIdx = -1;
  });

  name.addEventListener('mousemove', (e) => {
    let nearest = -1;
    let best = Infinity;
    letters.forEach((l, i) => {
      const r = l.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const d = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (d < best) { best = d; nearest = i; }
    });
    if (nearest === lastIdx) return;
    lastIdx = nearest;

    letters.forEach((l, i) => {
      l.classList.remove('on', 'on-prev', 'fl-wave');
      if (i === nearest) l.classList.add('on');
      else if (i === nearest - 1) l.classList.add('on-prev');
      else if (i === nearest + 1) l.classList.add('on-prev');
      else if (Math.abs(i - nearest) <= 3) {
        l.classList.add('fl-wave');
        l.style.animationDelay = (Math.abs(i - nearest) * 0.05) + 's';
      }
    });
  });

  name.addEventListener('click', () => {
    letters.forEach((l, i) => {
      l.classList.remove('fl-wave');
      void l.offsetWidth;
      l.style.animationDelay = (i * 0.04) + 's';
      l.classList.add('fl-wave');
    });
  });
}

/* ============================================================
   15. KINETIC NAME RIBBON — seamless auto marquee
   ============================================================ */
function initKinetic() {
  const row = $('#kineticRow');
  if (!row || reduced) return;

  const addUnits = (n) => {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'kinetic-item' + (i % 2 === 1 ? ' outline' : '');
      s.textContent = 'PRANSHUL SUTHAR';
      frag.appendChild(s);
      const star = document.createElement('span');
      star.className = 'kinetic-star';
      star.textContent = '✦';
      frag.appendChild(star);
    }
    row.appendChild(frag);
  };

  row.innerHTML = '';
  addUnits(8);

  let x = 0;
  let unitW = 0;

  const measure = () => {
    const items = row.querySelectorAll('.kinetic-item');
    if (items.length < 2) return;
    unitW = items[1].offsetLeft - items[0].offsetLeft;
    if (unitW > 0 && row.scrollWidth < innerWidth + unitW * 2) addUnits(4);
    if (unitW > 0) {
      while (x <= -unitW) x += unitW;
      while (x > 0) x -= unitW;
    }
  };
  measure();
  addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  const tick = () => {
    x -= 1.6;
    if (unitW > 0) {
      while (x <= -unitW) x += unitW;
      while (x > 0) x -= unitW;
    }
    row.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ============================================================
   15b. SECRET CONSOLE — type PRANSHUL to unlock (mobile: tap logo ×3)
   ============================================================ */
function initSecret() {
  const SECRET = 'pranshul';
  const hud = $('#keyHud');
  const dots = $('#keyHudDots');
  const overlay = $('#consoleOverlay');
  const closeBtn = $('#consoleClose');
  if (!overlay) return;

  if (dots) {
    dots.innerHTML = '';
    for (let i = 0; i < SECRET.length; i++) {
      const d = document.createElement('i');
      d.className = 'key-hud-dot';
      dots.appendChild(d);
    }
  }
  const dotEls = $$('.key-hud-dot', dots || document.createElement('div'));

  let buf = '';
  let hudTimer = 0;
  let open = false;

  const paintDots = () => dotEls.forEach((d, i) => d.classList.toggle('on', i < buf.length));
  const showHud = () => {
    if (!hud) return;
    hud.classList.add('on');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => hud.classList.remove('on'), 1600);
  };

  const unlock = () => {
    if (open) return;
    open = true;
    buf = '';
    paintDots();
    if (hud) hud.classList.remove('on');

    if (!reduced) {
      const fl = document.createElement('div');
      fl.className = 'glitch-flash';
      document.body.appendChild(fl);
      setTimeout(() => fl.remove(), 600);
    }

    overlay.classList.add('on');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  };

  const close = () => {
    if (!open) return;
    open = false;
    overlay.classList.remove('on');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  };

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) { close(); return; }
    if (open) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key && e.key.length === 1 && /[a-z]/i.test(e.key)) {
      buf += e.key.toLowerCase();
      if (buf.length > SECRET.length) buf = buf.slice(-SECRET.length);
      showHud();
      paintDots();
      if (buf.slice(-SECRET.length) === SECRET) unlock();
    }
  });

  const logo = $('.nav-logo');
  if (logo) {
    let taps = 0;
    let tapTimer = 0;
    logo.addEventListener('click', () => {
      taps++;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => { taps = 0; }, 900);
      if (taps >= 3) { taps = 0; unlock(); }
    });
  }

  if (closeBtn) closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
}

/* ============================================================
   16. ACHIEVEMENTS GALLERY
   ============================================================ */
function initAchievements() {
  const gallery = $('#achievementGallery');
  if (!gallery) return;

  const archive = $('#achievementArchive');
  const feature = $('#achievementFeature');
  const details = $('#achievementDetails');
  const image = $('#achievementImage');
  const imageButton = $('#achievementImageButton');
  const title = $('#achievementTitle');
  const org = $('#achievementOrg');
  const description = $('#achievementDescription');
  const skills = $('#achievementSkills');
  const credential = $('#achievementCredential');
  const categoryLabel = $('#achievementCategory');
  const indexLabel = $('#achievementIndex');
  const progress = $('#achievementProgress');
  const dots = $('#achievementDots');
  const prev = $('#achievementPrev');
  const next = $('#achievementNext');

  const achievementData = [
    {
      id: 'hackathons',
      name: 'Hackathons',
      slides: [
        {
          image: 'assets/Screenshot 2026-11-11 191413.png',
          title: "SPHINX'26",
          org: '24-Hour Hackathon · SPHINX ’26',
          description: 'A 24-hour hackathon experience focused on rapid ideation, teamwork, problem-solving and building a working solution under pressure.',
          skills: ['Teamwork', 'Rapid Prototyping', 'Problem Solving'],
          credential: 'Project experience · MNIT Jaipur'
        },
        {
          image: 'assets/Screenshot 2026-09-23 120039.png',
          title: 'Smart India Hackathon',
          org: 'Government of India · National Hackathon',
          description: 'National-level hackathon participation built around practical problem statements, team collaboration and constrained-time delivery.',
          skills: ['Innovation', 'Collaboration', 'Product Thinking'],
          credential: 'Hackathon experience'
        }
      ]
    },
    {
      id: 'nptel',
      name: 'NPTEL Certifications',
      slides: [
        {
          image: 'assets/profile.jpg',
          title: 'Programming in Java',
          org: 'NPTEL',
          description: 'A Java programming course covering core language concepts, object-oriented programming and practical problem solving.',
          skills: ['Java', 'Object-Oriented Programming', 'Problem Solving'],
          credential: 'NPTEL course certificate'
        },
        {
          image: 'assets/WhatsApp Image 2026-09-23 at 11.36.15 AM.jpeg',
          title: 'Data Structures and Algorithms using Java',
          org: 'NPTEL',
          description: 'Coursework focused on data structures, algorithms and their implementation using Java for efficient problem solving.',
          skills: ['Data Structures', 'Algorithms', 'Java'],
          credential: 'NPTEL course certificate'
        }
      ]
    },
    {
      id: 'leadership',
      name: 'Leadership & Community',
      slides: [
        {
          image: 'assets/WhatsApp Image 2026-09-23 at 11.33.23 AM.jpeg',
          title: 'Community Leadership',
          org: 'Campus & Peer Communities',
          description: 'Contributing through community programs, campus representation and peer learning initiatives.',
          skills: ['Community', 'Learning', 'Leadership'],
          credential: 'Leadership experience'
        },
        {
          image: 'assets/WhatsApp Image 2026-11-11 at 4.59.20 PM.jpeg',
          title: 'Campus Ambassador',
          org: 'CampusCrew · Student Community',
          description: 'Campus ambassador work involving communication, representation and student engagement.',
          skills: ['Ambassador', 'Communication', 'Campus Outreach'],
          credential: 'Community role'
        }
      ]
    },
    {
      id: 'internship',
      name: 'Summer Internship',
      slides: [
        {
          image: 'assets/Screenshot 2026-09-23 115637.png',
          title: 'Summer Internship 2026',
          org: 'SKIT, Jaipur',
          description: 'A web development internship completed from 26 June to 11 July 2026, with practical learning through HTML5, CSS and JavaScript.',
          skills: ['HTML5', 'CSS', 'JavaScript'],
          credential: 'Duration: 26 June – 11 July 2026'
        }
      ]
    },
    {
      id: 'infosys',
      name: 'Infosys Certifications',
      slides: [
        {
          image: 'assets/Screenshot 2026-09-23 120253.png',
          title: 'Infosys Springboard',
          org: 'Infosys Springboard',
          description: 'Online learning through industry-oriented courses, supported by structured modules and focused technical concepts.',
          skills: ['Online Learning', 'Technical Skills', 'Professional Growth'],
          credential: 'Certification learning'
        }
      ]
    },
    {
      id: 'visits',
      name: 'Visits & Experiences',
      slides: [
        {
          image: 'assets/WhatsApp Image 2026-09-23 at 11.36.15 AM.jpeg',
          title: 'CDTI Jaipur',
          org: 'Central Detective Training Institute · Jaipur',
          description: 'An educational visit providing exposure to cybercrime awareness, digital safety, modern policing and technology-assisted crime investigation. Learning areas included 1930, RajCop, Chakshu, Sanchar Saathi and foundational awareness of the DPDP Act.',
          skills: ['Cybercrime Awareness', 'Digital Safety', 'DPDP Act', '1930', 'RajCop'],
          credential: 'Institutional visit'
        },
        {
          image: 'assets/WhatsApp Image 2026-09-23 at 11.33.23 AM.jpeg',
          title: 'STPI Jaipur',
          org: 'Software Technology Parks of India · Ministry of Electronics and IT',
          description: 'An educational visit offering exposure to India’s IT/ITeS ecosystem, startup incubation, data communication infrastructure and software industry growth.',
          skills: ['IT Ecosystem', 'Incubation', 'Data Communication', 'Industry Collaboration'],
          credential: 'STPI Jaipur established in 1998'
        },
        {
          image: 'assets/Screenshot 2026-11-11 191413.png',
          title: 'R-CAT Jaipur',
          org: 'Rajasthan Centre of Advanced Technology · Jaipur',
          description: 'An educational visit providing exposure to advanced technology education, industry-oriented training, emerging technologies and employability-focused skill development.',
          skills: ['AI', 'Machine Learning', 'Emerging Technology', 'Industry Training'],
          credential: 'Department of IT & Communication, Government of Rajasthan'
        }
      ]
    }
  ];

  let activeCategory = 0;
  let activeSlide = 0;
  let timer = null;
  let paused = false;
  let transitionTimer = null;

  const lightbox = document.createElement('div');
  lightbox.className = 'achievement-lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Achievement image preview');
  lightbox.innerHTML = '<button class="achievement-lightbox-close" type="button" aria-label="Close preview">ESC ✕</button><img src="" alt="">';
  document.body.appendChild(lightbox);
  const lightboxImage = lightbox.querySelector('img');
  const lightboxClose = lightbox.querySelector('.achievement-lightbox-close');

  const openLightbox = () => {
    const slide = achievementData[activeCategory].slides[activeSlide];
    if (!slide.image) return;
    lightboxImage.src = slide.image;
    lightboxImage.alt = slide.title;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  };
  const closeLightbox = () => {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  };

  imageButton.addEventListener('click', openLightbox);
  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
    if (!lightbox.classList.contains('open') && gallery.contains(document.activeElement)) {
      if (e.key === 'ArrowLeft') showSlide(activeSlide - 1);
      if (e.key === 'ArrowRight') showSlide(activeSlide + 1);
    }
  });

  const stopAutoplay = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };
  const startAutoplay = () => {
    stopAutoplay();
    if (paused || reduced) return;
    timer = setInterval(() => showSlide(activeSlide + 1, false), 2000);
  };

  const renderCategories = () => {
    archive.innerHTML = '';
    achievementData.forEach((category, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'achievement-category' + (i === activeCategory ? ' active' : '');
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', i === activeCategory ? 'true' : 'false');
      button.innerHTML =
        `<img src="${category.slides[0].image}" alt="" loading="lazy">` +
        `<span class="achievement-category-copy">` +
          `<span class="achievement-category-name">${category.name}</span>` +
          `<span class="achievement-category-count">${String(category.slides.length).padStart(2, '0')} ${category.slides.length === 1 ? 'ITEM' : 'ITEMS'}</span>` +
        `</span>`;
      button.addEventListener('click', () => switchCategory(i));
      archive.appendChild(button);
    });
  };

  function renderDots() {
    dots.innerHTML = '';
    const slides = achievementData[activeCategory].slides;
    slides.forEach((slide, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'achievement-dot' + (i === activeSlide ? ' active' : '');
      dot.setAttribute('aria-label', `Show ${slide.title}`);
      dot.addEventListener('click', () => showSlide(i));
      dots.appendChild(dot);
    });
  }

  function renderSlide(animate = true) {
    const category = achievementData[activeCategory];
    const slide = category.slides[activeSlide];
    const count = category.slides.length;

    if (animate) {
      imageButton.classList.add('is-switching');
      details.classList.add('is-switching');
      if (transitionTimer) clearTimeout(transitionTimer);
    }

    const apply = () => {
      categoryLabel.textContent = category.name;
      indexLabel.textContent = String(activeSlide + 1).padStart(2, '0');
      progress.textContent = `${String(activeSlide + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;
      title.textContent = slide.title;
      org.textContent = slide.org;
      description.textContent = slide.description;
      credential.textContent = slide.credential || '';
      skills.innerHTML = slide.skills.map(skill => `<span>${skill}</span>`).join('');

      if (slide.image) {
        image.src = slide.image;
        image.alt = `${slide.title} — ${slide.org}`;
        image.style.display = 'block';
      } else {
        image.removeAttribute('src');
        image.alt = '';
        image.style.display = 'none';
      }

      renderDots();
      requestAnimationFrame(() => {
        imageButton.classList.remove('is-switching');
        details.classList.remove('is-switching');
      });
    };

    if (animate) transitionTimer = setTimeout(apply, 180);
    else apply();
  }

  function showSlide(index, restart = true) {
    const slides = achievementData[activeCategory].slides;
    activeSlide = (index + slides.length) % slides.length;
    renderSlide(!reduced);
    if (restart) startAutoplay();
  }

  function switchCategory(index) {
    if (index === activeCategory) return;
    activeCategory = index;
    activeSlide = 0;
    paused = false;
    renderCategories();
    feature.classList.add('switching');
    setTimeout(() => {
      renderSlide(true);
      feature.classList.remove('switching');
      startAutoplay();
    }, reduced ? 0 : 220);
  }

  prev.addEventListener('click', () => showSlide(activeSlide - 1));
  next.addEventListener('click', () => showSlide(activeSlide + 1));
  feature.addEventListener('mouseenter', () => { paused = true; stopAutoplay(); });
  feature.addEventListener('mouseleave', () => { paused = false; startAutoplay(); });

  renderCategories();
  renderSlide(false);
  startAutoplay();
}

/* ============================================================
   NEW ACHIEVEMENTS & EXPERIENCES GALLERY
   ============================================================ */
function initAchXp() {
  const grid = $('#achxpGrid');
  const detail = $('#achxpDetail');
  if (!grid || !detail) return;

  const fallbackCategories = [
    {
      title: 'Hackathons',
      count: '03 ITEMS',
      cover: 'assets/Screenshot 2026-11-11 191413.png',
      slides: [
        { title: "SPHINX'26", org: '24-Hour Hackathon', date: '2026', desc: 'A 24-hour hackathon experience focused on rapid ideation, teamwork and building a working solution under pressure.', skills: ['Teamwork', 'Rapid Prototyping', 'Problem Solving'], image: null },
        { title: 'Smart India Hackathon', org: 'Government of India', date: '2026', desc: 'National-level hackathon participation involving practical problem statements, team collaboration and constrained-time delivery.', skills: ['Innovation', 'Collaboration', 'Product Thinking'], image: null },
        { title: 'Hackathon Experience', org: 'Organizing institution', date: 'Pending verification', desc: 'Original certificate details will appear here once the uploaded certificate is verified.', skills: ['Achievement', 'Teamwork'], image: null }
      ]
    },
    {
      title: 'NPTEL Certifications',
      count: '02 ITEMS',
      cover: 'assets/profile.jpg',
      slides: [
        { title: 'Programming in Java', org: 'NPTEL', date: 'Certificate details pending', desc: 'A Java programming course covering core language concepts, object-oriented programming and practical problem solving.', skills: ['Java', 'Object-Oriented Programming', 'Problem Solving'], image: null },
        { title: 'Data Structures and Algorithms using Java', org: 'NPTEL', date: 'Certificate details pending', desc: 'A structured course covering data structures, algorithms and their implementation using Java.', skills: ['Data Structures', 'Algorithms', 'Java'], image: null }
      ]
    },
    {
      title: 'Leadership & Community',
      count: '04 ITEMS',
      cover: 'assets/WhatsApp Image 2026-09-23 at 11.33.23 AM.jpeg',
      slides: [
        { title: 'Microsoft Student Ambassadors', org: 'Microsoft Learn Student Ambassadors', date: 'Community participation', desc: 'Registered member on the Community Influencer path within the Microsoft student developer community.', skills: ['Community', 'Learning', 'Leadership'], image: null },
        { title: 'CampusCrew Student Ambassador', org: 'CampusCrew', date: 'Campus role', desc: 'Campus ambassador responsibilities involving communication, representation and student engagement.', skills: ['Ambassador', 'Communication', 'Outreach'], image: null },
        { title: 'Programming Excellence Community Mentor', org: 'Programming Excellence Community', date: '2026', desc: 'Mentoring peers through structured learning, DSA discussions and collaborative problem solving.', skills: ['Mentorship', 'DSA', 'Peer Learning'], image: null },
        { title: "TechNova'26 Coordinator", org: 'Technical Event', date: '2026', desc: 'Coordinator role contributing to campus technical event planning and team activity.', skills: ['Coordination', 'Teamwork', 'Leadership'], image: null }
      ]
    },
    {
      title: 'Summer Internship',
      count: '01 ITEM',
      cover: 'assets/Screenshot 2026-09-23 115637.png',
      slides: [
        { title: 'Summer Internship 2026', org: 'Swami Keshvanand Institute of Technology (SKIT), Jaipur', date: '26 June – 11 July 2026', desc: 'Practical web development learning through HTML5, CSS and JavaScript.', skills: ['HTML5', 'CSS', 'JavaScript'], image: null }
      ]
    },
    {
      title: 'Infosys Certifications',
      count: 'MULTIPLE ITEMS',
      cover: 'assets/Screenshot 2026-09-23 120253.png',
      slides: [
        { title: 'Infosys Springboard Certifications', org: 'Infosys Springboard', date: 'Original certificates pending upload', desc: 'Each original certificate and its verified course title will be displayed here as separate slides.', skills: ['Professional Learning', 'Technical Skills'], image: null }
      ]
    },
    {
      title: 'Visits & Experiences',
      count: '03 VISITS',
      cover: 'assets/WhatsApp Image 2026-11-11 at 4.59.20 PM.jpeg',
      slides: [
        { title: 'CDTI Jaipur', org: 'Central Detective Training Institute · BPR&D · Jaipur', date: 'Visit details pending', desc: 'Exposure to cybercrime awareness, digital safety, modern policing and technology-assisted crime investigation, including 1930, RajCop, Chakshu, Sanchar Saathi and DPDP Act awareness.', skills: ['Cybercrime Awareness', 'Digital Safety', 'DPDP Act'], image: null },
        { title: 'STPI Jaipur', org: 'Software Technology Parks of India · Ministry of Electronics and IT', date: 'Visit details pending', desc: 'Exposure to the IT/ITeS ecosystem, startup incubation, data communication infrastructure and software industry growth.', skills: ['IT Ecosystem', 'Incubation', 'Data Communication'], image: null },
        { title: 'R-CAT Jaipur', org: 'Rajasthan Centre of Advanced Technology · Jaipur', date: 'Visit details pending', desc: 'Exposure to advanced technology education, industry-oriented training, emerging technologies and employability-focused skill development.', skills: ['AI', 'Machine Learning', 'Industry Training'], image: null }
      ]
    }
  ];
  const categories = window.PORTFOLIO_ACHIEVEMENTS;
  if (!Array.isArray(categories) || !categories.length) return;

  let activeCategory = 0;
  let activeSlide = 0;
  let timer = null;
  let hovered = false;

  const close = $('#achxpClose');
  const categoryIndex = $('#achxpCategoryIndex');
  const categoryTitle = $('#achxpCategoryTitle');
  const categoryCount = $('#achxpCategoryCount');
  const slideCategory = $('#achxpSlideCategory');
  const slideIndex = $('#achxpSlideIndex');
  const slideTitle = $('#achxpSlideTitle');
  const slideOrg = $('#achxpSlideOrg');
  const slideDesc = $('#achxpSlideDesc');
  const slideSkills = $('#achxpSlideSkills');
  const slideDate = $('#achxpSlideDate');
  const image = $('#achxpImage');
  const pdf = $('#achxpPdf');
  const imageButton = $('#achxpImageButton');
  const placeholder = $('#achxpPlaceholder');
  const openFile = $('#achxpOpenFile');
  const verifyLink = $('#achxpVerify');
  const dots = $('#achxpDots');
  const prev = $('#achxpPrev');
  const next = $('#achxpNext');
  const detailCopy = detail.querySelector('.achxp-detail-copy');

  const getSlides = category => category.items.flatMap(item => {
    const media = Array.isArray(item.media) ? item.media.filter(file => file && file.src) : [];
    if (item.certificatePdf) {
      media.push({
        src: item.certificatePdf,
        type: /\.pdf(?:$|[?#])/i.test(item.certificatePdf) ? 'pdf' : 'image'
      });
    }
    return (media.length ? media : [null]).map(mediaFile => ({ ...item, mediaFile }));
  });

  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };
  const startTimer = () => {
    stopTimer();
    if (hovered || reduced) return;
    if (getSlides(categories[activeCategory]).length > 1) {
      timer = setInterval(() => showSlide(activeSlide + 1, false), 2000);
    }
  };

  const renderCards = () => {
    grid.innerHTML = '';
    categories.forEach((category, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'achxp-card reveal-up';
      card.setAttribute('aria-label', `Open ${category.title}, ${category.items.length} ${category.itemLabel || 'items'}`);
      const copy = document.createElement('span');
      copy.className = 'achxp-card-copy';
      const index = document.createElement('span');
      index.className = 'achxp-card-index';
      index.textContent = String(i + 1).padStart(2, '0');
      const heading = document.createElement('span');
      heading.className = 'achxp-card-title';
      heading.textContent = category.title;
      const count = document.createElement('span');
      count.className = 'achxp-card-count';
      count.textContent = `${String(category.items.length).padStart(2, '0')} ${category.itemLabel || 'ITEMS'}`;
      copy.append(index, heading, count);
      card.appendChild(copy);
      card.addEventListener('click', () => openCategory(i));
      grid.appendChild(card);
    });
  };

  const renderDots = () => {
    dots.innerHTML = '';
    getSlides(categories[activeCategory]).forEach((slide, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'achxp-dot' + (i === activeSlide ? ' active' : '');
      dot.setAttribute('aria-label', `Show ${slide.title}`);
      dot.addEventListener('click', () => showSlide(i));
      dots.appendChild(dot);
    });
  };

  const applySlide = () => {
    const category = categories[activeCategory];
    const slides = getSlides(category);
    if (!slides.length) return;
    const slide = slides[activeSlide];
    categoryIndex.textContent = String(activeCategory + 1).padStart(2, '0');
    categoryTitle.textContent = category.title;
    categoryCount.textContent = `${String(category.items.length).padStart(2, '0')} ${category.itemLabel || 'ITEMS'}`;
    slideCategory.textContent = category.title;
    slideIndex.textContent = `${String(activeSlide + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    slideTitle.textContent = slide.title;
    slideOrg.textContent = slide.organization || '';
    slideDesc.textContent = slide.description || '';
    slideDate.textContent = slide.date || '';
    slideSkills.innerHTML = '';
    (slide.skills || []).forEach(skill => {
      const tag = document.createElement('span');
      tag.textContent = skill;
      slideSkills.appendChild(tag);
    });
    verifyLink.hidden = !slide.verificationUrl;
    if (slide.verificationUrl) verifyLink.href = slide.verificationUrl;

    const media = slide.mediaFile;
    const isPdf = media && (media.type === 'pdf' || /\.pdf(?:$|[?#])/i.test(media.src));
    image.style.display = 'none';
    pdf.style.display = 'none';
    pdf.removeAttribute('src');
    openFile.hidden = !media;
    if (media && isPdf) {
      pdf.src = media.src;
      pdf.title = `${slide.title} certificate`;
      pdf.style.display = 'block';
      openFile.href = media.src;
      placeholder.classList.remove('show');
    } else if (media) {
      image.src = media.src;
      image.alt = media.alt || `${slide.title} — ${slide.organization || ''}`;
      image.style.display = 'block';
      openFile.href = media.src;
      placeholder.classList.remove('show');
    } else {
      image.removeAttribute('src');
      image.alt = '';
      placeholder.textContent = 'Original image or PDF not added yet';
      placeholder.classList.add('show');
    }
    renderDots();
    requestAnimationFrame(() => {
      imageButton.classList.remove('is-switching');
      detailCopy.classList.remove('is-switching');
    });
  };

  function showSlide(index, restart = true) {
    const slides = getSlides(categories[activeCategory]);
    if (!slides.length) return;
    activeSlide = (index + slides.length) % slides.length;
    if (!reduced) {
      imageButton.classList.add('is-switching');
      detailCopy.classList.add('is-switching');
    }
    setTimeout(applySlide, reduced ? 0 : 180);
    if (restart) startTimer();
  }

  function openCategory(index) {
    activeCategory = index;
    activeSlide = 0;
    applySlide();
    detail.classList.add('open');
    detail.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    close.focus();
    startTimer();
  }

  const closeDetail = () => {
    stopTimer();
    detail.classList.remove('open');
    detail.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  };

  close.addEventListener('click', closeDetail);
  prev.addEventListener('click', () => showSlide(activeSlide - 1));
  next.addEventListener('click', () => showSlide(activeSlide + 1));
  detail.addEventListener('mouseenter', () => { hovered = true; stopTimer(); });
  detail.addEventListener('mouseleave', () => { hovered = false; startTimer(); });
  addEventListener('keydown', e => {
    if (!detail.classList.contains('open')) return;
    if (e.key === 'Escape') closeDetail();
    if (e.key === 'ArrowLeft') showSlide(activeSlide - 1);
    if (e.key === 'ArrowRight') showSlide(activeSlide + 1);
  });

  renderCards();
}

/* ============================================================
   BOOT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initPreloader();
  initCursor();
  initNav();
  initReveals();
  initCounters();
  initHero();
  initMagnetic();
  initTilt();
  initWork();
  initProjectDetails();
  initTimeline();
  initTags();
  initMenuTags();
  initGithub();
  initFloatPreview();
  initProjectMotion();
  initSocialMagnetic();
  initSkillPush();
  initSectionFlash();
  initContactForm();
  initButterflies();
  initFooter();
  initKinetic();
  initSecret();
  initAchXp();
});

})();
