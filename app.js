/* ==========================================================================
   Frazor — motion system
   One particle entity lives behind the page and changes shape per chapter:
   0 lake of lights → 1 intelligence core → 2 helix → 3 the pipe → 4 systems knot → 5 FRAZOR
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  if (!location.hash && 'scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }

  // Shared with the WebGL layer
  var S = { triggers: [], intro: reduce || !hasGSAP ? 1 : 0, mouse: { x: 0, y: 0, on: 0 } };

  /* ---------- Clock + year ---------- */
  var clockEl = document.getElementById('clock');
  try {
    var fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
    var tick = function () { if (clockEl) clockEl.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 15000);
  } catch (e) { /* older browsers: leave placeholder */ }
  var yr = document.getElementById('year');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* ---------- Text splitting (screen readers get the plain sentence) ---------- */
  function splitWords(el, wrap) {
    var text = el.textContent.trim().replace(/\s+/g, ' ');
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = text;
    var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    var out = [];
    text.split(' ').forEach(function (word, i, arr) {
      var inner = document.createElement('span');
      inner.textContent = word;
      if (wrap) {
        var w = document.createElement('span'); w.className = 'w';
        inner.className = 'wi'; w.appendChild(inner); vis.appendChild(w);
      } else {
        inner.className = 'sw'; vis.appendChild(inner);
      }
      if (i < arr.length - 1) vis.appendChild(document.createTextNode(' '));
      out.push(inner);
    });
    el.textContent = '';
    el.appendChild(sr); el.appendChild(vis);
    return out;
  }

  function splitChars(line) {
    var text = line.textContent.trim().replace(/\s+/g, ' ');
    line.textContent = '';
    var chars = [];
    text.split(' ').forEach(function (word, i, arr) {
      var w = document.createElement('span'); w.className = 'word';
      Array.from(word).forEach(function (ch) {
        var c = document.createElement('span'); c.className = 'char'; c.textContent = ch;
        w.appendChild(c); chars.push(c);
      });
      line.appendChild(w);
      if (i < arr.length - 1) line.appendChild(document.createTextNode(' '));
    });
    return chars;
  }

  /* ---------- Hero title ---------- */
  var heroTitle = document.querySelector('.hero-title');
  var heroChars = [];
  if (heroTitle) {
    var full = heroTitle.textContent.trim().replace(/\s+/g, ' ');
    heroTitle.querySelectorAll('.line').forEach(function (l) {
      l.setAttribute('aria-hidden', 'true');
      heroChars = heroChars.concat(splitChars(l));
    });
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = full;
    heroTitle.insertBefore(sr, heroTitle.firstChild);
  }

  /* ---------- Smooth scroll ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* ---------- Nav + mobile menu ---------- */
  var nav = document.getElementById('nav');
  var menu = document.getElementById('menu');
  var menuBtn = document.querySelector('.menu-btn');
  var menuOpen = false;

  function setMenu(open) {
    menuOpen = open;
    if (!menu || !menuBtn) return;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) { open ? lenis.stop() : lenis.start(); }
    if (open) {
      nav.classList.remove('hidden');
      if (hasGSAP && !reduce) gsap.from(menu.querySelectorAll('a'), { yPercent: 60, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05 });
    }
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) { setMenu(false); menuBtn.focus(); } });

  var lastY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 40);
    if (!menuOpen) nav.classList.toggle('hidden', y > lastY && y > 320);
    lastY = y;
  }, { passive: true });

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (menuOpen) setMenu(false);
      if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: function (x) { return 1 - Math.pow(1 - x, 4); } });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- Heading reveals: the one reveal used everywhere ---------- */
  document.querySelectorAll('[data-reveal]').forEach(function (h) {
    var inner = splitWords(h, true);
    if (!hasGSAP || reduce) return;
    gsap.from(inner, {
      yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.05,
      scrollTrigger: { trigger: h, start: 'top 88%', once: true }
    });
  });

  /* ---------- Manifesto: words light up as you read ---------- */
  var mText = document.querySelector('[data-scrub-words]');
  if (mText) {
    var mWords = splitWords(mText, false);
    if (hasGSAP && !reduce) {
      gsap.set(mWords, { opacity: 0.16 });
      gsap.to(mWords, {
        opacity: 1, ease: 'none', stagger: 0.08,
        scrollTrigger: { trigger: mText, start: 'top 78%', end: 'bottom 50%', scrub: 0.6 }
      });
    }
  }

  /* ---------- Counters ---------- */
  document.querySelectorAll('.count').forEach(function (el) {
    var to = Number(el.dataset.to) || 0;
    var f = function (n) { return Math.round(n).toLocaleString('en-IN'); };
    if (!hasGSAP || reduce) { el.textContent = f(to); return; }
    var o = { v: 0 };
    el.textContent = '0';
    gsap.to(o, {
      v: to, duration: 2.2, ease: 'power3.out',
      onUpdate: function () { el.textContent = f(o.v); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });

  /* ---------- Marquee: drifts, and leans into the scroll ---------- */
  var mTrack = document.querySelector('.marquee-track');
  if (mTrack && hasGSAP && !reduce) {
    var mx = 0, mDir = 1, mBoost = 0;
    gsap.ticker.add(function (time, dt) {
      var half = mTrack.scrollWidth / 2;
      if (!half) return;
      var v = lenis ? lenis.velocity : 0;
      if (Math.abs(v) > 0.2) mDir = v > 0 ? 1 : -1;
      mBoost += (Math.min(Math.abs(v), 60) * 0.012 - mBoost) * 0.08;
      mx -= (0.045 + mBoost) * dt * mDir;
      if (mx <= -half) mx += half;
      if (mx > 0) mx -= half;
      mTrack.style.transform = 'translate3d(' + mx.toFixed(2) + 'px,0,0)';
    });
  }

  /* ---------- Services: horizontal chapter on desktop ---------- */
  if (hasGSAP) {
    var mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
      var sec = document.querySelector('.services');
      var track = sec.querySelector('.h-track');
      var labels = sec.querySelectorAll('.h-label');
      var fill = sec.querySelector('.h-fill');
      sec.classList.add('is-horizontal');
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      gsap.to(track, {
        x: function () { return -dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: sec, start: 'top top', end: function () { return '+=' + dist(); },
          pin: true, scrub: 0.8, invalidateOnRefresh: true, refreshPriority: 1, anticipatePin: 1,
          onUpdate: function (self) {
            var p = self.progress;
            fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
            var idx = p < 0.5 ? 0 : p < 0.84 ? 1 : 2;
            labels.forEach(function (l, i) { l.classList.toggle('on', i === idx); });
          }
        }
      });
      return function () { sec.classList.remove('is-horizontal'); };
    });
  }

  /* ---------- Method: the pipe fills as you scroll ---------- */
  var pipe = document.querySelector('.pipeline');
  if (pipe) {
    var steps = Array.from(pipe.querySelectorAll('.step'));
    var marks = [];
    var measure = function () {
      var vertical = window.innerWidth < 900;
      var pr = pipe.getBoundingClientRect();
      marks = steps.map(function (s) {
        var r = s.getBoundingClientRect();
        return vertical ? (r.top - pr.top) / pr.height : (r.left - pr.left) / pr.width;
      });
    };
    var setPipe = function (p) {
      pipe.style.setProperty('--p', p.toFixed(4));
      steps.forEach(function (s, i) { s.classList.toggle('on', p >= marks[i] - 0.001); });
    };
    measure();
    if (hasGSAP && !reduce) {
      ScrollTrigger.create({
        trigger: pipe, start: 'top 78%', end: 'bottom 52%',
        onRefresh: measure,
        onUpdate: function (self) { setPipe(self.progress); }
      });
      setPipe(0);
    } else {
      setPipe(1);
    }
  }

  /* ---------- C.R.E.D.O. ---------- */
  var credo = Array.from(document.querySelectorAll('.credo-item'));
  var activate = function (it) { credo.forEach(function (x) { x.classList.toggle('is-active', x === it); }); };
  credo.forEach(function (it) {
    it.addEventListener('click', function () { activate(it); });
    it.addEventListener('focus', function () { activate(it); });
    it.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') activate(it); });
  });

  /* ---------- Mouse-only effects: switched on by the first real mouse movement ---------- */
  function setupMouse() {
  root.classList.add('has-fine-pointer');

  // Work: a preview card follows the cursor
  var preview = document.querySelector('.work-preview');
  if (preview && hasGSAP) {
    var pm = preview.querySelector('.wp-metric');
    var pc = preview.querySelector('.wp-caption');
    var pxTo = gsap.quickTo(preview, 'x', { duration: 0.55, ease: 'power3' });
    var pyTo = gsap.quickTo(preview, 'y', { duration: 0.55, ease: 'power3' });
    var prTo = gsap.quickTo(preview, 'rotation', { duration: 0.8, ease: 'power3' });
    var lastPX = 0;
    gsap.set(preview, { x: window.innerWidth / 2, y: window.innerHeight / 2 });
    window.addEventListener('pointermove', function (e) {
      var x = Math.min(e.clientX + 28, window.innerWidth - 310);
      var y = Math.min(Math.max(e.clientY - 60, 12), window.innerHeight - 190);
      pxTo(x); pyTo(y);
      prTo(Math.max(-8, Math.min(8, (e.clientX - lastPX) * 0.35)));
      lastPX = e.clientX;
    }, { passive: true });
    document.querySelectorAll('.work-row').forEach(function (row) {
      row.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        pm.textContent = row.dataset.metric || '';
        pc.textContent = row.dataset.caption || '';
        gsap.to(preview, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
      });
      row.addEventListener('pointerleave', function () {
        gsap.to(preview, { opacity: 0, scale: 0.6, duration: 0.3, ease: 'power2.in', overwrite: 'auto' });
      });
    });
  }

  // Magnetic buttons + cursor ring
  if (hasGSAP && !reduce) {
    document.querySelectorAll('[data-magnetic]').forEach(function (el) {
      var xTo = gsap.quickTo(el, 'x', { duration: 0.7, ease: 'elastic.out(1, 0.45)' });
      var yTo = gsap.quickTo(el, 'y', { duration: 0.7, ease: 'elastic.out(1, 0.45)' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.28);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.38);
      });
      el.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
    });

    var cursor = document.querySelector('.cursor');
    if (cursor) {
      var cx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
      var cy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
      window.addEventListener('pointermove', function (e) {
        cursor.classList.add('on'); cx(e.clientX); cy(e.clientY);
      }, { passive: true });
      document.addEventListener('pointerover', function (e) {
        var t = e.target;
        cursor.classList.toggle('is-hover', !!(t && t.closest && t.closest('a, button, summary, label, input, textarea, .work-row')));
      });
      document.documentElement.addEventListener('pointerleave', function () { cursor.classList.remove('on'); });
    }
  }

  // Pointer for the particles
  if (!reduce) {
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') { S.mouse.on = 0; return; }
      S.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      S.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      S.mouse.on = 1;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { S.mouse.on = 0; });
  }
  } // setupMouse

  var onFirstMouse = function (e) {
    if (e.pointerType !== 'mouse') return;
    window.removeEventListener('pointermove', onFirstMouse);
    setupMouse();
  };
  window.addEventListener('pointermove', onFirstMouse, { passive: true });

  /* ---------- Enquiry form → email draft ---------- */
  var form = document.getElementById('enquiry');
  if (form) {
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = form.elements.namedItem('name');
      var emailEl = form.elements.namedItem('email');
      var name = nameEl.value.trim();
      var company = form.elements.namedItem('company').value.trim();
      var email = emailEl.value.trim();
      var msg = form.elements.namedItem('message').value.trim();
      var nameOk = name.length > 0;
      var emailOk = email.length > 0 && emailEl.checkValidity();
      nameEl.setAttribute('aria-invalid', String(!nameOk));
      emailEl.setAttribute('aria-invalid', String(!emailOk));
      if (!nameOk || !emailOk) {
        status.className = 'form-status error';
        status.textContent = !nameOk && !emailOk ? 'Add your name and a work email so we can reply.'
          : !nameOk ? 'Add your name so we know who to reply to.'
          : 'Check the email address. It needs an @ and a domain, like name@company.com.';
        (!nameOk ? nameEl : emailEl).focus();
        return;
      }
      var needs = Array.from(form.querySelectorAll('input[name="need"]:checked')).map(function (i) { return i.value; });
      var subject = 'Discovery call request from ' + name + (company ? ', ' + company : '');
      var lines = ['Name: ' + name];
      if (company) lines.push('Company: ' + company);
      lines.push('Email: ' + email);
      if (needs.length) lines.push('Interested in: ' + needs.join(', '));
      if (msg) lines.push('', msg);
      var to = form.dataset.email || '';
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      status.className = 'form-status';
      status.textContent = 'Your email app should open with the enquiry ready to send.';
    });
  }

  /* ---------- Load sequence ---------- */
  var introTl = null;
  if (hasGSAP && !reduce && heroChars.length) {
    introTl = gsap.timeline({ paused: true })
      .from(heroChars, { yPercent: 118, rotate: 7, duration: 1.25, ease: 'expo.out', stagger: 0.018 }, 0)
      .from('.hero-lede, .hero-actions, .hero-foot', { opacity: 0, y: 26, duration: 1, ease: 'power3.out', stagger: 0.1, clearProps: 'opacity,transform' }, 0.5)
      .from('.nav', { yPercent: -100, duration: 1.1, ease: 'expo.out', clearProps: 'transform' }, 0.35)
      .to(S, { intro: 1, duration: 2.6, ease: 'power2.out' }, 0);
  }

  (function runLoader() {
    var loader = document.getElementById('loader');
    var reveal = function () { if (introTl) introTl.play(); else S.intro = 1; };
    if (!loader) return reveal();
    if (!hasGSAP || reduce) { loader.remove(); return reveal(); }
    loader.style.animation = 'none';
    var letters = loader.querySelectorAll('.loader-word span');
    var count = loader.querySelector('.loader-count span');
    var o = { v: 0 };
    if (lenis) lenis.stop();
    gsap.timeline({ onComplete: function () { loader.remove(); if (lenis) lenis.start(); ScrollTrigger.refresh(); } })
      .from(letters, { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0)
      .to(o, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: function () { count.textContent = Math.round(o.v); } }, 0)
      .to(letters, { yPercent: -110, duration: 0.55, ease: 'power3.in', stagger: 0.035 }, 1.45)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, 1.75)
      .add(reveal, 2.0);
  })();

  /* ---------- Step triggers: summed progress = which step we're on ---------- */
  if (hasGSAP) {
    Array.from(document.querySelectorAll('[data-step]'))
      .filter(function (s) { return Number(s.dataset.step) > 0; })
      .sort(function (a, b) { return Number(a.dataset.step) - Number(b.dataset.step); })
      .forEach(function (sec) {
        S.triggers.push(ScrollTrigger.create({ trigger: sec, start: 'top 80%', end: 'top 15%' }));
      });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  /* ======================================================================
     WebGL particles
     ====================================================================== */
  var VERT = [
    'uniform float uTime;',
    'uniform float uFrom;',
    'uniform float uTo;',
    'uniform float uMix;',
    'uniform float uSize;',
    'uniform float uPR;',
    'uniform float uWordScale;',
    'uniform float uOpacity;',
    'uniform float uIntro;',
    'uniform float uAspect;',
    'uniform vec3 uMouse;',
    'attribute vec3 p0;',
    'attribute vec3 p1;',
    'attribute vec3 p2;',
    'attribute vec3 aPipe;',
    'attribute vec3 p4;',
    'attribute vec3 p5;',
    'attribute float aRand;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }',
    'mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }',
    'mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }',
    'vec3 lake(vec3 p){',
    '  p.y += sin(p.x*0.7 + uTime*0.55)*0.11 + sin(p.z*1.2 - uTime*0.8)*0.09 + sin((p.x+p.z)*2.3 + uTime*1.2)*0.035;',
    '  p.y -= (1.0 - uIntro) * (1.6 + aRand*2.0);',
    '  return p;',
    '}',
    'vec3 pipe(vec3 a){',
    '  float u = fract(a.x + uTime*0.035);',
    '  float x = mix(-7.5, 7.5, u);',
    '  vec3 c = vec3(x, 0.6*sin(x*0.55 + 0.6), 0.8*sin(x*0.33));',
    '  float r = (0.3 + 0.06*sin(x*2.0 - uTime*3.0)) * a.z;',
    '  return c + vec3(0.0, cos(a.y)*r, sin(a.y)*r);',
    '}',
    'vec3 shapeAt(float i){',
    '  if (i < 0.5) return lake(p0);',
    '  if (i < 1.5) return rotY(uTime*0.12) * p1;',
    '  if (i < 2.5) return rotZ(-0.32) * (rotY(uTime*0.3) * p2);',
    '  if (i < 3.5) return pipe(aPipe);',
    '  if (i < 4.5) return rotY(uTime*0.15) * (rotX(uTime*0.07) * p4);',
    '  return vec3(p5.xy * uWordScale, p5.z);',
    '}',
    'void main(){',
    '  float d = aRand * 0.45;',
    '  float t = clamp((uMix - d) / 0.55, 0.0, 1.0);',
    '  t = t*t*(3.0 - 2.0*t);',
    '  vec3 pos = mix(shapeAt(uFrom), shapeAt(uTo), t);',
    '  float morphing = step(0.5, abs(uTo - uFrom));',
    '  vec3 n = normalize(vec3(sin(aRand*91.7), cos(aRand*57.3), sin(aRand*33.1 + 1.0)) + 0.0001);',
    '  pos += n * sin(t*3.14159) * (0.5 + aRand*1.1) * morphing;',
    '  pos += 0.025 * vec3(sin(uTime*0.9 + aRand*40.0), cos(uTime*0.8 + aRand*31.0), sin(uTime*0.7 + aRand*23.0));',
    '  vec4 mv = modelViewMatrix * vec4(pos, 1.0);',
    '  vec4 clip = projectionMatrix * mv;',
    '  vec2 ndc = clip.xy / clip.w;',
    '  vec2 dd = ndc - uMouse.xy; dd.x *= uAspect;',
    '  float dist = length(dd);',
    '  float force = smoothstep(0.3, 0.0, dist) * uMouse.z;',
    '  mv.xy += normalize(dd + 0.00001) * force * 0.55 * (-mv.z / 7.0);',
    '  gl_Position = projectionMatrix * mv;',
    '  float size = uSize * uPR * (0.45 + aRand*0.95) * (7.0 / -mv.z);',
    '  gl_PointSize = clamp(size, 1.0, 9.0 * uPR);',
    '  vec3 gold = vec3(0.961, 0.647, 0.141);',
    '  vec3 bone = vec3(0.945, 0.922, 0.867);',
    '  vec3 moon = vec3(0.561, 0.827, 0.910);',
    '  vec3 amber = vec3(0.93, 0.42, 0.09);',
    '  vec3 warm = mix(gold, amber, fract(aRand * 7.31) * 0.7);',
    '  vColor = aRand < 0.82 ? warm : (aRand < 0.95 ? bone : moon);',
    '  vColor = mix(vColor, bone, force * 0.6);',
    // A path of glinting light across the lake, like palace lights on water
    '  float lakeW = (uFrom < 0.5 ? 1.0 - t : 0.0) + (uTo < 0.5 ? t : 0.0);',
    '  float path = exp(-pow((p0.x - 1.6) / (0.5 + (7.0 - p0.z) * 0.11), 2.0));',
    '  float glint = pow(0.5 + 0.5 * sin(uTime*2.6 + aRand*90.0 + p0.z*1.7), 8.0);',
    '  float boost = 1.0 + lakeW * (path * (0.9 + glint * 2.4) + glint * 0.5);',
    '  float tw = 0.72 + 0.28 * sin(uTime*2.0 + aRand*60.0);',
    '  float depth = smoothstep(-17.0, -4.0, mv.z);',
    '  vAlpha = tw * boost * mix(0.12, 0.95, depth) * uOpacity * uIntro;',
    '  gl_PointSize *= mix(1.0, 1.35, lakeW * path);',
    '}'
  ].join('\n');

  var FRAG = [
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main(){',
    '  vec2 c = gl_PointCoord - 0.5;',
    '  float d = length(c);',
    '  if (d > 0.5) discard;',
    '  float core = smoothstep(0.5, 0.0, d);',
    '  float a = core * core;',
    '  gl_FragColor = vec4(vColor * (0.9 + core * 0.5), a * vAlpha);',
    '}'
  ].join('\n');

  // One entry per page step (data-step). shape: 0 lake, 1 core, 2 helix, 3 pipe, 4 knot, 5 wordmark.
  // x is a share of the visible half-width, y is in world units, s scale, o opacity.
  var STEPS_WIDE = [
    { shape: 0, x: 0, y: 0, s: 1, o: 1 },          // hero
    { shape: 1, x: 0.52, y: 0.05, s: 1, o: 0.72 },  // why
    { shape: 2, x: 0.62, y: -0.05, s: 1, o: 0.72 }, // services
    { shape: 3, x: 0, y: 0.05, s: 1, o: 0.75 },     // method
    { shape: 4, x: 0.6, y: 0, s: 0.92, o: 0.6 },    // work
    { shape: 4, x: -0.55, y: 0.15, s: 0.82, o: 0.75 }, // founder, behind the monogram
    { shape: 1, x: 0.66, y: 0, s: 0.72, o: 0.5 },   // faq + contact
    { shape: 5, x: 0, y: 0.6, s: 1, o: 1 }          // sign-off
  ];
  var STEPS_NARROW = [
    { shape: 0, x: 0, y: 0, s: 1, o: 1 },
    { shape: 1, x: 0, y: 0.7, s: 0.6, o: 0.45 },
    { shape: 2, x: 0, y: 0.1, s: 0.62, o: 0.4 },
    { shape: 3, x: 0, y: 0.25, s: 0.8, o: 0.45 },
    { shape: 4, x: 0, y: 0.4, s: 0.55, o: 0.4 },
    { shape: 4, x: 0, y: 0.6, s: 0.5, o: 0.35 },
    { shape: 1, x: 0, y: 0.6, s: 0.5, o: 0.3 },
    { shape: 5, x: 0, y: 0.75, s: 1, o: 1 }
  ];

  function initGL() {
    var canvas = document.getElementById('gl');
    if (!canvas) return;
    import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js').then(function (THREE) {
      var renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
      } catch (e) { root.classList.add('no-gl'); return; }

      var small = window.innerWidth < 700;
      var N = small ? 7000 : 15000;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75));
      renderer.setClearColor(0x000000, 0);

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.set(0, 0.25, 7);
      camera.lookAt(0, 0, 0);
      var tanHalf = Math.tan(THREE.MathUtils.degToRad(22.5));

      var P0 = new Float32Array(N * 3), P1 = new Float32Array(N * 3), P2 = new Float32Array(N * 3);
      var PP = new Float32Array(N * 3), P4 = new Float32Array(N * 3), P5 = new Float32Array(N * 3);
      var R = new Float32Array(N);
      var rnd = Math.random, TAU = Math.PI * 2;
      var gauss = function () { return (rnd() + rnd() + rnd() - 1.5) / 1.5; };

      // 0 — lake of lights: a receding plane that always fills the width
      function buildLake(aspect) {
        var cols = Math.round(Math.sqrt(N * 1.5)), rows = Math.ceil(N / cols);
        var a = Math.max(aspect, 0.6) * 1.12;
        for (var i = 0; i < N; i++) {
          var c = i % cols, r = Math.floor(i / cols);
          var v = rows > 1 ? r / (rows - 1) : 0;
          var z = -10 + v * 13 + (rnd() - 0.5) * 0.08;
          var halfW = (7 - z) * tanHalf * a + 0.4;
          var u = (c + (rnd() - 0.5) * 0.6) / (cols - 1);
          P0[i * 3] = (u - 0.5) * 2 * halfW;
          P0[i * 3 + 1] = -1.8;
          P0[i * 3 + 2] = z;
        }
      }
      buildLake(window.innerWidth / window.innerHeight);

      var golden = Math.PI * (3 - Math.sqrt(5));
      var surf = Math.floor(N * 0.74);
      for (var i = 0; i < N; i++) {
        R[i] = rnd();
        var k3 = i * 3;

        // 1 — intelligence core
        if (i < surf) {
          var y = 1 - (i / (surf - 1)) * 2, rad = Math.sqrt(1 - y * y), th = golden * i, rr = 1.75;
          P1[k3] = Math.cos(th) * rad * rr; P1[k3 + 1] = y * rr; P1[k3 + 2] = Math.sin(th) * rad * rr;
        } else {
          var u1 = rnd() * TAU, v1 = Math.acos(2 * rnd() - 1), rr2 = 1.75 * Math.pow(rnd(), 0.6) * 0.9;
          P1[k3] = Math.sin(v1) * Math.cos(u1) * rr2; P1[k3 + 1] = Math.cos(v1) * rr2; P1[k3 + 2] = Math.sin(v1) * Math.sin(u1) * rr2;
        }

        // 2 — double helix
        var mode = rnd(), turns = 2.6, hgt = 5.2, hr = 1.05;
        if (mode < 0.78) {
          var strand = mode < 0.39 ? 0 : 1, tt = rnd(), ang = tt * turns * TAU + strand * Math.PI, r3 = hr + gauss() * 0.07;
          P2[k3] = Math.cos(ang) * r3; P2[k3 + 1] = (tt - 0.5) * hgt + gauss() * 0.04; P2[k3 + 2] = Math.sin(ang) * r3;
        } else {
          var kk = Math.floor(rnd() * 30), t2 = (kk + 0.5) / 30, a2 = t2 * turns * TAU, ff = rnd();
          var bx = Math.cos(a2) * hr, bz = Math.sin(a2) * hr, m = 1 - 2 * ff;
          P2[k3] = bx * m; P2[k3 + 1] = (t2 - 0.5) * hgt + gauss() * 0.02; P2[k3 + 2] = bz * m;
        }

        // 3 — the pipe (u along the curve, angle, radius share)
        PP[k3] = rnd(); PP[k3 + 1] = rnd() * TAU; PP[k3 + 2] = rnd() < 0.82 ? 0.8 + rnd() * 0.2 : rnd() * 0.55;

        // 4 — systems knot (2,3 torus knot)
        var tk = rnd() * TAU, rk = Math.cos(3 * tk) + 2.2, sc = 0.6;
        var tubeU = rnd() * TAU, tubeV = Math.acos(2 * rnd() - 1), tr = 0.3 * Math.pow(rnd(), 0.35);
        P4[k3] = (rk * Math.cos(2 * tk)) * sc + Math.sin(tubeV) * Math.cos(tubeU) * tr;
        P4[k3 + 1] = (rk * Math.sin(2 * tk)) * sc + Math.cos(tubeV) * tr;
        P4[k3 + 2] = (-Math.sin(3 * tk) * 1.1) * sc + Math.sin(tubeV) * Math.sin(tubeU) * tr;
      }
      P5.set(P1); // until the wordmark is sampled

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P1.slice(), 3));
      geo.setAttribute('p0', new THREE.BufferAttribute(P0, 3));
      geo.setAttribute('p1', new THREE.BufferAttribute(P1, 3));
      geo.setAttribute('p2', new THREE.BufferAttribute(P2, 3));
      geo.setAttribute('aPipe', new THREE.BufferAttribute(PP, 3));
      geo.setAttribute('p4', new THREE.BufferAttribute(P4, 3));
      geo.setAttribute('p5', new THREE.BufferAttribute(P5, 3));
      geo.setAttribute('aRand', new THREE.BufferAttribute(R, 1));

      var uniforms = {
        uTime: { value: 0 },
        uFrom: { value: 0 },
        uTo: { value: 0 },
        uMix: { value: 0 },
        uSize: { value: small ? 3.6 : 4.4 },
        uPR: { value: renderer.getPixelRatio() },
        uWordScale: { value: 4 },
        uOpacity: { value: 1 },
        uIntro: { value: S.intro },
        uAspect: { value: 1 },
        uMouse: { value: new THREE.Vector3(0, 0, 0) }
      };
      var mat = new THREE.ShaderMaterial({
        uniforms: uniforms, vertexShader: VERT, fragmentShader: FRAG,
        transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
      });
      var points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      var group = new THREE.Group();
      group.add(points);
      scene.add(group);

      // 5 — FRAZOR wordmark, sampled from the display face once it has loaded
      var sampleWord = function () {
        var c = document.createElement('canvas'), W = 1400, H = 360;
        c.width = W; c.height = H;
        var ctx = c.getContext('2d');
        var fs = 260;
        var setFont = function () { ctx.font = '800 ' + fs + 'px Syne, "Arial Black", sans-serif'; };
        setFont();
        while (ctx.measureText('FRAZOR').width > W * 0.94 && fs > 60) { fs -= 8; setFont(); }
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('FRAZOR', W / 2, H / 2);
        var data = ctx.getImageData(0, 0, W, H).data, pts = [];
        for (var yy = 0; yy < H; yy += 2) for (var xx = 0; xx < W; xx += 2) if (data[(yy * W + xx) * 4 + 3] > 140) pts.push(xx, yy);
        var n = pts.length / 2;
        if (!n) return;
        var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (var q = 0; q < n; q++) {
          var px = pts[q * 2], py = pts[q * 2 + 1];
          if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py;
        }
        var cxw = (minX + maxX) / 2, cyw = (minY + maxY) / 2, half = (maxX - minX) / 2;
        for (var j = 0; j < N; j++) {
          var s = (rnd() * n) | 0;
          P5[j * 3] = (pts[s * 2] - cxw) / half + (rnd() - 0.5) * 0.004;
          P5[j * 3 + 1] = -(pts[s * 2 + 1] - cyw) / half + (rnd() - 0.5) * 0.004;
          P5[j * 3 + 2] = (rnd() - 0.5) * 0.24;
        }
        geo.attributes.p5.needsUpdate = true;
      };
      var fontReady = document.fonts && document.fonts.load ? document.fonts.load('800 100px Syne') : Promise.resolve();
      Promise.race([fontReady, new Promise(function (r) { setTimeout(r, 3000); })]).then(sampleWord, sampleWord);

      var halfW = 1, wide = true, lastAspect = 0;
      function resize() {
        var w = window.innerWidth, h = window.innerHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        halfW = tanHalf * 7 * camera.aspect;
        wide = w >= 900;
        uniforms.uWordScale.value = Math.min(4.3, halfW * 0.86);
        uniforms.uAspect.value = camera.aspect;
        uniforms.uPR.value = renderer.getPixelRatio();
        if (Math.abs(camera.aspect - lastAspect) > 0.15) {
          buildLake(camera.aspect);
          geo.attributes.p0.needsUpdate = true;
          lastAspect = camera.aspect;
        }
      }
      resize();
      window.addEventListener('resize', resize);

      var t0 = performance.now(), cur = 0, mx = 0, my = 0, mOn = 0;
      function frame() {
        requestAnimationFrame(frame);
        if (document.hidden) return;
        var t = reduce ? 6 : (performance.now() - t0) / 1000;

        var target = 0;
        for (var a = 0; a < S.triggers.length; a++) target += S.triggers[a].progress;
        cur += (target - cur) * (reduce ? 1 : 0.07);
        if (Math.abs(target - cur) < 0.0005) cur = target;

        var cfg = wide ? STEPS_WIDE : STEPS_NARROW;
        var last = cfg.length - 1;
        var i = Math.max(0, Math.min(Math.floor(cur), last - 1));
        var f = Math.max(0, Math.min(cur - i, 1)), e = f * f * (3 - 2 * f);
        var A = cfg[i], B = cfg[i + 1];
        group.position.set((A.x + (B.x - A.x) * e) * halfW, A.y + (B.y - A.y) * e, 0);
        group.scale.setScalar(A.s + (B.s - A.s) * e);

        mx += (S.mouse.x - mx) * 0.05;
        my += (S.mouse.y - my) * 0.05;
        mOn += (S.mouse.on - mOn) * 0.06;
        var tilt = cur < 1 ? 0.35 + cur * 0.65 : 1;
        // keep the lake level; let solid shapes lean toward the pointer
        group.rotation.y = mx * 0.22 * tilt;
        group.rotation.x = -my * 0.12 * tilt;

        uniforms.uTime.value = t;
        uniforms.uFrom.value = A.shape;
        uniforms.uTo.value = B.shape;
        uniforms.uMix.value = f;
        uniforms.uOpacity.value = A.o + (B.o - A.o) * e;
        uniforms.uIntro.value = S.intro;
        uniforms.uMouse.value.set(mx, my, mOn);
        renderer.render(scene, camera);
      }
      frame();
    }).catch(function () { root.classList.add('no-gl'); });
  }
  initGL();
})();
