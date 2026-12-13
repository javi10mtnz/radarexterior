// Radar Exterior · pequeñas animaciones (aparecer al hacer scroll, inclinar tarjetas, progreso de lectura)
(function () {
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // Aparecer al hacer scroll
  const obs = 'IntersectionObserver' in window && !quieto
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); obs.unobserve(e.target); } }), { threshold: 0.12 })
    : null;
  document.querySelectorAll('.aparece, .articulo__cuerpo > h2, .articulo__cuerpo > table, .articulo__cuerpo > blockquote').forEach(el => {
    el.classList.add('aparece');
    if (obs) obs.observe(el); else el.classList.add('visto');
  });

  // Tarjetas que se inclinan con el ratón
  if (!quieto && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tarjeta').forEach(t => {
      t.addEventListener('pointermove', e => {
        const r = t.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        t.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
      });
      t.addEventListener('pointerleave', () => { t.style.transform = ''; });
    });
  }

  // Barra de progreso de lectura
  const barra = document.querySelector('.progreso');
  if (barra) {
    const cuerpo = document.querySelector('.articulo');
    const act = () => {
      const r = cuerpo.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      barra.style.transform = `scaleX(${p})`;
    };
    window.addEventListener('scroll', act, { passive: true }); act();
  }

  // Bocadillo de Vera: rota frases
  const bocadillo = document.querySelector('[data-frases]');
  if (bocadillo && !quieto) {
    const frases = JSON.parse(bocadillo.dataset.frases);
    let i = 0;
    setInterval(() => {
      bocadillo.classList.add('cambia');
      setTimeout(() => { i = (i + 1) % frases.length; bocadillo.textContent = frases[i]; bocadillo.classList.remove('cambia'); }, 300);
    }, 4500);
  }

  // Escena 3D solo en pantallas grandes, sin "ahorro de datos" y con movimiento permitido
  const lienzo = document.getElementById('escena-3d');
  const ahorro = navigator.connection && navigator.connection.saveData;
  if (lienzo && !quieto && !ahorro && window.innerWidth >= 760) {
    const s = document.createElement('script');
    s.type = 'module'; s.src = lienzo.dataset.src;
    document.body.appendChild(s);
  }
})();
