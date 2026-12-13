// Radar Exterior · escena 3D de la portada (globo, rutas, barco y contenedores)
// Solo se carga en pantallas grandes y si el usuario no ha pedido reducir movimiento.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const lienzo = document.getElementById('escena-3d');
if (lienzo) iniciar(lienzo);

function iniciar(lienzo) {
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camara.position.set(0, 0.6, 9);

  escena.add(new THREE.AmbientLight(0xffffff, 0.9));
  const sol = new THREE.DirectionalLight(0xffffff, 1.6);
  sol.position.set(5, 6, 6);
  escena.add(sol);

  const mundo = new THREE.Group();
  escena.add(mundo);
  const R = 2.4;

  // Océano
  mundo.add(new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 64),
    new THREE.MeshStandardMaterial({ color: 0x1b4f9c, roughness: 0.55, metalness: 0.1 })
  ));
  // Puntos de "continentes" (patrón de puntos estilo mapa)
  const puntos = [];
  for (let i = 0; i < 2600; i++) {
    const y = 1 - (i / 2599) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    const lat = Math.asin(y) * 57.3, lon = ((Math.atan2(z, -x) * 57.2958 + 360) % 360) - 180;
    if (esTierra(lat, lon)) puntos.push(x * R * 1.005, y * R * 1.005, z * R * 1.005);
  }
  const gPuntos = new THREE.BufferGeometry();
  gPuntos.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  mundo.add(new THREE.Points(gPuntos, new THREE.PointsMaterial({ color: 0x9fe3c8, size: 0.06 })));

  // Puertos y rutas desde España
  const puertos = {
    valencia: [39.45, -0.32], algeciras: [36.13, -5.44], barcelona: [41.35, 2.17],
    shanghai: [31.23, 121.5], nuevaYork: [40.7, -74], santos: [-23.96, -46.33],
    rotterdam: [51.95, 4.14], dubai: [25.0, 55.06], tanger: [35.88, -5.5], singapur: [1.26, 103.8]
  };
  const rutas = [['valencia', 'shanghai'], ['algeciras', 'nuevaYork'], ['barcelona', 'dubai'],
    ['valencia', 'santos'], ['algeciras', 'singapur'], ['barcelona', 'rotterdam'], ['algeciras', 'tanger']];
  const colores = [0xff8a3d, 0xffd166, 0xff5d8f, 0x7ae7c7, 0xffb347, 0xb49bff, 0xff8a3d];
  const viajeros = [];
  rutas.forEach(([a, b], k) => {
    const pa = aVector(...puertos[a], R), pb = aVector(...puertos[b], R);
    const medio = pa.clone().add(pb).multiplyScalar(0.5);
    medio.setLength(R + pa.distanceTo(pb) * 0.35);
    const curva = new THREE.QuadraticBezierCurve3(pa, medio, pb);
    const linea = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curva.getPoints(64)),
      new THREE.LineBasicMaterial({ color: colores[k], transparent: true, opacity: 0.85 })
    );
    mundo.add(linea);
    // Contenedor que viaja por la ruta
    const caja = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.09),
      new THREE.MeshStandardMaterial({ color: colores[k], roughness: 0.4 }));
    mundo.add(caja);
    viajeros.push({ curva, caja, t: Math.random(), v: 0.0015 + Math.random() * 0.0015 });
  });
  Object.values(puertos).forEach(([la, lo]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    p.position.copy(aVector(la, lo, R * 1.01));
    mundo.add(p);
  });

  // Anillo de radar
  const anillo = new THREE.Mesh(new THREE.RingGeometry(R * 1.25, R * 1.27, 96),
    new THREE.MeshBasicMaterial({ color: 0x9fe3c8, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  anillo.rotation.x = Math.PI / 2.2;
  escena.add(anillo);
  const barrido = new THREE.Mesh(new THREE.CircleGeometry(R * 1.26, 48, 0, Math.PI / 5),
    new THREE.MeshBasicMaterial({ color: 0x9fe3c8, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
  barrido.rotation.x = Math.PI / 2.2;
  escena.add(barrido);

  // Barco que orbita
  const barco = crearBarco();
  escena.add(barco);

  // Contenedores flotando alrededor
  const flotantes = [];
  const tonos = [0xff8a3d, 0x2f80ed, 0x7b3fc4, 0x27ae60, 0xe0b45a];
  for (let i = 0; i < 9; i++) {
    const c = crearContenedor(tonos[i % tonos.length]);
    const ang = (i / 9) * Math.PI * 2;
    c.position.set(Math.cos(ang) * 4.3, (Math.random() - 0.5) * 3.2, Math.sin(ang) * 2 - 1.5);
    c.rotation.set(Math.random(), Math.random(), Math.random());
    escena.add(c);
    flotantes.push({ c, base: c.position.y, fase: Math.random() * 6, giro: (Math.random() - 0.5) * 0.01 });
  }

  // Ratón: ligero paralaje
  const raton = { x: 0, y: 0 };
  window.addEventListener('pointermove', e => {
    raton.x = (e.clientX / window.innerWidth - 0.5);
    raton.y = (e.clientY / window.innerHeight - 0.5);
  });

  function ajustar() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    render.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
  }
  window.addEventListener('resize', ajustar);
  ajustar();

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(lienzo);

  const reloj = new THREE.Clock();
  (function bucle() {
    requestAnimationFrame(bucle);
    if (!visible || document.hidden) return;
    const t = reloj.getElapsedTime();
    mundo.rotation.y = t * 0.12;
    mundo.rotation.x = 0.35 + raton.y * 0.2;
    barrido.rotation.z = -t * 1.2;
    viajeros.forEach(v => {
      v.t = (v.t + v.v) % 1;
      v.caja.position.copy(v.curva.getPoint(v.t));
      v.caja.lookAt(v.curva.getPoint(Math.min(v.t + 0.01, 1)));
    });
    const a = t * 0.35;
    barco.position.set(Math.cos(a) * 3.4, -1.9 + Math.sin(t * 2) * 0.05, Math.sin(a) * 3.4);
    barco.rotation.y = -a;
    barco.rotation.z = Math.sin(t * 2) * 0.05;
    flotantes.forEach(f => {
      f.c.position.y = f.base + Math.sin(t + f.fase) * 0.25;
      f.c.rotation.y += f.giro; f.c.rotation.x += f.giro * 0.5;
    });
    camara.position.x += (raton.x * 1.2 - camara.position.x) * 0.04;
    // En pantalla ancha el globo queda a la derecha, detrás de Vera, para no tapar el titular
    camara.lookAt(camara.aspect > 1.3 ? -2.6 : 0, 0, 0);
    render.render(escena, camara);
  })();
  lienzo.classList.add('listo');
}

function aVector(lat, lon, r) {
  const f = (90 - lat) * Math.PI / 180, l = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(f) * Math.cos(l), r * Math.cos(f), r * Math.sin(f) * Math.sin(l));
}

function crearContenedor(color) {
  const g = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.38, 0.38),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  g.add(cuerpo);
  const nervio = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 });
  for (let i = -3; i <= 3; i++) {
    const n = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.39, 0.39), nervio);
    n.position.x = i * 0.12; g.add(n);
  }
  return g;
}

function crearBarco() {
  const g = new THREE.Group();
  const casco = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x0b2545 }));
  g.add(casco);
  const linea = new THREE.Mesh(new THREE.BoxGeometry(1.41, 0.06, 0.39),
    new THREE.MeshStandardMaterial({ color: 0xe63946 }));
  linea.position.y = -0.09; g.add(linea);
  const puente = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xffffff }));
  puente.position.set(-0.55, 0.25, 0); g.add(puente);
  const tonos = [0xff8a3d, 0x2f80ed, 0x27ae60, 0xe0b45a, 0x7b3fc4];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14),
      new THREE.MeshStandardMaterial({ color: tonos[(i + j) % 5] }));
    c.position.set(-0.25 + i * 0.19, 0.17 + j * 0.12, (j % 2 ? 0.07 : -0.07)); g.add(c);
  }
  g.scale.setScalar(0.9);
  return g;
}

// Siluetas aproximadas de los continentes (suficiente para un globo decorativo)
function esTierra(lat, lon) {
  const zonas = [
    [35, 71, -10, 40], [36, 44, -9.5, 3.5], [-35, 37, -17, 51], [5, 55, 40, 145], [55, 75, 40, 180],
    [-10, 20, 95, 125], [-40, -11, 113, 154], [25, 72, -168, -55], [7, 25, -118, -77],
    [-56, 12, -81, -35], [60, 83, -73, -12], [50, 59, -8, 2], [30, 46, 129, 146]
  ];
  return zonas.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d);
}
