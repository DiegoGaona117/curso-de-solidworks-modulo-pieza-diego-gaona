/* ═══════════════════════════════════════════════════════
   tiempo-curso.js — mide segundos de visualización por lección

   Cárgalo al final del módulo, DESPUÉS del script principal
   (igual que comentarios.js):
       <script src="tiempo-curso.js"></script>

   Usa variables del script principal: lessons, currentIdx,
   sesionValida, isLessonFree, WEBHOOK_URL.

   Cuenta tiempo cuando:
     · la pestaña está visible (no importa si el foco está en
       SolidWorks: el alumno suele seguir la clase en paralelo)
     · la lección se está mostrando de verdad (no el paywall)
     · hubo alguna interacción en los últimos 45 min

   Limitación: no puede saber si el video está en reproducción
   (el iframe de Drive no expone eso). Mide "tiempo con la
   lección abierta", que es un buen indicador, no una prueba.
   ═══════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var INACTIVO_MAX_MS = 45 * 60 * 1000;
    var pendiente = {};                 // { idLeccion: segundos sin enviar }
    var ultimaActividad = Date.now();
    var ultimoTick = Date.now();

    // ── Actividad (cualquier señal de que hay alguien) ──
    function marcarActividad() { ultimaActividad = Date.now(); }
    ['mousemove', 'keydown', 'scroll', 'touchstart', 'click', 'blur', 'focus'].forEach(function (ev) {
        window.addEventListener(ev, marcarActividad, { passive: true, capture: true });
    });

    // ── Contador (usa tiempo real transcurrido, no "1 por tick") ──
    setInterval(function () {
        var ahora = Date.now();
        var dt = Math.min((ahora - ultimoTick) / 1000, 2); // tope por si la compu se durmió
        ultimoTick = ahora;

        if (document.visibilityState !== 'visible') return;
        if (ahora - ultimaActividad > INACTIVO_MAX_MS) return;

        // Aún mostrando "Cargando tu progreso…": todavía no hay lección real en pantalla
        if (document.querySelector('.cargando')) return;

        var l = lessons[currentIdx];
        if (!l || l.type === 'congrats') return;
        if (!sesionValida() && !isLessonFree(l)) return;   // está viendo el paywall

        pendiente[l.id] = (pendiente[l.id] || 0) + dt;
    }, 1000);

    // ── Entrega lo acumulado ──
    // Devuelve { params, confirmar(), devolver() }.
    //   confirmar(): el servidor lo recibió.
    //   devolver():  falló el envío, regresa los segundos a la cola.
    window.tomarTiempo = function () {
        var enviar = {}, total = 0;
        Object.keys(pendiente).forEach(function (id) {
            var s = Math.round(pendiente[id]);
            if (s > 0) {
                enviar[id] = s;
                total += s;
                pendiente[id] -= s;
            }
        });

        var cerrado = false;
        return {
            params: total > 0
                ? '&seg=' + total + '&lec=' + encodeURIComponent(JSON.stringify(enviar))
                : '',
            confirmar: function () { cerrado = true; },
            devolver: function () {
                if (cerrado) return;
                cerrado = true;
                Object.keys(enviar).forEach(function (id) {
                    pendiente[id] = (pendiente[id] || 0) + enviar[id];
                });
            }
        };
    };

    // ── Al cerrar o cambiar de pestaña: enviar lo que falte ──
    function enviarSalida() {
        try {
            var raw = localStorage.getItem('dg_sesion');
            if (!raw) return;
            var s = JSON.parse(raw);
            if (!s.email || !s.codigo) return;

            var t = window.tomarTiempo();
            if (!t.params) return;

            fetch(
                WEBHOOK_URL +
                '?action=checkEstado' +
                '&email='  + encodeURIComponent(s.email) +
                '&codigo=' + encodeURIComponent(s.codigo) +
                t.params,
                { keepalive: true }
            ).then(function (r) {
                if (r.ok) t.confirmar(); else t.devolver();
            }).catch(function () { t.devolver(); });
        } catch (e) { /* nunca romper el curso por medir tiempo */ }
    }

    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') enviarSalida();
    });
    window.addEventListener('pagehide', enviarSalida);
})();
