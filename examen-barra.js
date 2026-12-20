/* ═══════════════════════════════════════════════════════
   examen-barra.js — para las páginas de examen (examen1.html, exam2_p1_cswa.html…)

   Qué hace, SOLO si quien abre el examen tiene sesión válida del curso:
     1. Muestra una barra arriba con "Volver al curso" y "Mis cursos".
        (Oculta el aviso promocional, que es para quien aún no es alumno.)
     2. Mide el tiempo que pasa en el examen y lo suma a su lección
        (197 = Examen 1, 198 = Examen 2) en la hoja de alumnos.
     3. Agrega el panel de comentarios (comentarios.js), con los comentarios
        etiquetados con el examen desde el que se escriben.
     4. Evita que las flechas ← → dentro de una caja de texto cambien de pregunta.

   Si no hay sesión (p. ej. alguien que solo compró el simulador en Hotmart),
   no toca nada: la página se ve y funciona exactamente como antes.

   USO — una línea antes de </body>, indicando la lección del módulo:
       <script src="examen-barra.js" data-leccion="197"></script>
   Opcionales:
       data-titulo="Examen 1 — Simulador"   (por defecto usa el título de la página)
       data-comentarios="no"                (para no mostrar el panel de comentarios)
   Requiere tiempo-curso.js y comentarios.js en la misma carpeta.
   ═══════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var MODULO_ID = 'simuladores';
    var WEBHOOK   = 'https://script.google.com/macros/s/AKfycbxEbbDW-MwWJQSorzOfWovtWb4YPGWaLp2XTMFgNPCuMI1qoTQZVgWh_W14qOJ8QoK3_g/exec';

    var yo = document.currentScript;
    var LECCION_ID = parseInt(yo && yo.getAttribute('data-leccion'), 10);
    var TITULO = ((yo && yo.getAttribute('data-titulo')) || document.title || 'Examen').trim();
    var CON_COMENTARIOS = !(yo && yo.getAttribute('data-comentarios') === 'no');

    /* ── Sesión (misma lógica que las páginas del curso) ── */
    function leerSesion() {
        try {
            var raw = localStorage.getItem('dg_sesion');
            if (!raw) return null;
            var s = JSON.parse(raw);
            if (s.expira && Date.now() > s.expira) return null;
            return s;
        } catch (e) { return null; }
    }

    var sesionRota = false; // si el servidor dice que la sesión ya no vale, se deja de medir

    function sesionOk() {
        if (sesionRota) return false;
        var s = leerSesion();
        if (!s) return false;
        var estado = (s.estado || '').toString().trim().toLowerCase();
        if (estado === 'activo' || estado === 'completo' || estado === 'prueba') return true;
        if (estado === 'parcial') {
            var p = s.productos || [];
            if (typeof p === 'string') p = p.split(',');
            return p.map(function (x) { return String(x).trim().toLowerCase(); }).indexOf(MODULO_ID) !== -1;
        }
        return false;
    }

    // Sin sesión válida: no se toca nada.
    if (!sesionOk()) return;

    /* ── 1. Barra superior + ajustes de estilo ── */
    var css =
        '.course-bar{position:fixed;top:0;left:0;right:0;z-index:600;height:52px;background:#fff;' +
        'border-bottom:1px solid #dde0e6;display:flex;align-items:center;justify-content:space-between;' +
        'gap:10px;padding:0 16px;box-shadow:0 2px 10px rgba(0,0,0,.06);font-family:"Source Sans 3",sans-serif;}' +
        '.course-bar-brand{font-family:"Rajdhani",sans-serif;font-size:14px;font-weight:700;letter-spacing:.06em;' +
        'text-transform:uppercase;color:#1a4d8c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
        '.course-bar-actions{display:flex;gap:8px;flex-shrink:0;}' +
        '.course-bar-btn{font-family:inherit;font-size:13px;font-weight:600;padding:8px 14px;border-radius:7px;' +
        'border:1px solid #ccc;background:#fff;color:#333;cursor:pointer;text-decoration:none;display:inline-flex;' +
        'align-items:center;gap:6px;white-space:nowrap;transition:all .15s;}' +
        '.course-bar-btn:hover{background:#f4f5f8;border-color:#aaa;}' +
        '.course-bar-btn.principal{background:#0070c0;border-color:#0070c0;color:#fff;}' +
        '.course-bar-btn.principal:hover{background:#005a9e;border-color:#005a9e;}' +
        '@media(max-width:520px){.course-bar{padding:0 10px;}.course-bar-brand{display:none;}' +
        '.course-bar-actions{width:100%;justify-content:space-between;}.course-bar-btn{flex:1;justify-content:center;}}' +
        /* El panel de comentarios usa los colores del examen (claro) en lugar de los del curso (oscuro) */
        '.cm-panel{--surface:#fff;--surface2:#f4f5f8;--bg:#f0f2f5;--text:#1a1a1a;--text-dim:#666;' +
        '--border:#eaecf0;--border2:#dde0e6;--accent:#0070c0;--accent-dim:#e8f0fb;--topbar-h:52px;}';

    var estilo = document.createElement('style');
    estilo.textContent = css;
    document.head.appendChild(estilo);

    var hayOpener = false;
    try { hayOpener = !!(window.opener && !window.opener.closed); } catch (e) {}

    var barra = document.createElement('div');
    barra.className = 'course-bar';
    barra.innerHTML =
        '<span class="course-bar-brand">Curso Diego Gaona</span>' +
        '<div class="course-bar-actions">' +
            (hayOpener ? '<button type="button" class="course-bar-btn" id="cbVolver">← Volver al curso</button>' : '') +
            '<a class="course-bar-btn principal" href="mis-cursos.html">📚 Mis cursos</a>' +
        '</div>';
    document.body.insertBefore(barra, document.body.firstChild);

    var volver = document.getElementById('cbVolver');
    if (volver) {
        volver.addEventListener('click', function () {
            window.close();                                            // el examen se abrió desde el curso
            setTimeout(function () { location.href = 'mis-cursos.html'; }, 300); // por si el navegador no deja cerrar
        });
    }

    // El aviso promocional es para quien aún no es alumno
    var promo = document.getElementById('promoBanner');
    if (promo) promo.style.display = 'none';
    document.body.style.paddingTop = '72px';

    // La página del examen usa ← → para cambiar de pregunta; dentro de una caja de texto
    // (respuesta o comentario) esas teclas deben mover el cursor, no cambiar de pregunta.
    document.addEventListener('keydown', function (e) {
        var t = e.target;
        if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            e.stopImmediatePropagation();
        }
    }, true);

    /* ── Variables globales que esperan tiempo-curso.js y comentarios.js ── */
    window.WEBHOOK_URL = WEBHOOK;
    window.MODULO_ID   = MODULO_ID;
    if (!isNaN(LECCION_ID)) {
        window.lessons      = [{ id: LECCION_ID, title: TITULO, type: 'exam' }];
        window.currentIdx   = 0;
        window.sesionValida = sesionOk;
        window.isLessonFree = function () { return false; };
    }

    /* ── 3. Comentarios ── */
    if (CON_COMENTARIOS) {
        var cm = document.createElement('script');
        cm.src = 'comentarios.js';
        document.head.appendChild(cm);
    }

    /* ── 2. Medición de tiempo (reutiliza tiempo-curso.js) ── */
    if (isNaN(LECCION_ID)) return; // sin data-leccion no se mide

    // En el curso el envío periódico lo hace revalidarSesion(); aquí lo hacemos cada 5 min
    function enviarTiempo() {
        if (typeof window.tomarTiempo !== 'function') return;
        var s = leerSesion();
        if (!s || !s.email || !s.codigo) return;

        var t = window.tomarTiempo();
        if (!t.params) return; // nada que enviar

        fetch(
            WEBHOOK +
            '?action=checkEstado' +
            '&email='  + encodeURIComponent(s.email) +
            '&codigo=' + encodeURIComponent(s.codigo) +
            t.params
        )
        .then(function (r) { return r.json(); })
        .then(function (d) {
            t.confirmar();
            if (!d || !d.ok || !d.sesionValida) sesionRota = true; // sesión cerrada en otro lado: dejar de medir
        })
        .catch(function () { t.devolver(); });
    }

    var cargador = document.createElement('script');
    cargador.src = 'tiempo-curso.js';
    cargador.onload = function () { setInterval(enviarTiempo, 5 * 60 * 1000); };
    document.head.appendChild(cargador);
})();
