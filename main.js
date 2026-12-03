(() => {
  'use strict';

  /* ---- Ayarlar ---- */
  const FOUNDED = 2011;                 // 2011 ilk yıl sayılır → 2026 = 16. yıl
  const PRICE_DATE = '26.11.2026';      // Menü fiyatlarının son güncelleme tarihi (fiyat değişince bunu da güncelle)
  const LANGS = ['tr', 'en', 'ar'];

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const yil = new Date().getFullYear() - FOUNDED + 1;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  // Netlify ücretsiz planı sağ alta "Powered by Netlify" etiketi ekliyor; mobil çubuk onun üstüne çıksın
  if (/\.netlify\.app$/.test(location.hostname)) root.classList.add('on-netlify');

  $$('.yil').forEach(el => { el.textContent = String(yil); });
  $$('.this-year').forEach(el => { el.textContent = String(new Date().getFullYear()); });

  /* =========================================================
     DİL (TR / EN / AR)
     ========================================================= */
  const I18N = window.LOU_I18N || { tr: {}, en: {}, ar: {} };
  const TR = {};
  $$('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    if (!(k in TR)) TR[k] = el.textContent.trim();
  });
  $$('[data-i18n-attr]').forEach(el => {
    el.dataset.i18nAttr.split(';').forEach(pair => {
      const [attr, k] = pair.split(':');
      if (k && !(k in TR) && el.hasAttribute(attr)) TR[k] = el.getAttribute(attr);
    });
  });
  Object.assign(TR, I18N.tr || {});

  let lang = LANGS.includes(root.lang) ? root.lang : 'tr';
  const dict = () => (lang === 'tr' ? TR : Object.assign({}, TR, I18N[lang] || {}));
  const t = (k) => String(dict()[k] ?? TR[k] ?? k).replace('{yil}', yil).replace('{tarih}', PRICE_DATE);

  function applyLang(next) {
    lang = LANGS.includes(next) ? next : 'tr';
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-attr]').forEach(el => {
      el.dataset.i18nAttr.split(';').forEach(pair => {
        const [attr, k] = pair.split(':');
        if (k) el.setAttribute(attr, t(k));
      });
    });
    document.title = t('metaTitle');
    const md = $('meta[name="description"]');
    if (md) md.setAttribute('content', t('metaDesc'));
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    try { localStorage.setItem('lou-lang', lang); } catch (e) {}
    updateSpinLabel();
  }

  $$('.lang button').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));

  /* =========================================================
     ÜST BAR
     ========================================================= */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 30);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* =========================================================
     KAYAN ŞERİT — kesintisiz döngü için içeriği bir kez kopyala
     ========================================================= */
  const track = $('.marquee-track');
  if (track) track.appendChild($('.marquee-group', track).cloneNode(true));

  /* =========================================================
     DÖNEN DÖNER
     Fotoğraftan alınan yüzey dokusu yatayda kaydırılır; kenar gölgesi
     silindir hissi verir. Üzerine gelince yavaşlar, düğmeyle durur.
     ========================================================= */
  const body = $('.spit-body');
  const spit = $('.spit');
  const spinBtn = $('.spin-toggle');
  const TEX_W = 210, TEX_H = 840;       // doner-doku.webp boyutu
  const SECONDS_PER_TURN = 22;          // bir tam tur süresi
  let spin = null;
  let paused = reduceMotion;
  let rateRaf = 0;

  function buildSpin() {
    if (!body || typeof body.animate !== 'function') return;
    const h = body.clientHeight, w = body.clientWidth;
    if (!h || !w) return;
    const tile = TEX_W * h / TEX_H;
    const msPerTile = (tile / (Math.PI * w)) * SECONDS_PER_TURN * 1000;
    const keep = spin ? spin.playbackRate : 1;
    if (spin) spin.cancel();
    spin = body.animate(
      [{ backgroundPosition: '0px 0' }, { backgroundPosition: `${-tile}px 0` }],
      { duration: msPerTile, iterations: Infinity, easing: 'linear' }
    );
    spin.playbackRate = keep;
    if (paused) spin.pause();
  }

  function easeRate(target) {
    if (!spin) return;
    cancelAnimationFrame(rateRaf);
    const from = spin.playbackRate, start = performance.now(), dur = 450;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      spin.playbackRate = from + (target - from) * (1 - Math.pow(1 - p, 3));
      if (p < 1) rateRaf = requestAnimationFrame(step);
    };
    rateRaf = requestAnimationFrame(step);
  }

  function updateSpinLabel() {
    if (!spinBtn) return;
    spinBtn.setAttribute('aria-pressed', String(paused));
    spinBtn.setAttribute('aria-label', t(paused ? 'spinPlay' : 'spinPause'));
  }

  if (spit) {
    spit.addEventListener('pointerenter', () => easeRate(0.3));
    spit.addEventListener('pointerleave', () => easeRate(1));
  }
  if (spinBtn) {
    spinBtn.addEventListener('click', () => {
      paused = !paused;
      if (spin) paused ? spin.pause() : spin.play();
      updateSpinLabel();
    });
  }
  let rT;
  window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(buildSpin, 150); });

  /* =========================================================
     MENÜ FİLTRESİ
     ========================================================= */
  const chips = $$('.chip');
  const cards = $$('.menu-grid .card');
  chips.forEach(chip => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    cards.forEach(card => { card.hidden = !(f === 'all' || card.dataset.cat === f); });
  }));

  /* Eski sürümden kalan sepet kaydını temizle */
  try { localStorage.removeItem('lou-cart'); } catch (e) {}

  /* =========================================================
     KAYDIRINCA BELİREN BÖLÜMLER
     ========================================================= */
  const reveals = $$('[data-reveal]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    reveals.forEach(el => {
      const sibs = Array.from(el.parentElement.children).filter(c => c.hasAttribute('data-reveal'));
      el.style.setProperty('--d', `${Math.min(sibs.indexOf(el), 5) * 0.08}s`);
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-in'));
  }

  /* ---- Başlat ---- */
  applyLang(lang);
  if (document.readyState === 'complete') buildSpin();
  else window.addEventListener('load', buildSpin);
})();
