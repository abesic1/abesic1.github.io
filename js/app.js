(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Loader page: short, automatic, then the desktop
  if (document.body.classList.contains('loader-page')) {
    const fill = $('#barFill'), pct = $('#barPct');
    [[150, 12], [500, 69], [950, 99.9], [1350, 100]].forEach(([t, p]) => setTimeout(() => {
      fill.style.width = p + '%';
      pct.textContent = p === 100 ? 'GOTOVO' : String(p).replace('.', ',') + '%';
    }, t));
    setTimeout(() => location.replace('desktop.html'), 1650);
    return;
  }

  // Missing image: plain box with the expected filename
  function markMissing(img) {
    const fig = img.closest('.frame');
    if (!fig || fig.classList.contains('missing')) return;
    fig.dataset.file = (img.getAttribute('src') || '').split('/').pop();
    fig.classList.add('missing');
    fig.classList.remove('zoomable');
  }
  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') markMissing(e.target); }, true);
  $$('.frame img').forEach((img) => { if (img.complete && img.naturalWidth === 0) markMissing(img); });

  // Windows
  const apps = $$('.app');
  const tasks = $('#tasks');
  let z = 20;

  function renderTasks() {
    tasks.innerHTML = '';
    apps.filter((a) => !a.hidden).forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = a.dataset.title;
      b.classList.toggle('is-active', a.classList.contains('is-active'));
      b.addEventListener('click', () => focusApp(a));
      tasks.appendChild(b);
    });
  }
  function focusApp(a) {
    apps.forEach((o) => o.classList.toggle('is-active', o === a));
    a.style.zIndex = ++z;
    renderTasks();
  }
  function openApp(id) {
    const a = document.getElementById(id);
    if (!a) return;
    a.hidden = false;
    focusApp(a);
    if (id === 'notepad') startNotepad();
  }
  function closeApp(a) {
    a.hidden = true;
    a.classList.remove('is-active');
    $$('video', a).forEach((v) => v.pause());
    const top = apps.filter((o) => !o.hidden).sort((p, q) => (+q.style.zIndex || 0) - (+p.style.zIndex || 0))[0];
    if (top) focusApp(top); else renderTasks();
  }

  $$('[data-open]').forEach((el) => el.addEventListener('click', () => openApp(el.dataset.open)));
  $$('[data-nudge]').forEach((el) => el.addEventListener('click', () => {
    el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge');
  }));

  const canDrag = () => window.matchMedia('(min-width: 761px)').matches;
  apps.forEach((a) => {
    a.addEventListener('pointerdown', () => { if (!a.classList.contains('is-active')) focusApp(a); });
    $('.x', a).addEventListener('click', () => closeApp(a));
    const bar = $('.win-bar', a);
    let sx, sy, ox, oy, drag = false;
    bar.addEventListener('pointerdown', (e) => {
      if (!canDrag() || e.button !== 0 || e.target.closest('button')) return;
      const r = a.getBoundingClientRect();
      a.style.left = r.left + 'px';
      a.style.top = r.top + 'px';
      sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; drag = true;
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const maxX = window.innerWidth - 80, maxY = window.innerHeight - 90;
      a.style.left = Math.min(maxX, Math.max(80 - a.offsetWidth, ox + e.clientX - sx)) + 'px';
      a.style.top = Math.min(maxY, Math.max(0, oy + e.clientY - sy)) + 'px';
    });
    const end = () => { drag = false; };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  });
  openApp('pocetna');

  // Notepad loop
  const LINES = [
    'TREBA MI POSAO ZAPOSLITE ME PLIZ!',
    'AI MI JE ODUZEO POSAO',
    'ZAPOSLITE ME PRIJE NEGO CHATGPT PREUZME I OVO',
    'RADIM SVE SAMO ME NAZOVITE',
    'TREBA MI POSAO ZAPOSLITE ME PLIZ!',
    'MOBITEL MI JE UVIJEK UKLJUČEN. UVIJEK.',
    'AI MI JE ODUZEO POSAO'
  ];
  const pad = $('#notepadText');
  let padTimer = null;
  function startNotepad() {
    if (padTimer) return;
    let line = 0, ch = 0;
    padTimer = setInterval(() => {
      if ($('#notepad').hidden) { clearInterval(padTimer); padTimer = null; return; }
      const text = LINES[line % LINES.length];
      if (ch < text.length) {
        pad.textContent += text[ch++];
      } else {
        pad.textContent += '\n';
        line++; ch = 0;
        const rows = pad.textContent.split('\n');
        if (rows.length > 40) pad.textContent = rows.slice(-30).join('\n');
      }
      pad.scrollTop = pad.scrollHeight;
    }, 55);
  }

  // Taskbar clock
  const clock = $('#clock');
  const tick = () => { clock.textContent = new Date().toLocaleTimeString('hr-HR', { hour: '2-digit', minute: '2-digit' }); };
  tick();
  setInterval(tick, 20000);

  // Project tabs
  const tabs = $$('[role="tab"]');
  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    $$('#projekti video').forEach((v) => v.pause());
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) selectTab(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });

  // Carousel
  $$('.carousel').forEach((c) => {
    const slides = $$('.slide', c), dots = $$('.dots button', c);
    let i = 0;
    const go = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('is-on', k === i));
      dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    };
    $('.prev', c).addEventListener('click', () => go(i - 1));
    $('.next', c).addEventListener('click', () => go(i + 1));
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  });

  // Video plays on hover over the whole card, or on click/tap
  $$('.hover-video').forEach((fig) => {
    const v = $('video', fig), card = fig.closest('.card') || fig;
    const play = () => { v.muted = true; const p = v.play(); if (p) p.catch(() => {}); fig.classList.add('is-playing'); };
    const stop = () => { v.pause(); v.currentTime = 0; fig.classList.remove('is-playing'); };
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(); });
    card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') stop(); });
    card.addEventListener('click', (e) => { if (e.target.closest('a')) return; v.paused ? play() : stop(); });
  });

  // Overlays: lightbox and modal
  let lastFocus = null;
  function openOverlay(o) { lastFocus = document.activeElement; o.hidden = false; const c = $('[data-close]', o); if (c) c.focus(); }
  function closeOverlays() {
    $$('.overlay').forEach((o) => { o.hidden = true; });
    $('#lbImg').removeAttribute('src');
    if (lastFocus) lastFocus.focus();
  }
  $$('.overlay').forEach((o) => o.addEventListener('click', (e) => {
    if (e.target === o || e.target.closest('[data-close]')) closeOverlays();
  }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOverlays(); });
  document.addEventListener('click', (e) => {
    const fig = e.target.closest('.zoomable');
    if (!fig || fig.classList.contains('missing') || e.target.closest('.arrow, .dots')) return;
    const img = $('img', fig);
    $('#lbImg').src = img.currentSrc || img.src;
    $('#lbImg').alt = img.alt;
    openOverlay($('#lightbox'));
  });
  $$('[data-modal]').forEach((b) => b.addEventListener('click', () => openOverlay(document.getElementById('modal-' + b.dataset.modal))));

  // Link slots without a URL yet
  $$('[data-todo]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

  // Copy buttons
  $$('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const t = document.createElement('textarea');
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    btn.textContent = 'kopirano';
    btn.classList.add('done');
    setTimeout(() => { btn.textContent = 'kopiraj'; btn.classList.remove('done'); }, 1600);
  }));

  // vCard download
  $('#vcard').addEventListener('click', () => {
    const vcf = [
      'BEGIN:VCARD', 'VERSION:3.0', 'N:Bešić;Alan;;;', 'FN:Alan Bešić',
      'TEL;TYPE=CELL:+385916177809', 'EMAIL;TYPE=INTERNET:alan.besic104@gmail.com',
      'URL:https://www.instagram.com/alandoesmusic/', 'URL:https://github.com/abesic1', 'END:VCARD'
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alan-besic.vcf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
})();
