/* whiteprints — admin do site */
(function () {
  'use strict';
  var CFG = window.WP_CONFIG || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var diag = !window.supabase ? 'A biblioteca do Supabase (vendor/supabase.js) não carregou. Confirme que a pasta «vendor» foi enviada para o GitHub.'
    : !CFG._configCarregado ? 'O ficheiro js/config.js não foi encontrado ou tem um erro de escrita (aspas ou vírgulas). Confirme que está em js/config.js.'
    : !CFG.supabaseUrl ? 'O js/config.js não tem o Project URL (https://xxxx.supabase.co).'
    : !/^https:\/\/.+/.test(CFG.supabaseUrl) ? 'O Project URL no js/config.js tem de começar por https:// — está: ' + CFG.supabaseUrl
    : !CFG.supabaseAnonKey ? 'O js/config.js não tem a chave anon / publishable.' : '';
  if (diag) { $('#diag').textContent = diag + ' Se acabou de alterar o ficheiro, espere 2 minutos e recarregue com ⌘⇧R.'; $('#ecra-config').hidden = false; return; }
  var supa = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { db: { schema: 'site' } });   // o site vive no esquema «site»
  var BUCKET = 'site';
  function urlPub(path) { return supa.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; }

  /* ---------- mensagens ---------- */
  var tEstado;
  function estado(msg, tipo) {
    var el = $('#estado'); el.textContent = msg; el.className = 'estado ' + (tipo || ''); el.hidden = false;
    clearTimeout(tEstado); tEstado = setTimeout(function () { el.hidden = true; }, tipo === 'mau' ? 7000 : 2600);
  }
  function falhou(err) {
    console.error(err);
    var m = err && err.message ? err.message : String(err);
    if (/schema must be one of|PGRST106|Invalid schema/i.test(m + (err && err.code || '')))
      m = 'falta ativar o esquema «site» no Supabase (Integrations → Data API → Settings → Exposed schemas → acrescentar site).';
    else if (/permission denied/i.test(m)) m = 'sem permissão na base de dados — corram outra vez o supabase_site.sql no Supabase. (' + m + ')';
    estado('Algo correu mal: ' + m, 'mau');
  }

  /* ---------- sessão ---------- */
  function mostrar(sessao) {
    $('#ecra-login').hidden = !!sessao; $('#app').hidden = !sessao;
    if (sessao) { $('#quem').textContent = sessao.user.email; iniciar(); }
  }
  supa.auth.getSession().then(function (r) { mostrar(r.data.session); });
  supa.auth.onAuthStateChange(function (ev, sessao) { if (ev === 'SIGNED_OUT') mostrar(null); });
  $('#form-login').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target.elements; $('#login-erro').hidden = true;
    supa.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value }).then(function (r) {
      if (r.error) { $('#login-erro').textContent = 'Email ou palavra-passe incorretos.'; $('#login-erro').hidden = false; return; }
      mostrar(r.data.session);
    });
  });
  $('#sair').addEventListener('click', function () { supa.auth.signOut(); });

  /* ---------- separadores ---------- */
  $$('.tab').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      $$('[data-painel]').forEach(function (p) { p.hidden = p.getAttribute('data-painel') !== b.getAttribute('data-tab'); });
      if (b.getAttribute('data-tab') === 'pedidos') carregarPedidos();
    });
  });

  var iniciado = false;
  function iniciar() {
    if (iniciado) return; iniciado = true;
    carregarTrabalhos(); carregarTextos(); contarPedidos();
  }

  /* ---------- imagens: reduzir antes de enviar ---------- */
  function lerImagem(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Não consegui abrir «' + file.name + '». Use JPG, PNG ou WebP.')); };
      img.src = url;
    });
  }
  function reduzir(file, max, recorte) {
    return lerImagem(file).then(function (img) {
      var w = img.naturalWidth, h = img.naturalHeight, sx = 0, sy = 0, sw = w, sh = h, cw, ch;
      if (recorte) { /* recorte exato (ex.: 1200×630) */
        cw = recorte[0]; ch = recorte[1];
        var r = cw / ch; if (w / h > r) { sw = h * r; sx = (w - sw) / 2; } else { sh = w / r; sy = (h - sh) / 2; }
      } else { var k = Math.min(1, max / Math.max(w, h)); cw = Math.round(w * k); ch = Math.round(h * k); }
      var c = document.createElement('canvas'); c.width = cw; c.height = ch;
      c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
      return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.86); });
    });
  }
  function nomeUnico(pasta) { return pasta + '/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.jpg'; }
  function enviar(blob, pasta) {
    var path = nomeUnico(pasta);
    return supa.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
      .then(function (r) { if (r.error) throw r.error; return path; });
  }

  /* ---------- trabalhos ---------- */
  var trabalhos = [];
  function carregarTrabalhos() {
    return supa.from('site_trabalhos').select('*').order('ordem', { ascending: true }).order('criado_em', { ascending: true }).then(function (r) {
      if (r.error) return falhou(r.error);
      trabalhos = r.data || [];
      var mudar = [];
      trabalhos.forEach(function (t, i) { if (t.ordem !== i + 1) { t.ordem = i + 1; mudar.push(t); } });
      Promise.all(mudar.map(function (t) { return supa.from('site_trabalhos').update({ ordem: t.ordem }).eq('id', t.id); }));
      desenharTrabalhos();
    });
  }
  function desenharTrabalhos() {
    var el = $('#lista-trab');
    if (!trabalhos.length) { el.innerHTML = '<p class="vazio">Ainda não há trabalhos. Enquanto não houver, o site mostra os seis exemplos do design.</p>'; return; }
    el.innerHTML = trabalhos.map(function (t, i) {
      return '<div class="linha' + (t.visivel ? '' : ' esc') + '" data-id="' + t.id + '">' +
        '<label title="Trocar imagem">' + (t.imagem ? '<img class="mini" src="' + esc(urlPub(t.imagem)) + '" alt="">' : '<div class="mini"></div>') + '<input type="file" accept="image/*" hidden data-acao="trocar"></label>' +
        '<input type="text" value="' + esc(t.titulo) + '" placeholder="Título (ex.: CannaBica)" data-campo="titulo" aria-label="Título">' +
        '<input type="text" value="' + esc(t.categoria) + '" placeholder="Descrição curta (ex.: peça de balcão)" data-campo="categoria" aria-label="Descrição curta">' +
        '<label class="vis"><input type="checkbox" data-campo="visivel"' + (t.visivel ? ' checked' : '') + '> visível</label>' +
        '<div class="acoes">' +
        '<button type="button" class="btn btn-peq" data-acao="cima"' + (i === 0 ? ' disabled' : '') + ' aria-label="Subir">↑</button>' +
        '<button type="button" class="btn btn-peq" data-acao="baixo"' + (i === trabalhos.length - 1 ? ' disabled' : '') + ' aria-label="Descer">↓</button>' +
        '<button type="button" class="btn btn-peq" data-acao="img">Trocar imagem</button>' +
        '<button type="button" class="btn btn-peq btn-red" data-acao="apagar">Apagar</button>' +
        '</div></div>';
    }).join('');
  }
  function porId(id) { for (var i = 0; i < trabalhos.length; i++) if (trabalhos[i].id === id) return i; return -1; }
  $('#lista-trab').addEventListener('change', function (e) {
    var linha = e.target.closest('.linha'); if (!linha) return;
    var i = porId(linha.getAttribute('data-id')), t = trabalhos[i], campo = e.target.getAttribute('data-campo');
    if (e.target.getAttribute('data-acao') === 'trocar') return trocarImagem(t, e.target.files[0]);
    if (!campo) return;
    var val = campo === 'visivel' ? e.target.checked : e.target.value.trim();
    var up = {}; up[campo] = val;
    supa.from('site_trabalhos').update(up).eq('id', t.id).then(function (r) {
      if (r.error) return falhou(r.error);
      t[campo] = val; if (campo === 'visivel') linha.classList.toggle('esc', !val);
      estado('Guardado.', 'ok');
    });
  });
  $('#lista-trab').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-acao]'); if (!b) return;
    var linha = b.closest('.linha'), i = porId(linha.getAttribute('data-id')), t = trabalhos[i], a = b.getAttribute('data-acao');
    if (a === 'img') return linha.querySelector('input[data-acao=trocar]').click();
    if (a === 'cima' || a === 'baixo') {
      var j = a === 'cima' ? i - 1 : i + 1, o = trabalhos[j]; if (!o) return;
      var x = t.ordem; t.ordem = o.ordem; o.ordem = x;
      trabalhos[i] = o; trabalhos[j] = t; desenharTrabalhos();
      Promise.all([supa.from('site_trabalhos').update({ ordem: t.ordem }).eq('id', t.id), supa.from('site_trabalhos').update({ ordem: o.ordem }).eq('id', o.id)])
        .then(function (rs) { var er = rs.filter(function (r) { return r.error; })[0]; if (er) falhou(er.error); else estado('Ordem guardada.', 'ok'); });
      return;
    }
    if (a === 'apagar') {
      if (!confirm('Apagar «' + (t.titulo || 'sem título') + '» do site? A imagem também é apagada e não dá para desfazer.')) return;
      supa.from('site_trabalhos').delete().eq('id', t.id).then(function (r) {
        if (r.error) return falhou(r.error);
        if (t.imagem) supa.storage.from(BUCKET).remove([t.imagem]);
        trabalhos.splice(i, 1); desenharTrabalhos(); estado('Apagado.', 'ok');
      });
    }
  });
  function trocarImagem(t, file) {
    if (!file) return; estado('A enviar a imagem…');
    var antiga = t.imagem;
    reduzir(file, 2000).then(function (blob) { return enviar(blob, 'trabalhos'); }).then(function (path) {
      return supa.from('site_trabalhos').update({ imagem: path }).eq('id', t.id).then(function (r) {
        if (r.error) throw r.error;
        t.imagem = path; if (antiga) supa.storage.from(BUCKET).remove([antiga]);
        desenharTrabalhos(); estado('Imagem trocada.', 'ok');
      });
    }).catch(falhou);
  }
  function adicionar(files) {
    files = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name); });
    if (!files.length) return;
    var ordem = trabalhos.reduce(function (m, t) { return Math.max(m, t.ordem || 0); }, 0);
    var feitos = 0; estado('A enviar ' + files.length + (files.length > 1 ? ' imagens…' : ' imagem…'));
    files.reduce(function (p, f) {
      return p.then(function () {
        return reduzir(f, 2000).then(function (blob) { return enviar(blob, 'trabalhos'); }).then(function (path) {
          var titulo = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
          return supa.from('site_trabalhos').insert({ titulo: titulo, categoria: '', imagem: path, ordem: ++ordem, visivel: true }).select().single();
        }).then(function (r) { if (r.error) throw r.error; trabalhos.push(r.data); feitos++; desenharTrabalhos(); });
      });
    }, Promise.resolve()).then(function () { estado(feitos + (feitos > 1 ? ' trabalhos adicionados. Escreva os títulos.' : ' trabalho adicionado. Escreva o título.'), 'ok'); }).catch(falhou);
  }
  $('#novos').addEventListener('change', function (e) { adicionar(e.target.files); e.target.value = ''; });
  var zona = $('#zona');
  ['dragenter', 'dragover'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('sobre'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove('sobre'); }); });
  zona.addEventListener('drop', function (e) { adicionar(e.dataTransfer.files); });

  /* ---------- textos e SEO ---------- */
  var guardados = {};
  function carregarTextos() {
    return supa.from('site_textos').select('chave,valor').then(function (r) {
      if (r.error) return falhou(r.error);
      guardados = {}; (r.data || []).forEach(function (x) { guardados[x.chave] = x.valor; });
      desenharCampos('#form-textos', window.WP_TEXTOS || [], true);
      desenharCampos('#form-seo', window.WP_SEO || [], false);
      previa();
    });
  }
  function valorDe(c) { var v = guardados[c.key]; return v === undefined || v === null || v === '' ? c.def : v; }
  function campoHtml(c) {
    var v = valorDe(c), largo = c.tipo === 'texto' || c.tipo === 'lista' || c.tipo === 'imagem';
    var ctl;
    if (c.tipo === 'imagem') {
      var src = /^https?:/.test(v) ? v : (v ? '../' + v.replace(/^\//, '') : '');
      ctl = '<div class="img-seo"><img src="' + esc(src) + '" alt=""><label class="btn">Escolher imagem<input type="file" accept="image/*" hidden data-img="' + c.key + '"></label></div><input type="hidden" data-key="' + c.key + '" value="' + esc(v) + '">';
    } else if (c.tipo === 'texto') ctl = '<textarea data-key="' + c.key + '" rows="3"' + (c.max ? ' data-max="' + c.max + '"' : '') + '>' + esc(v) + '</textarea>';
    else ctl = '<input type="text" data-key="' + c.key + '" value="' + esc(v) + '"' + (c.max ? ' data-max="' + c.max + '"' : '') + '>';
    return '<label class="campo' + (largo ? ' largo' : '') + '">' + esc(c.label) + ctl + (c.max ? '<span class="conta"></span>' : '') + '</label>';
  }
  function desenharCampos(sel, lista, agrupar) {
    var el = $(sel), html = '', grupos = {};
    if (agrupar) {
      lista.forEach(function (c) { (grupos[c.grupo] = grupos[c.grupo] || []).push(c); });
      Object.keys(grupos).forEach(function (g) { html += '<div class="grupo"><h2>' + esc(g) + '</h2><div class="grade">' + grupos[g].map(campoHtml).join('') + '</div></div>'; });
    } else html = '<div class="grupo"><div class="grade">' + lista.map(campoHtml).join('') + '</div></div>';
    el.innerHTML = html; $$('[data-max]', el).forEach(contar);
  }
  function contar(inp) {
    var lab = inp.closest('.campo'), c = lab && lab.querySelector('.conta'); if (!c) return;
    var n = inp.value.length, m = +inp.getAttribute('data-max'); c.textContent = n + ' / ' + m; c.classList.toggle('excede', n > m);
  }
  function previa() {
    var t = $('#form-seo [data-key=seo_titulo]'), d = $('#form-seo [data-key=seo_descricao]');
    $('#pv-tit').textContent = t ? t.value : ''; $('#pv-desc').textContent = d ? d.value : '';
  }
  ['#form-textos', '#form-seo'].forEach(function (sel) {
    $(sel).addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-key'); if (!k) return;
      e.target.closest('.campo').classList.add('mudou');
      if (e.target.hasAttribute('data-max')) contar(e.target);
      if (sel === '#form-seo') previa();
    });
    $(sel).addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-img'); if (!k || !e.target.files[0]) return;
      estado('A preparar a imagem de partilha (1200 × 630)…');
      reduzir(e.target.files[0], 0, [1200, 630]).then(function (b) { return enviar(b, 'seo'); }).then(function (path) {
        var url = urlPub(path), lab = e.target.closest('.campo');
        lab.querySelector('img').src = url; var h = lab.querySelector('[data-key=' + k + ']'); h.value = url;
        lab.classList.add('mudou'); estado('Imagem pronta — carregue em «Guardar».', 'ok');
      }).catch(falhou);
    });
  });
  $$('[data-guardar]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sel = b.getAttribute('data-guardar') === 'seo' ? '#form-seo' : '#form-textos';
      var linhas = $$('.mudou [data-key]', $(sel)).map(function (inp) { return { chave: inp.getAttribute('data-key'), valor: inp.value.trim() }; });
      if (!linhas.length) return estado('Não há alterações para guardar.');
      supa.from('site_textos').upsert(linhas, { onConflict: 'chave' }).then(function (r) {
        if (r.error) return falhou(r.error);
        linhas.forEach(function (l) { guardados[l.chave] = l.valor; });
        $$('.mudou', $(sel)).forEach(function (x) { x.classList.remove('mudou'); });
        estado(linhas.length + (linhas.length > 1 ? ' alterações guardadas.' : ' alteração guardada.') + ' Já estão no site.', 'ok');
      });
    });
  });

  /* ---------- pedidos ---------- */
  function contarPedidos() {
    supa.from('site_pedidos').select('id', { count: 'exact', head: true }).eq('visto', false).then(function (r) {
      var b = $('#badge'); if (r.error || !r.count) { b.hidden = true; return; } b.textContent = r.count; b.hidden = false;
    });
  }
  function dataPt(s) { if (!s) return ''; var d = new Date(s); return d.toLocaleDateString('pt-PT') + (s.length > 10 ? ' ' + d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : ''); }
  function carregarPedidos() {
    supa.from('site_pedidos').select('*').order('criado_em', { ascending: false }).limit(200).then(function (r) {
      if (r.error) return falhou(r.error);
      var L = r.data || [], el = $('#lista-ped');
      if (!L.length) { el.innerHTML = '<p class="vazio">Ainda não chegaram pedidos pelo site.</p>'; return; }
      el.innerHTML = L.map(function (p) {
        var tel = (p.telefone || '').replace(/[^\d+]/g, '');
        return '<div class="ped' + (p.visto ? '' : ' novo') + '" data-id="' + p.id + '"><div>' +
          '<h3>' + esc(p.email) + ' · <a href="tel:' + esc(tel) + '">' + esc(p.telefone) + '</a>' + (p.whatsapp ? ' · <a href="https://wa.me/' + esc(tel.replace('+', '')) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '</h3>' +
          '<p class="det">' + esc(p.detalhes) + '</p>' +
          '<p>Recebido ' + dataPt(p.criado_em) + (p.prazo ? ' · prazo pretendido ' + dataPt(p.prazo) : '') + (p.precisa_design ? ' · precisa de design' : '') + '</p></div>' +
          '<div class="acoes">' + (p.visto ? '' : '<button type="button" class="btn btn-peq" data-p="visto">Marcar como visto</button>') +
          '<a class="btn btn-peq" href="mailto:' + esc(p.email) + '?subject=' + encodeURIComponent('Orçamento whiteprints') + '">Responder</a>' +
          '<button type="button" class="btn btn-peq btn-red" data-p="apagar">Apagar</button></div></div>';
      }).join('');
      contarPedidos();
    });
  }
  $('#recarregar').addEventListener('click', carregarPedidos);
  $('#lista-ped').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return;
    var id = b.closest('.ped').getAttribute('data-id'), a = b.getAttribute('data-p');
    if (a === 'apagar' && !confirm('Apagar este pedido? Não dá para desfazer.')) return;
    var q = a === 'apagar' ? supa.from('site_pedidos').delete().eq('id', id) : supa.from('site_pedidos').update({ visto: true }).eq('id', id);
    q.then(function (r) { if (r.error) return falhou(r.error); carregarPedidos(); });
  });
})();
