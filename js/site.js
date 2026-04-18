// Shared JS: nav, reveals, FAQ, counter ticks, tweaks, specular sheen
(function() {
  'use strict';

  // ========== NAV SCROLL STATE ==========
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => {
      nav.classList.toggle('is-scrolled', window.scrollY > 4);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ========== REVEAL ON SCROLL ==========
  // Enable reveal hiding only when JS is available
  document.documentElement.classList.add('reveal-ready');
  const reveals = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);

        // Kick off counter ticks inside revealed element
        const counters = e.target.querySelectorAll('[data-counter]');
        counters.forEach(tickCounter);
      }
    });
  }, { threshold: 0.02, rootMargin: '0px 0px -20px 0px' });
  reveals.forEach((el) => io.observe(el));
  // Also immediately reveal anything already in initial viewport (safety)
  requestAnimationFrame(() => {
    reveals.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        el.classList.add('is-in');
        el.querySelectorAll('[data-counter]').forEach(tickCounter);
      }
    });
  });

  // ========== COUNTER TICK ==========
  function tickCounter(el) {
    if (el.dataset._done) return;
    el.dataset._done = '1';
    const target = parseFloat(el.dataset.counter);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const dur = 1400;
    const start = performance.now();
    function frame(t) {
      const p = Math.min(1, (t - start) / dur);
      // fast-out, gentle-settle
      const e = 1 - Math.pow(1 - p, 3);
      const v = target * e;
      el.textContent = prefix + v.toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = prefix + target.toFixed(decimals) + suffix;
    }
    requestAnimationFrame(frame);
  }

  // ========== FAQ ==========
  document.querySelectorAll('.faq__item').forEach((item) => {
    const q = item.querySelector('.faq__q');
    const a = item.querySelector('.faq__a');
    if (!q || !a) return;
    q.addEventListener('click', () => {
      const open = item.classList.toggle('is-open');
      a.style.maxHeight = open ? a.scrollHeight + 'px' : '0px';
    });
  });

  // ========== PIPELINE ACTIVE STEP (auto-sequence) ==========
  const pipeNodes = document.querySelectorAll('.pipe__node');
  if (pipeNodes.length) {
    let idx = 0;
    const tickPipe = () => {
      pipeNodes.forEach((n, i) => n.classList.toggle('is-active', i === idx));
      idx = (idx + 1) % pipeNodes.length;
    };
    tickPipe();
    setInterval(tickPipe, 2200);
  }

  // ========== TWEAKS PANEL ==========
  const tweaksPanel = document.getElementById('tweaks');
  const TWEAKS_DEFAULTS = /*EDITMODE-BEGIN*/{
    "accent": "blue",
    "theme": "light",
    "density": "comfortable",
    "motion": true
  }/*EDITMODE-END*/;

  // Apply state
  function applyTweaks(state) {
    const html = document.documentElement;
    if (state.theme === 'dark') html.setAttribute('data-theme', 'dark');
    else html.removeAttribute('data-theme');

    if (state.accent && state.accent !== 'blue') html.setAttribute('data-accent', state.accent);
    else html.removeAttribute('data-accent');

    if (state.density === 'compact') html.setAttribute('data-density', 'compact');
    else html.removeAttribute('data-density');

    html.setAttribute('data-motion', state.motion ? 'on' : 'off');
    if (!state.motion) {
      const s = document.getElementById('motion-off-style') || document.createElement('style');
      s.id = 'motion-off-style';
      s.textContent = '*, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }';
      document.head.appendChild(s);
    } else {
      const s = document.getElementById('motion-off-style');
      if (s) s.remove();
    }
  }

  const state = { ...TWEAKS_DEFAULTS };
  // Read persisted overrides from localStorage
  try {
    const saved = JSON.parse(localStorage.getItem('ziprpa_tweaks') || '{}');
    Object.assign(state, saved);
  } catch (e) {}
  applyTweaks(state);

  function setKey(k, v) {
    state[k] = v;
    applyTweaks(state);
    try { localStorage.setItem('ziprpa_tweaks', JSON.stringify(state)); } catch (e) {}
    try { window.parent.postMessage({ type: '__edit_mode_set_keys', edits: { [k]: v } }, '*'); } catch (e) {}
    renderTweaks();
  }

  function renderTweaks() {
    if (!tweaksPanel) return;
    tweaksPanel.innerHTML = `
      <h3 class="tweaks__title">Tweaks</h3>
      <div class="tweaks__row">
        <label>Accent</label>
        <div class="tweaks__swatches" data-k="accent">
          <button class="swatch ${state.accent==='blue'?'is-active':''}" data-v="blue" style="background:oklch(62% 0.22 258)" title="Blue"></button>
          <button class="swatch ${state.accent==='violet'?'is-active':''}" data-v="violet" style="background:oklch(62% 0.22 290)" title="Violet"></button>
          <button class="swatch ${state.accent==='teal'?'is-active':''}" data-v="teal" style="background:oklch(68% 0.14 190)" title="Teal"></button>
          <button class="swatch ${state.accent==='lime'?'is-active':''}" data-v="lime" style="background:oklch(88% 0.22 125)" title="Lime"></button>
        </div>
      </div>
      <div class="tweaks__row">
        <label>Theme</label>
        <div class="seg" data-k="theme">
          <button class="${state.theme==='light'?'is-active':''}" data-v="light">Light</button>
          <button class="${state.theme==='dark'?'is-active':''}" data-v="dark">Dark</button>
        </div>
      </div>
      <div class="tweaks__row">
        <label>Density</label>
        <div class="seg" data-k="density">
          <button class="${state.density==='comfortable'?'is-active':''}" data-v="comfortable">Comfy</button>
          <button class="${state.density==='compact'?'is-active':''}" data-v="compact">Compact</button>
        </div>
      </div>
      <div class="tweaks__row">
        <label>Motion</label>
        <div class="seg" data-k="motion">
          <button class="${state.motion?'is-active':''}" data-v="true">On</button>
          <button class="${!state.motion?'is-active':''}" data-v="false">Off</button>
        </div>
      </div>
    `;
    tweaksPanel.querySelectorAll('[data-k]').forEach((group) => {
      const k = group.dataset.k;
      group.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          let v = btn.dataset.v;
          if (v === 'true') v = true;
          else if (v === 'false') v = false;
          setKey(k, v);
        });
      });
    });
  }

  // Listen for activate/deactivate from parent toolbar
  let active = false;
  window.addEventListener('message', (e) => {
    if (!e.data || typeof e.data !== 'object') return;
    if (e.data.type === '__activate_edit_mode') {
      active = true;
      if (tweaksPanel) { tweaksPanel.classList.add('is-open'); renderTweaks(); }
    } else if (e.data.type === '__deactivate_edit_mode') {
      active = false;
      if (tweaksPanel) tweaksPanel.classList.remove('is-open');
    }
  });
  // Announce availability AFTER listener is live
  try { window.parent.postMessage({ type: '__edit_mode_available' }, '*'); } catch (e) {}

})();
