/* ============================================================
   SEGUNDA VUELTA — script.js
   Mejoras:
   · IntersectionObserver para fade-in (sin scroll listener)
   · Parallax con requestAnimationFrame
   · Acordeón accesible (aria-expanded)
   · Drag & drop con soporte touch
   · Tarjetón accesible (teclado)
   · Eventos pasivos donde aplica
============================================================ */


// ── Esperar a que el DOM esté listo ──────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  initFadeIn();
  initNavActivo();
  initParallax();
  initAcordeon();
  initTimeline();
  initTarjeton();
  initDragVoto();

});


/* ============================================================
   1. FADE-IN con IntersectionObserver
   Mucho más eficiente que escuchar el evento scroll.
============================================================ */

function initFadeIn() {

  const elementos = document.querySelectorAll('.fade');
  if (!elementos.length) return;

  const observer = new IntersectionObserver((entries) => {

    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target); // ya no necesita seguirse observando
      }
    });

  }, { threshold: 0.12 }); // visible cuando el 12 % del elemento aparece

  elementos.forEach(el => observer.observe(el));
}


/* ============================================================
   2. MENÚ LATERAL ACTIVO
   Un solo IntersectionObserver por sección.
============================================================ */

function initNavActivo() {

  const secciones = document.querySelectorAll('section[id]');
  const puntos    = document.querySelectorAll('.sidebar a');
  if (!secciones.length || !puntos.length) return;

  const marcarActivo = (id) => {
    puntos.forEach(link => {
      const esActivo = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', esActivo);
    });
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        marcarActivo(entry.target.id);
      }
    });
  }, {
    rootMargin: '-40% 0px -55% 0px' // activa cuando la sección está en el centro
  });

  secciones.forEach(sec => observer.observe(sec));
}


/* ============================================================
   3. PARALLAX con requestAnimationFrame
   Evita el layout thrashing de leer getBoundingClientRect
   dentro del handler de scroll.
============================================================ */

function initParallax() {

  const mapa = document.querySelector('.mapa');
  const casa = document.querySelector('.casa');
  if (!mapa && !casa) return;

  let ticking = false;
  let scrollY = 0;

  const actualizar = () => {
    if (mapa) mapa.style.transform = `translateY(${scrollY * 0.15}px)`;
    if (casa) casa.style.transform = `translateY(${scrollY * 0.08}px)`;
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    scrollY = window.scrollY;
    if (!ticking) {
      requestAnimationFrame(actualizar);
      ticking = true;
    }
  }, { passive: true });
}


/* ============================================================
   4. ACORDEÓN ACCESIBLE
   Actualiza aria-expanded en cada botón.
============================================================ */

function initAcordeon() {

  const botones = document.querySelectorAll('.acordeon button');
  if (!botones.length) return;

  botones.forEach(btn => {

    btn.addEventListener('click', () => {

      const contenido = btn.nextElementSibling;
      const estaAbierto = btn.getAttribute('aria-expanded') === 'true';

      // Cerrar todos
      botones.forEach(b => {
        b.setAttribute('aria-expanded', 'false');
        b.nextElementSibling.classList.remove('mostrar');
      });

      // Abrir el clickeado (si estaba cerrado)
      if (!estaAbierto) {
        btn.setAttribute('aria-expanded', 'true');
        contenido.classList.add('mostrar');
      }

    });

  });
}


/* ============================================================
   5. TIMELINE — hover con CSS ya lo maneja;
   aquí solo añadimos soporte de teclado (Enter / Space).
============================================================ */

function initTimeline() {

  const eventos = document.querySelectorAll('.evento');

  eventos.forEach(evento => {

    evento.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        // En este caso no hay acción extra, pero dejamos el hook listo.
        e.preventDefault();
      }
    });

  });
}


/* ============================================================
   6. TARJETÓN — click + teclado
============================================================ */

function initTarjeton() {

  const tarjeton = document.querySelector('.tarjeton');
  if (!tarjeton) return;

  const animar = () => {
    tarjeton.style.transform = 'scale(1.08) rotate(-2deg)';
    setTimeout(() => {
      tarjeton.style.transform = '';
    }, 300);
  };

  tarjeton.addEventListener('click', animar);

  tarjeton.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      animar();
    }
  });
}


/* ============================================================
   7. DRAG & DROP DEL VOTO
   Soporte para mouse Y touch (mobile).
============================================================ */

function initDragVoto() {

  const voto    = document.getElementById('voto');
  const urna    = document.getElementById('urna');
  const mensaje = document.getElementById('mensajeFinal');
  if (!voto || !urna || !mensaje) return;

  // Coordenadas del puntero/dedo relativas a la zona
  let dragging  = false;
  let offsetX   = 0;
  let offsetY   = 0;
  let completado = false;

  const getZona = () => document.querySelector('.zona-voto').getBoundingClientRect();

  // ── Mover el voto ────────────────────────────────────────
  const moverVoto = (clientX, clientY) => {
    if (!dragging || completado) return;

    const zona = getZona();
    const x = clientX - zona.left - offsetX;
    const y = clientY - zona.top  - offsetY;

    voto.style.left = `${x}px`;
    voto.style.top  = `${y}px`;

    // Resaltar si está sobre la urna
    const sobreUrna = checarSuperposicion(clientX, clientY);
    voto.classList.toggle('sobre-urna', sobreUrna);
  };

  // ── Verificar si el centro del voto está sobre la urna ──
  const checarSuperposicion = (clientX, clientY) => {
    const ur = urna.getBoundingClientRect();
    return (
      clientX > ur.left &&
      clientX < ur.right &&
      clientY > ur.top  &&
      clientY < ur.bottom
    );
  };

  // ── Soltar ───────────────────────────────────────────────
  const soltar = (clientX, clientY) => {
    if (!dragging || completado) return;
    dragging = false;
    voto.classList.remove('sobre-urna');

    if (checarSuperposicion(clientX, clientY)) {
      completar();
    }
  };

  // ── Animación de éxito ───────────────────────────────────
  const completar = () => {
    completado = true;

    urna.classList.add('activa');
    mensaje.textContent = '¡TU PARTICIPACIÓN FORTALECE LA DEMOCRACIA!';
    mensaje.classList.add('visible');

    // Animar el voto hacia la urna
    voto.style.transition = 'left 0.4s ease, top 0.4s ease, transform 0.4s ease';
    voto.style.left      = '550px';
    voto.style.top       = '120px';
    voto.style.transform = 'scale(0.75)';
    voto.style.cursor    = 'default';
    voto.setAttribute('aria-grabbed', 'false');
  };


  // ── MOUSE ─────────────────────────────────────────────────

  voto.addEventListener('mousedown', (e) => {
    if (completado) return;
    dragging = true;
    const vr = voto.getBoundingClientRect();
    offsetX  = e.clientX - vr.left;
    offsetY  = e.clientY - vr.top;
    voto.style.transition = ''; // quitar transición durante arrastre
    voto.setAttribute('aria-grabbed', 'true');
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (dragging) moverVoto(e.clientX, e.clientY);
  });

  document.addEventListener('mouseup', (e) => {
    soltar(e.clientX, e.clientY);
  });


  // ── TOUCH ─────────────────────────────────────────────────

  voto.addEventListener('touchstart', (e) => {
    if (completado) return;
    dragging = true;
    const touch = e.touches[0];
    const vr    = voto.getBoundingClientRect();
    offsetX = touch.clientX - vr.left;
    offsetY = touch.clientY - vr.top;
    voto.style.transition = '';
    voto.setAttribute('aria-grabbed', 'true');
    e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    if (!dragging) return;
    const touch = e.touches[0];
    moverVoto(touch.clientX, touch.clientY);
    e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchend', (e) => {
    if (!dragging) return;
    const touch = e.changedTouches[0];
    soltar(touch.clientX, touch.clientY);
  });

}
