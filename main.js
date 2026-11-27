(() => {
  'use strict';

  /* ---- Ayarlar ---- */
  const WA_NUMBER = '905394990881';          // WhatsApp sipariş hattı (ülke kodu ile, boşluksuz)
  const FOUNDED = 2011;                       // 2011 ilk yıl sayılır → 2026 = 16. yıl
  const LANGS = ['tr', 'en', 'ar'];

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const yil = new Date().getFullYear() - FOUNDED + 1;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  // Netlify ücretsiz planı sağ alta "Powered by Netlify" etiketi ekliyor; mobil düğmeler onun üstüne çıksın
  if (/\.netlify\.app$/.test(location.hostname)) root.classList.add('on-netlify');

  document.querySelectorAll('.yil').forEach(el => { el.textContent = String(yil); });
  document.querySelectorAll('.this-year').forEach(el => { el.textContent = String(new Date().getFullYear()); });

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
  const t = (k) => String(dict()[k] ?? TR[k] ?? k).replace('{yil}', yil);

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
    renderCart();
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
     WHATSAPP BAĞLANTILARI
     ========================================================= */
  const waLink = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  const WA_HELLO = "Merhaba, Lezzetçi Orhan Usta'dan sipariş vermek istiyorum.";
  $$('[data-wa]').forEach(a => { a.href = waLink(WA_HELLO); });

  /* =========================================================
     KAYAN ŞERİT — kesintisiz döngü için içeriği bir kez kopyala
     ========================================================= */
  const track = $('.marquee-track');
  if (track) {
    const g = $('.marquee-group', track);
    const copy = g.cloneNode(true);
    track.appendChild(copy);
  }

  /* =========================================================
     DÖNEN DÖNER
     Fotoğraftan alınan yüzey dokusu yatayda kaydırılır; kenar gölgesi
     silindir hissi verir. Üzerine gelince yavaşlar, düğmeyle durur.
     ========================================================= */
  const body = $('.spit-body');
  const spit = $('.spit');
  const spinBtn = $('.spin-toggle');
  const TEX_W = 210, TEX_H = 840;            // doner-doku.webp boyutu
  const SECONDS_PER_TURN = 22;               // bir tam tur süresi
  let spin = null;
  let paused = reduceMotion;
  let rateRaf = 0;

  function buildSpin() {
    if (!body || typeof body.animate !== 'function') return;
    const h = body.clientHeight, w = body.clientWidth;
    if (!h || !w) return;
    const tile = TEX_W * h / TEX_H;           // ekrandaki doku genişliği
    const circumference = Math.PI * w;        // bir tur ≈ çevre
    const msPerTile = (tile / circumference) * SECONDS_PER_TURN * 1000;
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

  /* =========================================================
     SEPET → WHATSAPP
     ========================================================= */
  const KEY = { 'ayran-k': 'item_ayrank', 'ayran-b': 'item_ayranb' };
  const catalog = {};
  cards.forEach(card => {
    const id = card.dataset.id;
    const price = card.dataset.price ? Number(card.dataset.price) : null;
    catalog[id] = { key: KEY[id] || `item_${id}`, price };
  });

  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('lou-cart') || '{}') || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(id => { if (!catalog[id] || !(cart[id] > 0)) delete cart[id]; });

  const fab = $('.cart-fab');
  const dlg = $('.cart');
  const list = $('.cart-list');
  const empty = $('.cart-empty');
  const sum = $('.cart-sum');
  const send = $('.cart-send');
  const branchSel = $('.cart-branch-select');
  const toast = $('.toast');
  const fmt = (n) => `${n} ₺`;

  function save() { try { localStorage.setItem('lou-cart', JSON.stringify(cart)); } catch (e) {} }

  function message() {
    const lines = ["Merhaba, Lezzetçi Orhan Usta'dan sipariş vermek istiyorum.", `Şube: ${branchSel ? branchSel.value : ''}`, ''];
    let total = 0, hasAsk = false;
    Object.entries(cart).forEach(([id, q]) => {
      const it = catalog[id];
      const name = TR[it.key] || id;
      if (it.price != null) { total += it.price * q; lines.push(`${q} x ${name} (${fmt(it.price * q)})`); }
      else { hasAsk = true; lines.push(`${q} x ${name} (fiyatını sormak istiyorum)`); }
    });
    lines.push('', `Toplam: ${fmt(total)}${hasAsk ? ' + fiyatı sorulacak ürünler' : ''}`);
    return lines.join('\n');
  }

  function renderCart() {
    if (!list) return;
    const ids = Object.keys(cart);
    const count = ids.reduce((a, id) => a + cart[id], 0);
    let total = 0;
    list.innerHTML = '';
    ids.forEach(id => {
      const it = catalog[id], q = cart[id];
      if (it.price != null) total += it.price * q;
      const li = document.createElement('li');
      li.className = 'cart-item';
      li.innerHTML = `
        <span class="cart-item-name"></span>
        <span class="cart-item-price"></span>
        <span class="qty">
          <button type="button" data-q="-1"><svg class="ico" aria-hidden="true"><use href="#i-minus"/></svg></button>
          <output></output>
          <button type="button" data-q="1"><svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg></button>
        </span>`;
      $('.cart-item-name', li).textContent = t(it.key);
      $('.cart-item-price', li).textContent = it.price != null ? fmt(it.price * q) : t('askPrice');
      $('output', li).textContent = String(q);
      const [dec, inc] = $$('button', li);
      dec.setAttribute('aria-label', `${t('dec')}: ${t(it.key)}`);
      inc.setAttribute('aria-label', `${t('inc')}: ${t(it.key)}`);
      dec.addEventListener('click', () => change(id, -1));
      inc.addEventListener('click', () => change(id, 1));
      list.appendChild(li);
    });
    empty.hidden = ids.length > 0;
    sum.textContent = fmt(total);
    $('.cart-count', fab).textContent = String(count);
    fab.hidden = count === 0;
    if (ids.length) { send.href = waLink(message()); send.removeAttribute('aria-disabled'); }
    else { send.href = waLink(WA_HELLO); send.setAttribute('aria-disabled', 'true'); }
  }

  function change(id, d) {
    cart[id] = (cart[id] || 0) + d;
    if (cart[id] <= 0) delete cart[id];
    save(); renderCart();
    if (!Object.keys(cart).length && dlg.open) dlg.close();
  }

  let toastT;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  $$('[data-add]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.dataset.add;
    if (!catalog[id]) return;
    change(id, 1);
    showToast(`${t('added')}: ${t(catalog[id].key)}`);
    fab.classList.remove('bump'); void fab.offsetWidth; fab.classList.add('bump');
  }));

  if (fab && dlg) {
    fab.addEventListener('click', () => dlg.showModal());
    $('.cart-close', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    branchSel && branchSel.addEventListener('change', renderCart);
  }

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
