/* ============================================================
   comentarios.js — panel lateral de comentarios generales
   Súbelo junto a progreso-sync.js y agrega, antes de </body>:
       <script src="comentarios.js"></script>
   Los comentarios se muestran siempre como texto plano (textContent).
   ============================================================ */
(function () {
  'use strict';

  var FALLBACK_API = 'https://script.google.com/macros/s/AKfycbxEbbDW-MwWJQSorzOfWovtWb4YPGWaLp2XTMFgNPCuMI1qoTQZVgWh_W14qOJ8QoK3_g/exec';
  var MAX = 500;

  var CSS = `
.cm-panel,.cm-panel *{box-sizing:border-box}
.cm-panel{position:fixed;top:var(--topbar-h,58px);right:0;bottom:0;width:340px;max-width:92vw;display:flex;flex-direction:column;background:var(--surface,#13161d);color:var(--text,#e8eaf0);border-left:1px solid var(--border2,#ffffff2e);transform:translateX(100%);transition:transform .25s ease,box-shadow .25s;z-index:120;font-family:'Sora',sans-serif;font-size:14px}
.cm-panel.open{transform:none;box-shadow:-10px 0 30px rgba(0,0,0,.3)}
.cm-tab{position:absolute;left:-38px;top:30%;width:38px;padding:14px 0;border:0;border-radius:10px 0 0 10px;background:var(--accent,#3b82f6);color:#fff;font:600 13px 'Sora',sans-serif;cursor:pointer;writing-mode:vertical-rl;box-shadow:-3px 3px 14px rgba(0,0,0,.3)}
.cm-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--border2,#ffffff2e)}
.cm-head strong{display:block;font-size:15px}
.cm-head span{font-size:12px;color:var(--text-dim,#9ca3af)}
.cm-x{background:none;border:0;color:inherit;font-size:18px;cursor:pointer;padding:4px 8px}
.cm-compose{padding:12px 16px;border-bottom:1px solid var(--border2,#ffffff2e)}
.cm-compose textarea{width:100%;resize:vertical;min-height:72px;max-height:180px;padding:10px;border-radius:10px;border:1px solid var(--border2,#ffffff2e);background:var(--bg,#0d0f14);color:inherit;font:16px 'Sora',sans-serif}
.cm-compose textarea:focus{outline:2px solid var(--accent,#3b82f6)}
.cm-fila{display:flex;align-items:center;justify-content:space-between;margin-top:8px}
.cm-cont{font-size:12px;color:var(--text-dim,#9ca3af)}
.cm-btn{background:var(--orange,#f97316);color:#fff;border:0;border-radius:8px;padding:9px 18px;font:600 13px 'Sora',sans-serif;cursor:pointer}
.cm-btn:disabled{opacity:.6;cursor:wait}
.cm-err{color:#f87171;font-size:12px;margin-top:6px}
.cm-aviso{color:var(--text-dim,#9ca3af);margin-bottom:10px}
.cm-login{display:inline-block;background:var(--accent,#3b82f6);color:#fff;text-decoration:none;font-weight:600;padding:9px 16px;border-radius:8px;font-size:13px}
.cm-list{flex:1;overflow-y:auto;padding:8px 16px 24px}
.cm-vacio{color:var(--text-dim,#9ca3af);text-align:center;padding:28px 8px}
.cm-item{display:flex;gap:10px;padding:12px 0;border-bottom:1px solid var(--border,#ffffff0f)}
.cm-av{flex:0 0 34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;font-size:15px}
.cm-body{min-width:0;flex:1}
.cm-meta{font-size:11px;color:var(--text-dim,#9ca3af);margin-bottom:3px}
.cm-txt{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}
.cm-resp{margin-top:8px;padding:8px 10px;border-left:3px solid var(--orange,#f97316);background:var(--surface2,#1a1e28);border-radius:0 8px 8px 0;font-size:13px}
.cm-resp strong{display:block;font-size:12px;color:var(--orange,#f97316);margin-bottom:2px}
.cm-del{background:none;border:0;padding:4px 0 0;margin-top:2px;color:var(--text-dim,#9ca3af);font:12px 'Sora',sans-serif;text-decoration:underline;cursor:pointer}
.cm-del:hover{color:#f87171}
.cm-del:disabled{opacity:.5;cursor:wait}
.cm-tag{display:inline-block;max-width:100%;margin-bottom:4px;padding:3px 9px;border-radius:99px;border:1px solid var(--accent,#3b82f6);color:var(--accent,#3b82f6);font-size:11px;font-weight:600;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:top}
.cm-tag:hover{background:var(--accent-dim,#3b82f620)}
.cm-ctx{font-size:12px;color:var(--text-dim,#9ca3af);margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cm-back{display:none;position:fixed;inset:0;background:#00000080;z-index:110}
.cm-back.on{display:block}
@media(min-width:769px){.cm-back{display:none!important}}
@media(max-width:768px){.cm-panel{width:min(92vw,380px)}}
`;

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function $(id) { return document.getElementById(id); }

  function api(params) {
    var base = (typeof WEBHOOK_URL !== 'undefined' && WEBHOOK_URL) || FALLBACK_API;
    return fetch(base + '?' + new URLSearchParams(params))
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, mensaje: 'No se pudo conectar. Intenta de nuevo.' }; });
  }

  function sesion() {
    try {
      var s = JSON.parse(localStorage.getItem('dg_sesion'));
      return s && s.email && s.codigo && (!s.expira || Date.now() < s.expira) ? s : null;
    } catch (e) { return null; }
  }

  function hace(iso) {
    var t = Date.parse(iso);
    if (isNaN(t)) return '';
    var m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return 'ahora';
    if (m < 60) return 'hace ' + m + ' min';
    var h = Math.floor(m / 60);
    if (h < 24) return 'hace ' + h + ' h';
    var d = Math.floor(h / 24);
    if (d < 30) return 'hace ' + d + (d === 1 ? ' día' : ' días');
    return new Date(t).toLocaleDateString('es-MX');
  }

  // Clase en la que está el alumno (cada página define lessons, currentIdx y MODULO_ID)
  function claseActual() {
    try {
      if (typeof lessons === 'undefined' || typeof currentIdx === 'undefined') return null;
      var l = lessons[currentIdx];
      if (!l || !l.title) return null;
      return {
        modulo: typeof MODULO_ID !== 'undefined' ? String(MODULO_ID) : '',
        pagina: location.pathname.split('/').pop() || 'index.html',
        id: l.id,
        titulo: l.title
      };
    } catch (e) { return null; }
  }

  function init() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    var back = el('div', 'cm-back');
    var panel = el('aside', 'cm-panel');
    panel.setAttribute('aria-label', 'Comentarios');
    panel.innerHTML =
      '<button class="cm-tab" id="cmTab" type="button" aria-expanded="false">💬 Comentarios</button>' +
      '<div class="cm-head"><div><strong>Comentarios</strong><span>De la comunidad del curso</span></div>' +
      '<button class="cm-x" id="cmX" type="button" aria-label="Cerrar">✕</button></div>' +
      '<div class="cm-compose" id="cmCompose"></div>' +
      '<div class="cm-list" id="cmList"></div>';
    document.body.appendChild(back);
    document.body.appendChild(panel);

    var abierto = false, timer = null, compEmail = null, refrescarCtx = function () {};

    function armarComposer(s) {
      var c = $('cmCompose');
      var clave = s ? s.email : '';
      if (clave === compEmail) return;
      compEmail = clave;
      c.textContent = '';
      if (!s) {
        $('cmList').textContent = '';
        c.appendChild(el('p', 'cm-aviso', 'Inicia sesión para leer y escribir comentarios.'));
        var a = el('a', 'cm-login', 'Iniciar sesión');
        a.href = 'https://diegogaona117.github.io/login/';
        c.appendChild(a);
        return;
      }
      var ta = el('textarea');
      ta.maxLength = MAX; ta.rows = 3;
      ta.placeholder = 'Escribe un comentario para la comunidad…';
      var fila = el('div', 'cm-fila');
      var cont = el('span', 'cm-cont', '0/' + MAX);
      var btn = el('button', 'cm-btn', 'Publicar');
      btn.type = 'button';
      var err = el('div', 'cm-err');
      err.setAttribute('role', 'alert');
      fila.appendChild(cont); fila.appendChild(btn);
      var ctx = el('div', 'cm-ctx');
      refrescarCtx = function () {
        var k = claseActual();
        ctx.textContent = k ? '📍 Comentando desde: ' + k.titulo : '';
      };
      refrescarCtx();
      ta.addEventListener('focus', refrescarCtx);
      c.appendChild(ctx); c.appendChild(ta); c.appendChild(fila); c.appendChild(err);

      ta.addEventListener('input', function () { cont.textContent = ta.value.length + '/' + MAX; });
      btn.addEventListener('click', function () {
        var t = ta.value.trim();
        if (!t) return;
        var ses = sesion();
        if (!ses) { compEmail = null; cargar(); return; }
        btn.disabled = true; btn.textContent = 'Publicando…'; err.textContent = '';
        var params = { action: 'comentar', email: ses.email, codigo: ses.codigo, texto: t };
        var k = claseActual();
        if (k) { params.modulo = k.modulo; params.pagina = k.pagina; params.lid = k.id; params.titulo = k.titulo; }
        api(params).then(function (d) {
          btn.disabled = false; btn.textContent = 'Publicar';
          if (d.ok) { ta.value = ''; cont.textContent = '0/' + MAX; cargar(); }
          else err.textContent = d.mensaje || 'No se pudo publicar.';
        });
      });
    }

    // Clic en la etiqueta: si es de esta misma página va directo a la clase; si no, abre el módulo
    function irAClase(ev, lec) {
      var aqui = location.pathname.split('/').pop() || 'index.html';
      if (lec.pagina !== aqui || typeof navigate !== 'function' || typeof lessons === 'undefined') return;
      var idx = lessons.findIndex(function (l) { return String(l.id) === String(lec.id); });
      if (idx < 0) return;
      ev.preventDefault();
      navigate(idx);
      if (window.innerWidth <= 768) fijar(false);
    }

    function pintar(lista, admin) {
      var box = $('cmList');
      box.textContent = '';
      if (!lista.length) { box.appendChild(el('p', 'cm-vacio', 'Aún no hay comentarios. ¡Sé el primero!')); return; }
      lista.forEach(function (c) {
        var row = el('div', 'cm-item');
        var ini = String(c.inicial || '?').charAt(0);
        var av = el('div', 'cm-av', ini);
        av.style.background = 'hsl(' + ((ini.charCodeAt(0) * 47) % 360) + ',55%,42%)';
        var body = el('div', 'cm-body');
        var lec = c.leccion;
        if (lec && /^[\w-]+\.html$/.test(lec.pagina) && /^\d+$/.test(String(lec.id))) {
          var tag = el('a', 'cm-tag', '📍 ' + lec.titulo);
          tag.href = lec.pagina + '?l=' + lec.id;
          tag.title = 'Ir a esta clase';
          tag.addEventListener('click', function (ev) { irAClase(ev, lec); });
          body.appendChild(tag);
        }
        body.appendChild(el('div', 'cm-meta', (c.esMio ? 'Tú · ' : '') + hace(c.fecha)));
        body.appendChild(el('div', 'cm-txt', c.texto));
        if (c.esMio || admin) {
          var del = el('button', 'cm-del', 'Eliminar');
          del.type = 'button';
          del.addEventListener('click', function () {
            if (!window.confirm('¿Eliminar este comentario?')) return;
            var ses = sesion();
            if (!ses) { compEmail = null; cargar(); return; }
            del.disabled = true;
            api({ action: 'borrarComentario', email: ses.email, codigo: ses.codigo, id: c.id, fecha: c.fecha }).then(function (d) {
              if (d.ok) cargar();
              else { del.disabled = false; window.alert(d.mensaje || 'No se pudo eliminar.'); }
            });
          });
          body.appendChild(del);
        }
        if (c.respuesta) {
          var r = el('div', 'cm-resp');
          r.appendChild(el('strong', null, 'Diego Gaona'));
          r.appendChild(el('div', 'cm-txt', c.respuesta));
          body.appendChild(r);
        }
        row.appendChild(av); row.appendChild(body);
        box.appendChild(row);
      });
    }

    function cargar() {
      var s = sesion();
      armarComposer(s);
      if (!s) return;
      var box = $('cmList');
      if (!box.firstChild) box.appendChild(el('p', 'cm-vacio', 'Cargando…'));
      api({ action: 'comentarios', email: s.email, codigo: s.codigo }).then(function (d) {
        if (!d.ok) {
          box.textContent = '';
          box.appendChild(el('p', 'cm-vacio', d.mensaje || 'No se pudieron cargar los comentarios.'));
          return;
        }
        pintar(d.comentarios || [], !!d.admin);
      });
    }

    function fijar(o) {
      abierto = o;
      panel.classList.toggle('open', o);
      back.classList.toggle('on', o);
      $('cmTab').setAttribute('aria-expanded', String(o));
      try { localStorage.setItem('cm_abierto', o ? '1' : '0'); } catch (e) {}
      clearInterval(timer);
      if (o) { cargar(); refrescarCtx(); timer = setInterval(cargar, 60000); }
    }

    $('cmTab').addEventListener('click', function () { fijar(!abierto); });
    $('cmX').addEventListener('click', function () { fijar(false); });
    back.addEventListener('click', function () { fijar(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto) fijar(false); });

    // En escritorio recuerda si lo dejaste abierto; en celular siempre empieza cerrado
    try {
      if (window.innerWidth > 768 && localStorage.getItem('cm_abierto') === '1') fijar(true);
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
