// Small helpers shared by all three pages.
window.SITE = (() => {
  const pad = n => String(n).padStart(2, '0');
  const fmt = p => '€' + p.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mmss = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
  const roll = t => `<span class="roll"><span><span>${t}</span><span aria-hidden="true">${t}</span></span></span>`;
  const byId = Object.fromEntries(EXHAUSTS.map((x, n) => [x.id, { ...x, n: n + 1 }]));
  const clipLen = x => x.clip[1] - x.clip[0];

  // ---------- headline size ----------
  // One size for every brand: the longest name just fits `box` (capped at `max` px), so switching
  // brands never moves anything. Also sets --bnr (width of the longest name per px of font size)
  // for CSS that sizes names itself, like the sound-test cards.
  function fitBrand(box, max = Infinity, varName = '--bn') {
    const run = () => {
      const probe = document.createElement('span');
      probe.className = 'bn';
      probe.style.cssText = 'position:absolute;visibility:hidden;left:-9999px;font-size:100px';
      document.body.append(probe);
      let widest = 0;
      for (const x of EXHAUSTS) { probe.textContent = x.brand; widest = Math.max(widest, probe.getBoundingClientRect().width); }
      probe.remove();
      const root = document.documentElement.style;
      root.setProperty('--bnr', (widest / 100).toFixed(4));
      const el = box && box();
      if (!el) return;
      const cap = typeof max === 'function' ? max() : max;
      root.setProperty(varName, Math.min(cap, el.clientWidth / widest * 100 * .98).toFixed(2) + 'px');
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(run);
    addEventListener('resize', run);
    return run;
  }

  // ---------- loudness of each clip (site/assets/peaks.js, made by tools/build_audio.py) ----------
  const W = window.WAVES || { rate: 20, clips: {} };
  const env = id => W.clips[id] || [];
  // loudness 0..1 at t seconds into the clip
  function level(id, t) {
    const e = env(id), f = t * W.rate, k = Math.floor(f);
    if (!e.length || k < 0) return 0;
    if (k >= e.length - 1) return (e[e.length - 1] || 0) / 100;
    return (e[k] + (e[k + 1] - e[k]) * (f - k)) / 100;
  }
  // the whole clip squeezed into n bars, 0..1
  const barCache = {};
  function bars(id, n) {
    const key = id + ':' + n;
    if (barCache[key]) return barCache[key];
    const e = env(id), out = [];
    for (let k = 0; k < n; k++) {
      const a = Math.floor(k * e.length / n), b = Math.max(a + 1, Math.floor((k + 1) * e.length / n));
      let sum = 0, top = 0;
      for (let j = a; j < b; j++) { sum += e[j] || 0; top = Math.max(top, e[j] || 0); }
      out.push((.6 * top + .4 * sum / (b - a)) / 100);
    }
    return (barCache[key] = out);
  }

  // Waveform on a canvas: every bar exactly the same width in real screen pixels, so it looks crisp.
  function drawWave(cv, id, progress = 0, colors = {}) {
    const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const Wd = Math.round(w * dpr), Hd = Math.round(h * dpr);
    if (cv.width !== Wd || cv.height !== Hd) { cv.width = Wd; cv.height = Hd; }
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, Wd, Hd);
    const bw = Math.max(1, Math.round(2 * dpr)), gap = Math.max(1, Math.round(2 * dpr));
    const n = Math.max(1, Math.floor((Wd + gap) / (bw + gap)));
    const x0 = Math.floor((Wd - (n * (bw + gap) - gap)) / 2);
    const v = bars(id, n);
    for (let k = 0; k < n; k++) {
      const bh = Math.max(bw, 2 * Math.round((.06 + .94 * v[k]) * Hd / 2));
      ctx.fillStyle = (k + .5) / n <= progress ? (colors.played || '#e10600') : (colors.rest || '#d2d2d2');
      ctx.fillRect(x0 + k * (bw + gap), Math.round((Hd - bh) / 2), bw, bh);
    }
  }

  // ---------- play button: ▶ label + level bars; one clip at a time across the page ----------
  const VIZ = 9;
  const ICONS = '<span class="hi" aria-hidden="true"><svg class="i-play" viewBox="0 0 9 11"><path d="M0 0l9 5.5L0 11z"/></svg>' +
    '<svg class="i-pause" viewBox="0 0 9 11"><path d="M0 0h3.2v11H0zM5.8 0H9v11H5.8z"/></svg></span>';
  const idleBars = id => bars(id, VIZ).map(v => `<i style="--h:${(.25 + .75 * v).toFixed(2)}"></i>`).join('');
  function hearButton(x, label = 'Hear it', cls = '') {
    return `<button class="btn solid hear ${cls}" data-id="${x.id}" aria-pressed="false" aria-label="Play ${x.brand} sound clip">` +
      `${ICONS}<span class="hl"><span class="l-play">${roll(label)}</span><span class="l-pause" aria-hidden="true">${roll('Pause')}</span></span>` +
      `<span class="viz" aria-hidden="true">${idleBars(x.id)}</span><span class="bar"></span></button>`;
  }

  const player = (() => {
    const a = new Audio();
    a.preload = 'none';
    let cur = null;
    const buttons = () => document.querySelectorAll('.hear');
    function sync() {
      for (const b of buttons()) {
        const on = b.dataset.id === cur && !a.paused;
        if (b.classList.contains('on') !== on) {
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on);
          b.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} ${byId[b.dataset.id].brand} sound clip`);
          if (!on) b.querySelectorAll('.viz i').forEach((i, k) => i.style.setProperty('--h', (.25 + .75 * bars(b.dataset.id, VIZ)[k]).toFixed(2)));
        }
        if (b.dataset.id !== cur) b.querySelector('.bar').style.setProperty('--p', 0);
      }
    }
    function toggle(id) {
      if (id === cur && !a.paused) return a.pause();
      if (id !== cur) { a.src = `audio/${id}.m4a`; cur = id; }
      a.play().catch(() => sync());
    }
    function stop() { a.pause(); try { a.currentTime = 0; } catch { /* not loaded yet */ } sync(); }
    a.addEventListener('play', () => { sync(); requestAnimationFrame(tick); });
    a.addEventListener('pause', sync);
    a.addEventListener('ended', () => { a.currentTime = 0; sync(); });
    // while playing: bars follow the loudness, the centre one "now", the outer ones a moment earlier
    let last = 0;
    function tick(now) {
      if (a.paused || !cur) return;
      const b = document.querySelector(`.hear.on[data-id="${cur}"]`);
      if (b) {
        const t = a.currentTime, d = a.duration || clipLen(byId[cur]);
        b.querySelector('.bar').style.setProperty('--p', Math.min(1, t / d));
        if (now - last > 70) {
          last = now;
          b.querySelectorAll('.viz i').forEach((i, k) => {
            const off = Math.abs(k - (VIZ - 1) / 2);
            const lv = level(cur, Math.max(0, t - off * .07)) * (1 - off * .07);
            const flick = .78 + .22 * Math.sin(t * 17 + k * 2.3);
            i.style.setProperty('--h', Math.max(.12, Math.min(1, lv * flick)).toFixed(2));
          });
        }
      }
      requestAnimationFrame(tick);
    }
    addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('.hear');
      if (b) toggle(b.dataset.id);
    });
    return { toggle, stop, sync, get current() { return cur; }, get playing() { return !a.paused; } };
  })();

  // ---------- localStorage that never throws (private mode, blocked storage, …) ----------
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  // PREV / NEXT: the on-screen key stays down exactly as long as the real arrow key is held
  function arrowKeys(prevBtn, nextBtn, onPrev, onNext) {
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') { prevBtn.classList.add('pressed'); if (!e.repeat) onPrev(); }
      if (e.key === 'ArrowRight') { nextBtn.classList.add('pressed'); if (!e.repeat) onNext(); }
    });
    addEventListener('keyup', e => {
      if (e.key === 'ArrowLeft') prevBtn.classList.remove('pressed');
      if (e.key === 'ArrowRight') nextBtn.classList.remove('pressed');
    });
    prevBtn.addEventListener('click', onPrev);
    nextBtn.addEventListener('click', onNext);
  }

  return { pad, fmt, mmss, roll, byId, clipLen, fitBrand, level, bars, drawWave, hearButton, player, store, arrowKeys };
})();
