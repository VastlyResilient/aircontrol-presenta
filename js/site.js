// Air Control Mechanical — Presenta behaviour (ported from the verified fixture) plus the site's own small helpers.
(() => {
  const d = document, html = d.documentElement;
  // Smooth scroll: Framer University "Smooth Scroll" = new Lenis({duration: 1})
  let lenis = null;
  try { if (window.Lenis) { lenis = new Lenis({ duration: 1 }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); } } catch (e) {}
  // Hero photo appear starts on the first frames (Framer starts it at hydration, not on image load)
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('loaded')));

  // Nav scroll variant at 32px
  const nav = d.getElementById('nav'), burger = d.getElementById('burger');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 32);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const setMenu = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); if (lenis) open ? lenis.stop() : lenis.start(); };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false); });
  nav.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // Card appear: opacity 0 / y20 -> 1 / 0, spring 1.2s, delay 0.1s x index on the card only; image scale 1.1 -> 1 with no delay
  const cards = [...d.querySelectorAll('.card')];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const i = +(e.target.dataset.i || 0); e.target.style.transitionDelay = (i * 0.1) + 's'; e.target.classList.add('in'); io.unobserve(e.target); }), { threshold: 0 });
    cards.forEach(c => io.observe(c));
  } else cards.forEach(c => c.classList.add('in'));

  // Footer CTA: heading drop (FLIP with the .5s spring) + Scramble Appear of the phone number
  const scr = d.getElementById('scr'), cta = d.getElementById('cta');
  if (scr && cta) {
    const TEXT = scr.dataset.text, CH = '0123456789()-', N = 10, S = 0.2 + (85 - 1) / 99 * (0.002 - 0.2);
    const lerp = (g, a, b) => a + g * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(v, b));
    let rnd = '', tick = null, raf = null;
    const gen = () => { let o = '', last = ''; for (const c of TEXT) { let x; if (c === ' ') { o += ' '; continue; } do { x = CH[Math.floor(Math.random() * CH.length)]; } while (x === last); o += x; last = x; } return o; };
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const render = g => { const L = TEXT.length, e = Math.floor(clamp(lerp(g, -N, L), 0, L)), t = Math.floor(clamp(lerp(g, 0, L + N), 0, L)); scr.innerHTML = esc(TEXT.slice(0, e)) + esc(rnd.slice(e, t)) + '<span class="h">' + esc(TEXT.slice(t)) + '</span>'; };
    const stop = () => { clearInterval(tick); cancelAnimationFrame(raf); render(0); };
    const play = () => { stop(); rnd = gen(); const dur = S * (TEXT.length + N) * 1000, t0 = performance.now() + 20; tick = setInterval(() => { rnd = gen(); }, S * 1000);
      const step = now => { const g = clamp((now - t0) / dur, 0, 1); render(g); if (g < 1) raf = requestAnimationFrame(step); else clearInterval(tick); }; raf = requestAnimationFrame(step); };
    render(0);
    const mobile = matchMedia('(max-width:809px)'), head = cta.querySelector('.head'), clip = cta.querySelector('.clip');
    // a page's closing line must fit the two-line window: step the size down until it does
    const fit = () => { if (mobile.matches) return; head.style.fontSize = head.style.lineHeight = ''; let f = parseFloat(getComputedStyle(head).fontSize); while (head.scrollHeight > clip.clientHeight + 1 && f > 32) { f -= 4; head.style.fontSize = head.style.lineHeight = f + 'px'; } };
    fit(); addEventListener('resize', fit); if (d.fonts) d.fonts.ready.then(fit);
    const SPRING = getComputedStyle(html).getPropertyValue('--spring5').trim(); let headAnim = null;
    const setHover = on => { const y0 = head.getBoundingClientRect().top; if (headAnim) headAnim.cancel(); cta.classList.toggle('hover', on);
      const dy = y0 - head.getBoundingClientRect().top; if (Math.abs(dy) > .5) { try { headAnim = head.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 500, easing: SPRING || 'ease-out' }); } catch (e) { headAnim = head.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 500, easing: 'ease-out' }); } } };
    cta.addEventListener('mouseenter', () => { if (mobile.matches) return; setHover(true); play(); });
    cta.addEventListener('mouseleave', () => { if (mobile.matches) return; setHover(false); stop(); });
    cta.addEventListener('focus', () => { if (mobile.matches) return; setHover(true); play(); });
    cta.addEventListener('blur', () => { if (mobile.matches) return; setHover(false); stop(); });
    // phone variant: the number is always shown and replays each time it enters view
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (!mobile.matches) return; if (e.isIntersecting) play(); }), { threshold: 0 }).observe(scr);
    if (mobile.matches) render(1);
  }

  // Gallery: one kind open at a time; "Show all N jobs"
  const picker = d.querySelector('.picker');
  if (picker) {
    const tabs = [...picker.querySelectorAll('button')], kinds = [...d.querySelectorAll('.kind')];
    const show = id => { tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.k === id)); kinds.forEach(k => { k.hidden = k.id !== id; });
      d.querySelectorAll(`#${id} .card`).forEach(c => c.classList.add('in')); };
    tabs.forEach(t => t.addEventListener('click', () => { show(t.dataset.k); history.replaceState(null, '', '#' + t.dataset.k); }));
    const h = location.hash.slice(1); if (h && tabs.some(t => t.dataset.k === h)) show(h);
    d.querySelectorAll('.showall').forEach(b => b.addEventListener('click', () => b.closest('.kind').classList.add('all')));
  }

  // Back to the same spot: remember scroll per page; detail pages opened from a list show a Back link
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  const KEY = 'acm-y:' + location.pathname;
  addEventListener('pagehide', () => { try { sessionStorage.setItem(KEY, String(scrollY)); } catch (e) {} });
  const nt = (performance.getEntriesByType('navigation')[0] || {}).type;
  if (nt === 'back_forward') { const y = +(sessionStorage.getItem(KEY) || 0); if (y) { const go = () => { lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }; go(); addEventListener('load', go); } }
  d.querySelectorAll('[data-list] a[href^="/"], [data-list] a[href^="' + (d.body.dataset.base || '/') + '"]').forEach(a => a.addEventListener('click', () => { try { sessionStorage.setItem('acm-from', location.pathname); } catch (e) {} }));
  const back = d.querySelector('.back');
  if (back) { let from = ''; try { from = sessionStorage.getItem('acm-from') || ''; } catch (e) {}
    const ref = d.referrer ? new URL(d.referrer) : null;
    if (from && ref && ref.origin === location.origin && ref.pathname === from) { back.hidden = false; back.addEventListener('click', e => { e.preventDefault(); history.back(); }); } }

  // Prefetch inner pages on hover or touch
  const seen = new Set();
  const pre = e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin || seen.has(a.pathname) || a.pathname === location.pathname) return; seen.add(a.pathname); const l = d.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; d.head.appendChild(l); };
  d.addEventListener('pointerover', pre, { passive: true }); d.addEventListener('touchstart', pre, { passive: true });

  // Contact form: no server yet, so it opens a text message to the office with the details filled in
  const form = d.getElementById('reqForm');
  if (form) form.addEventListener('submit', e => { e.preventDefault(); const st = form.querySelector('.status'); const v = n => (form.elements[n].value || '').trim();
    if (!v('name') || !v('phone')) { st.textContent = 'Please add your name and phone number.'; return; }
    const body = `Hi, this is ${v('name')} (${v('phone')}). ${v('message')}`.trim();
    st.textContent = 'Opening a text to the office with your details. Press send to deliver it.';
    location.href = form.dataset.sms + '?&body=' + encodeURIComponent(body); });
})();
