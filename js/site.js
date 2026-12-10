/* whiteprints.pt — interações do site */
(function () {
  'use strict';
  var CFG = window.WP_CONFIG || {};
  var temSupa = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  var reduz = false; /* os efeitos funcionam sempre, mesmo com «Reduzir movimento» ligado no sistema */
  var rato = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- palavra que se escreve e apaga ---------- */
  var palavras = ['cartões', 'lonas', 't-shirts', 'montras', 'menus', 'a tua marca'];
  var tws = $$('.tw');
  (function escrever() {
    var wi = 0, n = 0, apagar = false;
    function passo() {
      var w = palavras[wi % palavras.length] || '';
      var espera = 85;
      if (!apagar) {
        if (n < w.length) n++; else { apagar = true; espera = 1400; }
      } else if (n > 0) n--; else { apagar = false; wi = (wi + 1) % palavras.length; espera = 300; }
      var t = w.slice(0, n);
      for (var i = 0; i < tws.length; i++) tws[i].textContent = t;
      setTimeout(passo, espera);
    }
    for (var i = 0; i < tws.length; i++) tws[i].textContent = '';
    setTimeout(passo, 500);
  })();

  /* ---------- mira, linhas-guia e desvio de registo ---------- */
  var hero = $('.hero'), titulo = $('.hero-titulo'), guias = $('.guias');
  var gv = $('.guia-v'), gh = $('.guia-h'), gx = $('.guia-x'), gy = $('.guia-y');
  var mira = $('.mira');
  var mexeu = false, heroVisivel = true;

  function desvio(x, y, w, h) {
    var k = Math.min(1, w / 900), dx = (x - w / 2) / w * 44 * k, dy = (y - h * 0.55) / h * 30 * k;
    var st = titulo.style;
    st.setProperty('--ax', dx.toFixed(1) + 'px'); st.setProperty('--ay', dy.toFixed(1) + 'px');
    st.setProperty('--bx', (-dx).toFixed(1) + 'px'); st.setProperty('--by', (-dy * 0.6).toFixed(1) + 'px');
    st.setProperty('--cx', (dx * 0.5).toFixed(1) + 'px'); st.setProperty('--cy', (-dy).toFixed(1) + 'px');
  }
  function guiasEm(x, y) {
    gv.style.transform = 'translateX(' + x + 'px)';
    gh.style.transform = 'translateY(' + y + 'px)';
    gx.style.left = x + 'px'; gy.style.top = y + 'px';
    gx.textContent = 'x ' + String(Math.round(x / 3.78)).padStart(3, '0');
    gy.textContent = 'y ' + String(Math.round(y / 3.78)).padStart(3, '0');
  }
  function noHero(cx, cy) {
    var r = hero.getBoundingClientRect();
    var x = cx - r.left, y = cy - r.top;
    if (y >= 0 && y <= r.height) { guias.classList.add('on'); guiasEm(x, y); desvio(x, y, r.width, r.height); }
    else { guias.classList.remove('on'); desvio(r.width / 2, r.height * 0.55, r.width, r.height); }
  }

  if (rato) {
    document.documentElement.classList.add('mira-on');
    document.addEventListener('mousemove', function (e) {
      mexeu = true;
      mira.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
      var t = e.target && e.target.closest ? e.target.closest('a,button,label,.seta') : null;
      mira.classList.toggle('hot', !!t);
      noHero(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { mira.style.opacity = '0'; });
    document.addEventListener('mouseenter', function () { mira.style.opacity = ''; });
    document.addEventListener('mousedown', function (e) {
      var p = document.createElement('div');
      p.className = 'pulso'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
      document.body.appendChild(p);
      p.addEventListener('animationend', function () { p.remove(); });
    });
  } else {
    hero.addEventListener('touchmove', function (e) {
      mexeu = true; var t = e.touches[0]; if (t) noHero(t.clientX, t.clientY);
    }, { passive: true });
  }

  /* movimento automático até a pessoa mexer (e no telemóvel, sempre que não toca) */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { heroVisivel = en[0].isIntersecting; }).observe(hero);
  }
  if (!reduz) {
    var tt = 0;
    setInterval(function () {
      if (mexeu || !heroVisivel || document.hidden) return;
      tt += 0.045;
      var r = hero.getBoundingClientRect();
      var x = r.width / 2 + r.width * 0.3 * Math.sin(tt * 0.7), y = r.height * 0.5 + r.height * 0.2 * Math.sin(tt * 1.3);
      guias.classList.add('on'); guiasEm(x, y); desvio(x, y, r.width, r.height);
    }, 40);
    if (!rato) { var parado; hero.addEventListener('touchend', function () { clearTimeout(parado); parado = setTimeout(function () { mexeu = false; }, 2500); }); }
  }

  /* ---------- barra fixa ---------- */
  var barra = $('#topo-barra');
  function barraEstado() { barra.classList.toggle('solido', window.scrollY > 30); }
  window.addEventListener('scroll', barraEstado, { passive: true }); barraEstado();

  /* ---------- menu do telemóvel ---------- */
  var mb = $('.menu-btn'), mm = $('#menu-m');
  function menu(abrir) { mm.classList.toggle('aberto', abrir); mb.setAttribute('aria-expanded', abrir ? 'true' : 'false'); mb.textContent = abrir ? 'fechar' : 'menu'; }
  mb.addEventListener('click', function () { menu(!mm.classList.contains('aberto')); });

  /* ---------- scroll até à secção, com desvio ligeiro nas letras ---------- */
  var raf;
  function irPara(id) {
    var el = document.getElementById(id);
    var ini = window.scrollY, off = id === 'topo' ? 0 : (window.innerWidth <= 760 ? 64 : 72);
    var fim = el ? Math.max(0, el.getBoundingClientRect().top + ini - off) : 0;
    if (reduz) { window.scrollTo(0, fim); return; }
    var dur = Math.min(1700, 700 + Math.abs(fim - ini) * 0.35), t0 = performance.now();
    cancelAnimationFrame(raf);
    (function passo(now) {
      var p = Math.min(1, (now - t0) / dur);
      var k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, ini + (fim - ini) * k);
      var w = Math.sin(p * Math.PI), wx = w * 3, wy = w * 1.8;
      document.body.style.textShadow = w > 0.01 ?
        wx.toFixed(1) + 'px ' + wy.toFixed(1) + 'px 0 rgba(123,90,60,.7),' + (-wx).toFixed(1) + 'px ' + (wy * 0.4).toFixed(1) + 'px 0 rgba(94,93,89,.7),' + (wx * 0.4).toFixed(1) + 'px ' + (-wy).toFixed(1) + 'px 0 rgba(74,63,53,.7)' : '';
      if (p < 1) raf = requestAnimationFrame(passo); else { document.body.style.textShadow = ''; if (history.replaceState) history.replaceState(null, '', id === 'topo' ? location.pathname : '#' + id); }
    })(t0);
  }
  $$('a[data-scroll]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); menu(false); irPara(a.getAttribute('href').slice(1)); });
  });

  /* ---------- o que fazemos ---------- */
  var areas = $$('.area');
  areas.forEach(function (ar) {
    ar.querySelector('.area-btn').addEventListener('click', function () {
      var abrir = !ar.classList.contains('aberta');
      areas.forEach(function (o) { o.classList.remove('aberta'); o.querySelector('.area-btn').setAttribute('aria-expanded', 'false'); o.querySelector('.area-txt').hidden = true; });
      if (abrir) { ar.classList.add('aberta'); ar.querySelector('.area-btn').setAttribute('aria-expanded', 'true'); ar.querySelector('.area-txt').hidden = false; }
    });
  });

  /* ---------- trabalhos ---------- */
  var faixa = $('#faixa'), ti = $('#trab-i'), tn = $('#trab-n'), ant = $('#trab-ant'), seg = $('#trab-seg');
  function passoFaixa() { var c = faixa.querySelector('.trab'); return c ? c.getBoundingClientRect().width + 24 : 444; }
  function contador() {
    var n = faixa.querySelectorAll('.trab').length, i = Math.min(n, Math.round(faixa.scrollLeft / passoFaixa()) + 1);
    ti.textContent = String(i).padStart(2, '0'); tn.textContent = String(n).padStart(2, '0');
    ant.disabled = faixa.scrollLeft < 4; seg.disabled = faixa.scrollLeft + faixa.clientWidth >= faixa.scrollWidth - 4;
  }
  ant.addEventListener('click', function () { faixa.scrollBy({ left: -passoFaixa(), behavior: reduz ? 'auto' : 'smooth' }); });
  seg.addEventListener('click', function () { faixa.scrollBy({ left: passoFaixa(), behavior: reduz ? 'auto' : 'smooth' }); });
  faixa.addEventListener('scroll', function () { window.requestAnimationFrame(contador); }, { passive: true });
  window.addEventListener('resize', contador); contador();

  /* ---------- conteúdos do admin (Supabase) ---------- */
  function api(caminho) {
    return fetch(CFG.supabaseUrl + '/rest/v1/' + caminho, { headers: { apikey: CFG.supabaseAnonKey, Authorization: 'Bearer ' + CFG.supabaseAnonKey, 'Accept-Profile': 'site' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rico(s) { return esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>'); }
  function aplicarTextos(T) {
    $$('[data-t]').forEach(function (el) {
      var v = T[el.getAttribute('data-t')]; if (v === undefined || v === null || v === '') return;
      if (el.hasAttribute('data-rico')) el.innerHTML = rico(v); else el.textContent = v;
      var h = el.getAttribute('data-href');
      if (h === 'mailto') el.href = 'mailto:' + v.trim();
      if (h === 'tel') el.href = 'tel:' + v.replace(/[^\d+]/g, '');
    });
    $$('[data-link]').forEach(function (el) { var v = T[el.getAttribute('data-link')]; if (v) el.href = v; });
    if (T.hero_palavras) { var p = T.hero_palavras.split(',').map(function (x) { return x.trim(); }).filter(Boolean); if (p.length) palavras = p; }
    if (T.seo_titulo) document.title = T.seo_titulo;
    if (T.seo_descricao) { var m = $('meta[name=description]'); if (m) m.setAttribute('content', T.seo_descricao); }
    try {
      var ld = $('#ld-negocio'), d = JSON.parse(ld.textContent);
      if (T.contacto_email) d.email = T.contacto_email;
      if (T.contacto_telefone) d.telephone = T.contacto_telefone.replace(/\s/g, '');
      if (T.negocio_morada) d.address.streetAddress = T.negocio_morada;
      if (T.negocio_codpostal) d.address.postalCode = T.negocio_codpostal;
      if (T.negocio_localidade) d.address.addressLocality = T.negocio_localidade;
      if (T.negocio_zonas) d.areaServed = T.negocio_zonas.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      ld.textContent = JSON.stringify(d);
    } catch (e) {}
  }
  function aplicarTrabalhos(L) {
    if (!L || !L.length) return;
    faixa.innerHTML = L.map(function (t) {
      var url = t.imagem ? CFG.supabaseUrl + '/storage/v1/object/public/site/' + encodeURI(t.imagem) : '';
      var img = url ? '<img class="trab-img" src="' + esc(url) + '" alt="' + esc(t.titulo || '') + '" loading="lazy" decoding="async" width="420" height="525">' : '<div class="trab-img">' + esc(t.titulo || '') + '</div>';
      return '<figure class="trab">' + img + '<figcaption>' + esc(t.titulo || '') + (t.categoria ? ' <span>— ' + esc(t.categoria) + '</span>' : '') + '</figcaption></figure>';
    }).join('');
    faixa.scrollLeft = 0; contador();
  }
  if (temSupa) {
    api('site_textos?select=chave,valor').then(function (rows) {
      var T = {}; rows.forEach(function (r) { T[r.chave] = r.valor; }); aplicarTextos(T);
    }).catch(function () {});
    api('site_trabalhos?select=titulo,categoria,imagem&visivel=eq.true&order=ordem.asc,criado_em.asc').then(aplicarTrabalhos).catch(function () {});
  }


  /* ---------- janela do WhatsApp ---------- */
  (function () {
    var bt = $('.wa'), pn = $('#wa-painel'), fm = $('#wa-form');
    if (!bt || !pn || !fm) return;
    var ta = fm.msg;
    function abrir(sim) {
      pn.hidden = !sim; bt.setAttribute('aria-expanded', sim ? 'true' : 'false');
      if (sim && rato) setTimeout(function () { ta.focus(); }, 60);
    }
    function numero() {
      var n = ($('.wa-num').textContent || '').replace(/\D/g, '');
      if (n.length === 9) n = '351' + n;
      return n;
    }
    bt.addEventListener('click', function (e) { e.preventDefault(); abrir(pn.hidden); });
    $('.wa-fechar').addEventListener('click', function () { abrir(false); bt.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pn.hidden) { abrir(false); bt.focus(); } });
    document.addEventListener('click', function (e) { if (!pn.hidden && !pn.contains(e.target) && !bt.contains(e.target)) abrir(false); });
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && rato) { e.preventDefault(); fm.requestSubmit ? fm.requestSubmit() : fm.dispatchEvent(new Event('submit')); } });
    fm.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = numero(), t = ta.value.trim();
      var url = n ? 'https://wa.me/' + n + (t ? '?text=' + encodeURIComponent(t) : '') : bt.href;
      window.open(url, '_blank', 'noopener');
      ta.value = ''; ta.style.height = ''; abrir(false);
    });
  })();

  /* ---------- «Receber formulário» → a app cria o pedido e envia o link por email ---------- */
  var form = $('#form-pedido'), aviso = $('#form-aviso'), feito = $('#form-feito'), t0form = Date.now();
  function avisar(msg) { aviso.textContent = msg; aviso.hidden = !msg; }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); avisar('');
    var f = form.elements, nome = f.nome.value.trim(), em = f.email.value.trim();
    if (f.website.value) return;
    if (!nome) return avisar('Diz-nos o teu nome.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return avisar('Confirma o email.');
    if (Date.now() - t0form < 2000) return avisar('Tenta outra vez dentro de uns segundos.');
    if (!temSupa) return avisar('O formulário ainda não está ligado. Escreve-nos para info@whiteprints.pt.');
    var btn = form.querySelector('.enviar'), txt = btn.textContent; btn.disabled = true; btn.textContent = 'A enviar…';
    fetch(CFG.supabaseUrl + '/rest/v1/rpc/wp_site_request', {
      method: 'POST',
      headers: { apikey: CFG.supabaseAnonKey, Authorization: 'Bearer ' + CFG.supabaseAnonKey, 'Content-Type': 'application/json', 'Content-Profile': 'site', 'Accept-Profile': 'site' },
      body: JSON.stringify({ p_name: nome, p_email: em, p_website: f.website.value || null })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j && j.message ? j.message : ''); return j; });
    }).then(function (res) {
      $('#form-email').textContent = em;
      if (res && res.email_enviado === false) $('#form-msg').textContent = 'Recebemos o teu contacto. Enviamos-te o formulário por email muito em breve.';
      form.hidden = true; feito.hidden = false;
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = txt;
      var m = err && err.message ? err.message : 'Não foi possível enviar agora.';
      avisar(m + (/info@/.test(m) ? '' : ' Se continuar, escreve-nos para info@whiteprints.pt.'));
    });
  });
})();
