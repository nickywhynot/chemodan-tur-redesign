import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function startIsland() {
  const PI = Math.PI,
    sin = Math.sin,
    cos = Math.cos,
    V = (...v) => new T.Vector3(...v);
  let seed = 7094;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const clamp = (t) => Math.max(0, Math.min(1, t));
  const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
  const pop = (t) => 1 - (1 - clamp(t)) ** 3 * (1 - 3.1 * clamp(t));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(22, 1, 0.1, 65);
  const canvas = document.querySelector('[data-island]');
  const recording = window.__CHEMODAN_CAPTURE__ === true;
  const params = {
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: recording,
  };
  const context = canvas.getContext('webgl2', params);
  if (!context) return;
  const renderer = new T.WebGLRenderer({ ...params, context });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.05).texture;
  room.dispose();
  pm.dispose();
  scene.environmentIntensity = 0.37;
  const sun = new T.DirectionalLight(0xfff0da, 1.98);
  sun.position.set(-5.3, 9, 5.6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, bottom: -4, top: 7, near: 0.1, far: 26 });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 3;
  const rim = new T.DirectionalLight(0xfff0cc, 1.45);
  rim.position.set(6, 5, -4);
  scene.add(new T.HemisphereLight(0xfffcfa, 0xffd0b1, 0.42), sun, rim);
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function tex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const paints = new Map();
  function material(color, extra = {}) {
    return new T.MeshStandardMaterial({ color, roughness: 0.65, ...extra });
  }
  function mesh(g, geo, mat, x = 0, y = 0, z = 0) {
    if (!mat.isMaterial) {
      if (!paints.has(mat)) paints.set(mat, material(mat));
      mat = paints.get(mat);
    }
    let m = new T.Mesh(geo, mat);
    g.add(m);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  const box = (g, w, h, d, r, m, x, y, z) =>
    mesh(g, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
  function egg(g, x, y, z, a, b, c, m, seg = 14) {
    let s = mesh(g, new T.SphereGeometry(1, seg, Math.ceil(seg * 0.74)), m, x, y, z);
    s.scale.set(a, b, c);
    return s;
  }
  function pole(g, a, b, r, m, up = r, n = 12) {
    const from = V(...a),
      to = V(...b),
      dir = to.clone().sub(from),
      center = from.lerp(to, 0.5);
    let obj = mesh(g, new T.CylinderGeometry(up, r, dir.length(), n), m, ...center.toArray());
    obj.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
    return obj;
  }
  function line(g, pts, r, m, n = 24) {
    return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a))), n, r, 9), m);
  }
  // Collapse fixed parts per finish, keeping the hinges, fronds and boat independent.
  function bake(g) {
    const groups = new Map();
    g.updateWorldMatrix(true, true);
    const inv = g.matrixWorld.clone().invert();
    g.traverse((o) => {
      if (!o.isMesh) return;
      let a = groups.get(o.material) || [];
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      if (!geo.attributes.uv)
        geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      a.push(geo);
      groups.set(o.material, a);
      o.geometry.dispose();
    });
    g.clear();
    groups.forEach((arr, m) => {
      mesh(g, mergeGeometries(arr), m);
      arr.forEach((a) => a.dispose());
    });
  }
  const root = group(scene),
    body = group(root),
    lid = group(root, 0, 1.37, -1.69);
  const brass = material('#ffbb50', { metalness: 0.72, roughness: 0.24 }),
    bright = material('#ffdb85', { metalness: 0.64, roughness: 0.19 }),
    darkGold = material('#a66120', { metalness: 0.65, roughness: 0.27 });
  const hide = tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#a55325';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 105000; i++) {
      c.fillStyle = rand() < 0.5 ? 'rgba(75,21,0,.13)' : 'rgba(255,215,154,.10)';
      c.fillRect(rand() * w, rand() * h, rand() * 2.9 + 0.3, rand() * 2 + 0.4);
    }
  });
  hide.wrapS = hide.wrapT = T.RepeatWrapping;
  const leather = material('#fff3e0', { map: hide, bumpMap: hide, bumpScale: 0.012, roughness: 0.47 });
  const trim = material('#56200d', { bumpMap: hide, bumpScale: 0.018, roughness: 0.43 }),
    cord = '#512719',
    thread = '#fdd197',
    ivory = '#fff4d9';
  function patch(g, x, y, z, w, h, ang, type, side = 0) {
    let t = tex(384, 252, (c, W, H) => {
      const rect = (col, x, y, w, h) => {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
      };
      const dot = (col, x, y, r) => {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x, y, r, 0, PI * 2);
        c.fill();
      };
      const path = (col, ...coords) => {
        c.fillStyle = col;
        c.beginPath();
        coords.forEach((p) => c.lineTo(...p));
        c.closePath();
        c.fill();
      };
      rect('#fff8dc', 0, 0, W, H);
      c.save();
      c.beginPath();
      c.rect(12, 12, W - 24, H - 24);
      c.clip();
      const red = '#da3227',
        blue = '#163867';
      if (type === 'uk') {
        rect(blue, 0, 0, W, H);
        for (let col of ['#fff8df', red]) {
          for (let i of [1, -1]) {
            c.save();
            c.translate(W / 2, H / 2);
            c.rotate(i * 0.56);
            let d = col === red ? 16 : 42;
            rect(col, -260, -d / 2, 520, d);
            c.restore();
          }
        }
        for (let n of [74, 43]) {
          let col = n === 74 ? '#fff8df' : red;
          rect(col, 0, (H - n) / 2, W, n);
          rect(col, (W - n) / 2, 0, n, H);
        }
      } else if (type === 'fr') {
        rect('#24447a', 0, 0, 136, H);
        rect(red, 248, 0, 136, H);
      } else if (type === 'it') {
        rect('#11856a', 0, 0, 136, H);
        rect(red, 248, 0, 136, H);
      } else if (type === 'jp') {
        dot(red, 192, 126, 78);
      } else {
        const warm = type === 'BALI';
        rect(warm ? '#ff8c43' : '#4dc5cb', 0, 0, W, H);
        dot('#fff29b', 251, 89, 61);
        rect(warm ? '#f8c763' : '#a6ede1', 0, 144, W, 92);
        path(
          '#186671',
          [0, 185],
          [55, 96],
          [106, 137],
          [170, 68],
          [238, 177],
          [385, 82],
          [385, 252],
          [0, 252],
        );
        path('#0d434a', [0, 127], [146, 184], [384, 148], [384, 252], [0, 252]);
        for (let j = 0; j < 2; j++) {
          c.save();
          c.translate(55 + 260 * j, 176);
          c.scale(1 - 2 * j, 1);
          c.rotate(0.25);
          rect('#0d4046', -4, -105, 9, 110);
          for (let k = 0; k < 8; k++) {
            c.save();
            c.translate(0, -100);
            c.rotate(k * 0.8);
            c.fillStyle = '#0d4046';
            c.beginPath();
            c.ellipse(29, 0, 35, 7, 0, 0, 2 * PI);
            c.fill();
            c.restore();
          }
          c.restore();
        }
        c.font = '900 48px Arial';
        c.fillStyle = '#fff5ce';
        c.textAlign = 'center';
        c.fillText(type, 192, 220);
      }
      c.restore();
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < W; i += 16) {
        dot('red', i, 0, 4);
        dot('red', i, H, 4);
      }
      for (let i = 0; i < H; i += 16) {
        dot('red', 0, i, 4);
        dot('red', W, i, 4);
      }
    });
    const sticker = mesh(
      g,
      new T.PlaneGeometry(w, h),
      material('white', { map: t, alphaTest: 0.5 }),
      x,
      y,
      z,
    );
    sticker.rotation.order = 'YXZ';
    sticker.rotation.y = side;
    sticker.rotation.z = ang;
  }

  // The pivot is on the long rear edge. The inner liner faces down when shut.
  box(body, 6.32, 1.36, 3.38, 0.19, leather, 0, 0.68, 0);
  box(body, 6.35, 0.116, 3.4, 0.058, trim, 0, 1.313, 0);
  box(body, 6.29, 0.032, 3.34, 0.016, bright, 0, 1.37, 0);
  box(lid, 6.34, 0.43, 3.38, 0.18, leather, 0, 0.235, 1.69);
  box(lid, 6.35, 0.1, 3.4, 0.05, trim, 0, 0.042, 1.69);
  box(lid, 6.21, 0.056, 3.23, 0.026, brass, 0, 0.002, 1.69);
  box(lid, 6.12, 0.06, 3.15, 0.03, trim, 0, -0.013, 1.69);
  box(lid, 5.97, 0.055, 2.99, 0.027, '#b77e4c', 0, -0.025, 1.69);
  const inside = group(lid, 0, -0.058, 0);
  inside.rotation.x = PI / 2;
  patch(inside, -2, 2.44, 0, 1.42, 0.9, 0.13, 'PHUKET');
  patch(inside, 1.91, 2.28, 0, 1.39, 0.9, -0.17, 'BALI');
  patch(inside, 0.91, 2.66, 0.003, 1.02, 0.66, 0.07, 'KRABI');
  patch(body, -2.36, 0.62, 1.696, 0.78, 0.51, -0.14, 'fr');
  patch(body, -1.47, 0.45, 1.697, 0.78, 0.52, 0.15, 'uk');
  patch(body, 1.51, 0.44, 1.696, 0.68, 0.45, -0.18, 'jp');
  patch(body, 2.32, 0.62, 1.698, 0.66, 0.44, 0.17, 'it');
  patch(body, 3.166, 0.72, 0.24, 1.19, 0.77, -0.085, 'BALI', PI / 2);
  // Travel-club print on the outside of the case.
  const badge = tex(1024, 654, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.rotate(-0.05);
    c.strokeStyle = '#ffda91';
    c.fillStyle = '#ffe2a0';
    for (let i of [267, 282]) {
      c.beginPath();
      c.arc(0, 0, i, 0, 2 * PI);
      c.lineWidth = i === 267 ? 3 : 8;
      c.stroke();
    }
    c.font = '900 57px Arial';
    c.textAlign = 'center';
    c.fillText('ЧЕМОДАН-ТУР', 0, 64);
    c.font = 'bold 34px Arial';
    c.fillText('•  Т Ю М Е Н Ь  •', 0, 134);
    c.beginPath();
    c.moveTo(-145, -69);
    for (let p of [
      [-90, -67],
      [-23, -84],
      [-108, -155],
      [-84, -162],
      [26, -102],
      [120, -126],
      [146, -118],
      [126, -103],
      [37, -72],
      [-9, -7],
      [-33, 0],
      [-10, -61],
      [-96, -41],
      [-134, -41],
    ])
      c.lineTo(...p);
    c.fill();
    c.fillRect(-127, 88, 254, 3);
  });
  const emblem = mesh(
    lid,
    new T.PlaneGeometry(2.98, 1.94),
    material('#fff3c9', { map: badge, alphaTest: 0.5, roughness: 0.43, metalness: 0.27 }),
    0,
    0.454,
    1.71,
  );
  emblem.rotation.x = -PI / 2;
  const locks = [];
  for (let s of [-1, 1]) {
    let x = s * 1.98;
    if (s > 0)
      for (let y of [0.13, 1.213])
        for (let i = -48; i <= 48; i++) box(body, 0.035, 0.009, 0.009, 0, thread, i * 0.06, y, 1.692);
    for (let z of [-1.46, 1.46]) {
      box(body, 0.54, 0.42, 0.52, 0.135, trim, 2.91 * s, 0.225, z);
      box(lid, 0.52, 0.42, 0.52, 0.14, trim, 2.91 * s, 0.25, 1.69 + z);
      for (let u of [0.11, -0.11]) egg(body, s * 3.18, 0.25, z + u, 0.019, 0.036, 0.036, brass);
    }
    for (let u of [2.78, 2.97]) {
      egg(body, s * u, 0.32, 1.717, 0.036, 0.036, 0.021, brass);
      egg(lid, s * u, 0.24, 3.405, 0.038, 0.038, 0.016, bright);
    }
    for (let edge of [-1, 1]) {
      let xx = x + 0.231 * edge;
      box(lid, 0.024, 0.016, 3.06, 0, thread, xx, 0.466, 1.68);
    }
    box(lid, 0.53, 0.071, 3.28, 0.032, trim, x, 0.445, 1.69);
    box(lid, 0.51, 0.34, 0.086, 0.038, trim, x, 0.255, 3.359);
    box(body, 0.61, 0.41, 0.095, 0.044, darkGold, x, 1.116, 1.72);
    box(body, 0.57, 0.38, 0.09, 0.04, brass, x, 1.128, 1.762);
    box(lid, 0.39, 0.2, 0.11, 0.04, brass, x, 0.125, 3.414);
    pole(lid, [x - 0.16, 0.062, 3.49], [x + 0.16, 0.062, 3.49], 0.059, bright);
    let toggle = group(body, x, 1.055, 1.828);
    locks.push(toggle);
    box(toggle, 0.156, 0.35, 0.08, 0.037, bright, 0, 0.169, 0);
    box(toggle, 0.24, 0.1, 0.11, 0.04, brass, 0, 0.337, 0);
    pole(body, [x, 1.054, 1.78], [x, 1.054, 1.9], 0.079, brass);
    pole(body, [x, 1.054, 1.9], [x, 1.054, 1.91], 0.026, cord);
    for (let a of [-1, 1])
      for (let b of [-1, 1]) egg(body, x + a * 0.22, 1.12 + b * 0.127, 1.81, 0.024, 0.024, 0.012, bright);
    box(body, 0.39, 0.242, 0.082, 0.041, brass, s * 0.88, 0.928, 1.727);
    box(body, 0.24, 0.16, 0.097, 0.04, trim, s * 0.88, 0.91, 1.783);
    pole(body, [s * 0.76, 0.9, 1.852], [s * 1.012, 0.9, 1.852], 0.049, bright);
    for (let a of [-1, 1]) egg(body, s * 0.88 + a * 0.15, 0.928, 1.775, 0.024, 0.024, 0.015, bright);
  }
  line(
    body,
    [
      [-0.88, 0.9, 1.84],
      [-0.83, 0.64, 1.96],
      [-0.63, 0.546, 2],
      [0, 0.524, 2.014],
      [0.63, 0.546, 2],
      [0.83, 0.64, 1.96],
      [0.88, 0.9, 1.84],
    ],
    0.108,
    trim,
    50,
  );
  line(
    body,
    [
      [-0.77, 0.666, 2.05],
      [-0.6, 0.6, 2.084],
      [0, 0.584, 2.104],
      [0.6, 0.6, 2.084],
      [0.77, 0.666, 2.05],
    ],
    0.008,
    '#f3bf83',
  );
  for (let toggle of locks) root.attach(toggle);
  bake(body);
  bake(lid);
  // Soft occlusion follows the suitcase even when the viewer turns it.
  function shade(g, x, y, z, w, d, opacity = 0.56, shape = 2) {
    const map = tex(256, 128, (c, W, H) => {
      const a = c.createImageData(W, H);
      for (let i = 0; i < a.data.length; i += 4) {
        const u = (((i / 4) % W) / W) * 2 - 1,
          v = (Math.floor(i / 4 / W) / H) * 2 - 1;
        a.data[i + 3] =
          255 * (1 - ease((Math.pow(Math.abs(u) ** shape + Math.abs(v) ** shape, 1 / shape) - 0.5) * 2));
      }
      c.putImageData(a, 0, 0);
    });
    const plane = mesh(
      g,
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }),
      x,
      y,
      z,
    );
    plane.rotation.x = -PI / 2;
    plane.castShadow = false;
    return plane;
  }
  shade(root, 0.045, -0.012, 0, 7.67, 4.51, 0.94, 10);
  shade(root, 0.46, -0.025, -0.34, 8.64, 5.65, 0.42, 5);
  const world = group(root, 0, 1.389, 0),
    rock = group(world),
    green = group(world),
    toys = group(world);
  const lagoon = tex(768, 384, (c, w, h) => {
    let g = c.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, '#005270');
    g.addColorStop(0.58, '#008595');
    g.addColorStop(0.95, '#09b6ba');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      c.strokeStyle = 'rgba(225,255,255,' + rand() * 0.44 + ')';
      c.lineWidth = 0.25 + rand() * 1.9;
      const x = rand() * w,
        y = rand() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 7, y + rand() * 5, x + 5 + rand() * 15, y + rand() * 3);
      c.stroke();
    }
  });
  lagoon.wrapS = lagoon.wrapT = T.RepeatWrapping;
  const water = box(
    root,
    6.18,
    0.054,
    3.24,
    0.027,
    material('#ffffff', { map: lagoon, roughness: 0.23, metalness: 0.1 }),
    0,
    1.376,
    0,
  );
  function coast(g, x, z, rx, rz) {
    egg(g, x, 0, z, rx, 0.148, rz, '#ffdb8d', 32);
    egg(g, x, -0.06, z, rx * 1.035, 0.112, rz * 1.038, '#edffff', 32);
  }
  coast(rock, -2.43, 0.04, 0.65, 1.52);
  coast(rock, 2.4, -0.08, 0.651, 1.48);
  coast(rock, 1.89, -0.42, 0.79, 0.96);
  const colors = ['#063f2a', '#006034', '#238329', '#569316', '#86ae15', '#12462d'];
  const leafCol = () => colors[Math.floor(rand() * colors.length)];
  function bush(x, y, z, r, host = green) {
    for (let j = 0; j < 7; j++) {
      let a = j * 2.39,
        k = r * (0.43 + 0.4 * rand());
      egg(
        host,
        x + cos(a) * r * 0.58,
        y + rand() * r * 0.36,
        z + sin(a) * r * 0.58,
        k,
        k * 0.94,
        k,
        leafCol(),
        7,
      );
    }
  }
  function karst(x, z, r, h) {
    const sections = 22,
      levels = 14,
      points = [],
      idx = [],
      col = [],
      grain = Array.from({ length: sections }, () => rand() * 0.27 + 0.83);
    for (let b = 0; b <= levels; b++)
      for (let a = 0; a < sections; a++) {
        let t = b / levels,
          theta = (a * 2 * PI) / sections,
          rad = r * grain[a] * (0.8 + 0.245 * sin(t * 3.8) + 0.105 * rand()) * Math.sqrt(1 - t ** 6);
        points.push(x + cos(theta) * rad + 0.18 * r * sin(t * 4), t * h, z + sin(theta) * rad * 0.76);
        const c = new T.Color(
          t > 0.74 + rand() * 0.16 ? leafCol() : ['#616051', '#7b7767', '#a59775', '#5e6758'][a % 4],
        );
        col.push(c.r, c.g, c.b);
        if (b < levels) {
          let k = b * sections + a,
            l = b * sections + ((a + 1) % sections);
          idx.push(k, k + sections, l, k + sections, l + sections, l);
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(rock, geo, material('#fff6de', { vertexColors: true, flatShading: true }));
    for (let i = 0; i < 95; i++) {
      let a = rand() * PI * 2,
        t = i < 54 ? 0.73 + rand() * 0.26 : rand() * 0.84,
        rad = r * (0.81 + 0.22 * sin(t * 3.8)) * Math.sqrt(1 - t ** 6);
      let k = (0.065 + rand() * 0.15) * r;
      egg(
        rock,
        x + cos(a) * rad + 0.18 * r * sin(t * 4),
        h * t,
        z + sin(a) * rad * 0.75,
        k,
        k * (0.76 + rand()),
        k,
        leafCol(),
        6,
      );
    }
    bush(x - r * 0.1, h * 0.933, z, r * 0.331, rock);
  }
  karst(0.3, -0.89, 0.83, 2.38);
  karst(1.37, -1, 0.61, 1.64);
  karst(2.18, -1.13, 0.53, 1.13);
  karst(-1.37, -1, 0.64, 1.32);
  karst(-0.83, -1.12, 0.34, 0.83);
  for (let i = 0; i < 26; i++) {
    let x = -2.46 + rand() * 5;
    bush(x, 0.11, -0.97 + rand() * 0.46, 0.12 + rand() * 0.2, rock);
  }

  // Palm leaflets are curved individually along a tapered rachis.
  const palms = [];
  function palm(x, z, h, r, lean) {
    const palm = group(world, x, 0, z),
      trunk = group(palm),
      crown = group(palm, lean, h, 0);
    const pt = (t) => [lean * (t + -0.26 * sin(t * PI)), h * t, 0.07 * sin(PI * t)];
    for (let i = 0; i < 19; i++) {
      const k = i / 19;
      pole(
        trunk,
        pt(k),
        pt((i + 1) / 19),
        r * (0.105 - 0.057 * k),
        i % 3 === 0 ? '#87411c' : '#ac632d',
        r * (0.093 - 0.052 * k),
        9,
      );
    }
    bake(trunk);
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4,
        reach = r * (i < 7 ? 0.86 + rand() * 0.23 : 0.62 + rand() * 0.2),
        lift = i < 7 ? 0.68 : 1.55,
        curve = i < 7 ? 1.09 : 1.15;
      const branch = group(crown);
      branch.rotation.y = angle;
      const center = (t) => [t * reach, reach * (lift * t - curve * t * t), 0];
      const m = leafCol();
      line(
        branch,
        Array.from({ length: 7 }, (_, j) => center(j / 6)),
        0.012 * r,
        m,
        9,
      );
      for (let j = 1; j <= 17; j++)
        for (let s of [-1, 1]) {
          let t = j / 18,
            p = center(t),
            w = r * (0.032 + 0.21 * Math.pow(sin(PI * t), 0.75)) * (0.9 + 0.2 * rand());
          const a = V(...p),
            b = V(...center(t + 0.073)),
            d = a.clone().add(V(w * 0.85, -w * (0.8 + t), w * s)),
            c = a
              .clone()
              .lerp(d, 0.47)
              .add(V(0.014, w * 0.24, 0));
          const geo = new T.BufferGeometry().setFromPoints([a, c, b, c, d, b, c, a, d]);
          geo.computeVertexNormals();
          mesh(branch, geo, j % 4 === 0 ? '#84b62e' : m).material.side = T.DoubleSide;
        }
    }
    for (let i = 0; i < 5; i++)
      egg(
        crown,
        r * 0.09 * cos(i * 1.3),
        -r * 0.085,
        r * 0.09 * sin(i * 1.3),
        r * 0.072,
        r * 0.096,
        r * 0.072,
        '#8a4c13',
        8,
      );
    bake(crown);
    palms.push({ palm, crown });
  }
  palm(-2.51, 0.34, 3.54, 1.19, 0.67);
  palm(-2.17, -0.55, 2.1, 0.79, -0.33);
  palm(2.42, -0.8, 2.13, 0.83, -0.4);
  palm(2.73, -0.42, 1.52, 0.62, 0.18);
  palm(-2.83, -0.45, 1.58, 0.71, -0.19);
  for (let s of [-1, 1])
    for (let i = 0; i < 22; i++) {
      let x = s * (2.18 + 0.65 * rand()),
        z = i < 14 ? -1.25 + rand() * 0.84 : 1.18 + rand() * 0.24;
      if (s < 0) z += i < 14 ? rand() * 1.23 : -rand() * 0.32;
      bush(x, 0.11, z, 0.13 + rand() * 0.15);
    }
  for (let i = 0; i < 22; i++) {
    const x = (i < 15 ? -1 : 1) * (2.06 + rand() * 0.74),
      z = 0.97 + rand() * 0.35,
      y = 0.33 + rand() * 0.24;
    const c = i % 3 === 0 ? ivory : i % 3 === 1 ? '#ff3e10' : '#ffb518';
    for (let j = 0; j < 5; j++)
      egg(green, x + 0.062 * cos(j * 1.26), y + 0.057 * sin(j * 1.26), z, 0.051, 0.056, 0.055, c, 7);
    egg(green, x, y, z + 0.055, 0.038, 0.038, 0.038, '#ffb500', 7);
  }
  function parasol(x, z, r) {
    const g = group(toys, x, 0.075, z);
    g.rotation.z = -0.13;
    pole(g, [0, 0, 0], [0, r * 1.94, 0], 0.022, '#a66430');
    for (let i = 0; i < 12; i++) {
      let a = (i * PI) / 6;
      const panel = mesh(
        g,
        new T.CylinderGeometry(0.015, r, r * 0.44, 3, 1, true, a, PI / 6),
        i % 2 === 0 ? '#ff5417' : ivory,
        0,
        r * 1.63,
        0,
      );
      panel.material.side = T.DoubleSide;
    }
    egg(g, 0, r * 1.885, 0, 0.048, 0.045, 0.048, brass);
  }
  parasol(1.86, 0.05, 0.52);
  parasol(2.45, 0.52, 0.396);
  for (let i = 0; i < 2; i++) {
    let ch = group(toys, 1.9 + i * 0.42, 0.22, 0.59 + i * 0.18);
    ch.rotation.y = -0.64;
    for (let s of [-1, 1]) {
      pole(ch, [s * 0.136, 0.27, -0.28], [s * 0.136, 0, -0.076], 0.018, trim);
      pole(ch, [s * 0.136, 0, -0.076], [s * 0.136, 0, 0.3], 0.019, trim);
      pole(ch, [s * 0.136, -0.135, 0.24], [s * 0.136, 0.072, -0.135], 0.018, trim);
      pole(ch, [s * 0.136, -0.135, -0.18], [s * 0.136, 0, 0.23], 0.018, trim);
    }
    box(ch, 0.25, 0.025, 0.366, 0.01, ivory, 0, 0, 0.11);
    box(ch, 0.25, 0.321, 0.02, 0.009, ivory, 0, 0.132, -0.173).rotation.x = -0.67;
  }
  // Rock clusters and fan plants break up the shore.
  for (let s of [-1, 1])
    for (let i = 0; i < 36; i++) {
      const a = rand() * PI,
        x = s * (2.15 + 0.81 * rand()),
        z = i < 17 ? 1.12 + rand() * 0.34 : -1.21 + rand() * 0.53;
      const size = 0.048 + rand() * 0.14;
      const stone = mesh(
        green,
        new T.DodecahedronGeometry(size),
        i % 3 === 0 ? '#b8aa88' : '#716f5d',
        x,
        0.067,
        z,
      );
      stone.rotation.set(a, 0.09, a * 3);
      stone.scale.y = 0.74;
    }
  for (let s of [-1, 1])
    for (let i = 0; i < 20; i++) {
      const x = s * (2.22 + rand() * 0.65),
        z = (s < 0 ? 0.12 : -0.6) + rand() * 0.72,
        y = 0.175;
      for (let j = 0; j < 7; j++) {
        const a = (2 * PI * j) / 7;
        const shoot = egg(
          green,
          x + 0.098 * cos(a),
          y + 0.08 + rand() * 0.13,
          z + 0.098 * sin(a),
          0.068,
          0.14 + rand() * 0.15,
          0.039,
          leafCol(),
          7,
        );
        shoot.quaternion.setFromUnitVectors(
          V(0, 1, 0),
          V(0.7 * cos(a), 0.55 + rand(), 0.7 * sin(a)).normalize(),
        );
      }
    }
  bake(rock);
  bake(green);
  bake(toys);
  const boat = group(world, 0, 0.082, 0.83);
  const wood = '#934219';
  egg(boat, 0, 0.05, 0, 0.846, 0.137, 0.234, wood, 24);
  egg(boat, 0, 0.117, 0, 0.785, 0.085, 0.222, '#ff9b2b', 24);
  egg(boat, 0, 0.145, 0, 0.736, 0.075, 0.19, '#6e371c', 24);
  for (let s of [-1, 1]) {
    line(
      boat,
      [
        [-0.84, 0.186, 0],
        [-0.44, 0.18, 0.18 * s],
        [0, 0.18, 0.21 * s],
        [0.44, 0.18, 0.18 * s],
        [0.86, 0.298, 0],
      ],
      0.027,
      '#da6717',
    );
    for (let x of [-0.47, 0.24]) pole(boat, [x, 0.14, s * 0.14], [x, 0.5, s * 0.16], 0.015, brass);
  }
  box(boat, 1.01, 0.066, 0.451, 0.033, '#00a7aa', -0.126, 0.5, 0);
  for (let j = 0; j < 4; j++) box(boat, 0.061, 0.068, 0.459, 0.028, ivory, -0.489 + 0.242 * j, 0.501, 0);
  pole(boat, [0.656, 0.099, 0], [0.96, 0.57, 0], 0.049, wood, 0.081);
  for (let j = 0; j < 3; j++)
    pole(
      boat,
      [0.876, 0.427, -0.03],
      [0.72 - 0.11 * j, 0.195, 0.112],
      0.017,
      ['#e62115', '#fbb128', '#09b5bf'][j],
    );
  bake(boat);
  shade(world, -0.19, 0.023, 0.82, 1.93, 0.61, 0.29, 2).rotation.z = 0.22;
  shade(world, 0.026, 0.027, -0.9, 4.35, 1.27, 0.39, 3);
  const foam = group(world);
  const streams = [];
  const splash = [];
  for (let i = 0; i < 3; i++) {
    const ring = mesh(
      foam,
      new T.RingGeometry(0.9, 1, 39),
      new T.MeshBasicMaterial({
        color: '#fff',
        opacity: 0.87,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      1.12,
      0.034,
      0.016,
    );
    ring.rotation.x = -PI / 2;
    ring.castShadow = false;
    splash.push(ring);
  }
  for (let j = 0; j < 11; j++) {
    const x = 0.81 + j * 0.035;
    let h = 1.36 + 0.087 * sin(j * 3),
      z = -0.68 + 0.03 * rand();
    const fall = line(
      foam,
      [
        [x, h, z],
        [x, h - 0.06, z + 0.29],
        [x, h * 0.72, z + 0.49],
        [x + 0.03, h * 0.36, z + 0.57],
        [x + 0.08, 0, z + 0.64],
      ],
      0.028,
      j % 2 ? '#b0faff' : '#f8fffb',
      16,
    );
    fall.castShadow = false;
  }
  for (let j = 0; j < 18; j++) {
    const spec = egg(foam, 1 + rand() * 0.38, 0, 0, 0.034, 0.079, 0.031, '#ebffff', 6);
    spec.castShadow = false;
    streams.push(spec);
  }
  const ripples = group(world);
  const wake = [];
  for (let j = 0; j < 60; j++) {
    let p = egg(
      ripples,
      -1.8 + rand() * 3.26,
      0.019,
      0.02 + rand() * 1.41,
      0.016 + rand() * 0.08,
      0.006,
      0.014,
      j % 3 === 0 ? '#ffffff' : '#7efcff',
      6,
    );
    p.castShadow = false;
    wake.push(p);
  }
  // A small seaplane flies out above the lid.
  const air = group(scene),
    blue = '#08669e',
    orange = '#ff7012';
  egg(air, 0, 0, 0, 0.704, 0.118, 0.119, ivory, 20);
  egg(air, 0.04, -0.048, 0, 0.614, 0.078, 0.099, blue);
  box(air, 0.289, 0.056, 1.52, 0.027, ivory, 0.034, 0.008, 0);
  box(air, 0.196, 0.035, 0.614, 0.017, ivory, 0.536, 0.04, 0);
  box(air, 0.161, 0.32, 0.045, 0.022, orange, 0.54, 0.138, 0).rotation.z = 0.34;
  for (let s of [-1, 1]) {
    egg(air, -0.092, -0.069, s * 0.383, 0.171, 0.071, 0.074, orange);
    egg(air, -0.24, -0.069, s * 0.383, 0.029, 0.054, 0.054, cord);
    box(air, 0.272, 0.06, 0.085, 0.03, orange, 0.032, 0.011, s * 0.735);
    for (let i = 0; i < 8; i++) egg(air, -0.34 + i * 0.09, 0.044, 0.111 * s, 0.027, 0.025, 0.01, blue, 7);
  }
  egg(air, -0.507, 0.056, 0, 0.12, 0.038, 0.083, blue);
  bake(air);
  const trails = [];
  for (let s of [-1, 1]) {
    const trail = mesh(
      scene,
      new T.CylinderGeometry(0.026, 0.006, 1, 7),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.75, color: '#fff', depthWrite: false }),
    );
    trail.castShadow = false;
    trails.push(trail);
  }

  const stage = canvas.parentElement,
    hero = stage.closest('.trip'),
    button = stage.querySelector('button');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let small = false,
    zoom = 1,
    tx = 0,
    ty = 0,
    mx = 0,
    my = 0,
    drag = null,
    spin = 0;
  function resize() {
    let { width: w, height: h } = canvas.getBoundingClientRect();
    small = matchMedia('(max-width:760px)').matches;
    camera.clearViewOffset();
    camera.aspect = w / h;
    if (!small) camera.setViewOffset(w, h, -w * 0.185, 0, w, h);
    renderer.setPixelRatio(recording ? devicePixelRatio : Math.min(devicePixelRatio, small ? 1.875 : 1.45));
    renderer.setSize(w, h, false);
    zoom = Math.max(1, 8.14 / camera.aspect / 7.99);
    renderer.shadowMap.autoUpdate = true;
  }
  function pose(time, p) {
    const lift = ease((p - 0.1) / 0.61),
      lidAngle = lift * 1.829 + 0.066 * sin(clamp((p - 0.54) / 0.45) * PI);
    const angle = 0.281 + 0.043 * lift + 0.018 * my;
    const d = (small ? 20.41 : 19.23) * zoom;
    const aim = 2.1 + 0.095 * lift;
    camera.position.set(0, aim + d * sin(angle), d * cos(angle));
    camera.lookAt(0, aim, 0);
    camera.updateProjectionMatrix();
    root.rotation.y =
      -0.381 - 0.21 * (1 - lift) + 0.13 * sin(PI * ease((p - 0.11) / 0.87)) + mx * 0.18 + spin;
    root.position.y = 0.018;
    lid.rotation.x = -lidAngle;
    locks.forEach(
      (g, i) => (g.rotation.x = 2.43 * ease((p - i * 0.022) / 0.128) - 1.12 * ease((p - 0.38) / 0.43)),
    );
    const waterOn = ease((p - 0.12) / 0.15);
    lagoon.offset.set(0.01 * sin(time * 0.68), 0.018 * cos(time * 0.73));
    water.visible = waterOn > 0.001;
    water.position.y = 1.319 + 0.057 * waterOn;
    const reveal = ease((p - 0.41) / 0.52);
    world.visible = p > 0.396;
    world.position.y = 1.385 - 0.063 * (1 - reveal);
    rock.scale.y = Math.max(0.001, pop((p - 0.42) / 0.51));
    green.scale.y = Math.max(0.001, pop((p - 0.48) / 0.44));
    toys.scale.y = Math.max(0.001, pop((p - 0.61) / 0.36));
    palms.forEach(({ palm, crown }, i) => {
      let f = Math.max(0.001, pop((p - 0.508 - i * 0.021) / 0.377));
      palm.scale.set(1, f, 1);
      crown.rotation.z = 0.068 * sin(time * 1.69 + i);
      crown.rotation.y = 0.098 * sin(time * 0.89 + i);
    });
    foam.scale.y = Math.max(0.001, ease((p - 0.71) / 0.25));
    splash.forEach((m, i) => {
      const a = (time * 0.88 + i / 3) % 1;
      m.scale.set(0.084 + 0.261 * a, 0.038 + 0.144 * a, 1);
      m.material.opacity = (1 - a) * 0.86;
    });
    streams.forEach((s, i) => {
      const t = (i * 0.382 + time * 1.15) % 1;
      s.position.y = 1.275 * (1 - t * t);
      s.position.z = -0.49 + 0.51 * Math.sqrt(t);
      s.scale.y = 0.045 + 0.095 * t;
    });
    boat.scale.setScalar(Math.max(0.001, pop((p - 0.58) / 0.4)));
    boat.position.x = -0.26 + 0.16 * sin(time * 0.666);
    boat.position.y = 0.063 + 0.016 * sin(time * 2.08);
    boat.rotation.set(0.053 * sin(time * 2.65), -0.255 + 0.089 * sin(time * 0.68), 0.044 * cos(time * 2.33));
    wake.forEach((m, j) => {
      m.position.y = 0.016 + 0.007 * sin(j * 4 + time * 2);
      m.scale.x = 0.05 + 0.048 * sin(time * 2.09 + j);
    });
    const flight = (Math.max(time - 1.42, 0) % 12) / 12;
    const from = V(-1.3, 3.98, -1.7),
      via = V(-4.65, 6.21, 0.22),
      end = V(-12, 5.64, 1.34);
    const planePath = (t) => new T.QuadraticBezierCurve3(from, via, end).getPoint(t);
    const f = clamp(flight * (small ? 1.38 : 1.8));
    const planeSize = ease((p - 0.53) / 0.22) * ease(f / 0.18) * (1 - ease((f - 0.8) / 0.19));
    air.position.copy(planePath(f));
    air.rotation.set(0.31, 0.5, -0.17 + 0.08 * f);
    air.scale.setScalar(0.714 * planeSize);
    air.visible = planeSize > 0.005;
    trails.forEach((o, j) => {
      o.visible = air.visible;
      const a = air.position.clone().add(V(0.23, -0.063, j ? 0.201 : -0.201)),
        b = planePath(Math.max(0, f - 0.135)).add(V(0.11, -0.04, j ? 0.201 : -0.201));
      const dir = a.clone().sub(b);
      o.position.copy(a).lerp(b, 0.5);
      o.scale.set(planeSize, dir.length(), planeSize);
      o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
      o.material.opacity = 0.67 * planeSize;
    });
    renderer.render(scene, camera);
  }
  let open = true,
    prog = reduced.matches ? 1 : 0,
    run = true,
    visible = true,
    time = 0,
    previous = 0,
    frame = 0;
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || recording) return;
    if (previous && now - previous < 15.5) {
      queue();
      return;
    }
    let dt = previous ? Math.min(0.085, (now - previous) * 0.001) : 0;
    previous = now;
    if (run) time += dt;
    if (reduced.matches) prog = open ? 1 : 0;
    else if (run && time > 0.46) prog = clamp(prog + (open ? dt / 2.87 : -dt / 1.94));
    mx += (tx - mx) * (1 - Math.exp(-dt * 5));
    my += (ty - my) * (1 - Math.exp(-dt * 5));
    if (!drag) {
      spin *= Math.exp(-dt * 3.1);
    }
    pose(reduced.matches ? 4 : time, prog);
    hero.classList.add('rendered');
    if (
      (!reduced.matches && run && (open || prog > 0)) ||
      drag ||
      Math.abs(tx - mx) + Math.abs(ty - my) + Math.abs(spin) > 0.001
    )
      queue();
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function toggle() {
    open = !open;
    time = open ? prog * 2.87 + 0.47 : time;
    run = true;
    sync();
    queue();
  }
  function sync() {
    const label = open ? 'Закрыть чемодан' : 'Открыть чемодан';
    canvas.setAttribute('aria-label', label);
    canvas.title = label + ' · Потяните в сторону, чтобы повернуть';
    canvas.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', run ? 'Приостановить анимацию' : 'Продолжить анимацию');
    button.classList.toggle('paused', !run);
  }
  button.onclick = () => {
    run = !run;
    sync();
    previous = 0;
    queue();
  };
  canvas.onkeydown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      toggle();
    }
  };
  canvas.onpointerdown = (e) => {
    if (!small && e.offsetX < canvas.clientWidth * 0.405) return;
    drag = { x: e.clientX, y: e.clientY, start: spin };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    const b = canvas.getBoundingClientRect();
    canvas.style.cursor =
      small || e.offsetX > canvas.clientWidth * 0.405 ? (drag ? 'grabbing' : 'grab') : 'default';
    if (drag) {
      spin = Math.min(1.05, Math.max(-1.05, drag.start + ((e.clientX - drag.x) * 3.2) / b.width));
      queue();
    } else if (!reduced.matches && e.pointerType === 'mouse' && run) {
      tx = ((e.clientX - b.left) / b.width) * 2 - 1;
      ty = ((e.clientY - b.top) / b.height) * 2 - 1;
      queue();
    }
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) toggle();
    drag = null;
    queue();
  };
  canvas.onpointercancel = () => {
    drag = null;
    queue();
  };
  canvas.onpointerleave = () => {
    tx = ty = 0;
    queue();
  };
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    queue();
  });
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    previous = 0;
    queue();
  }).observe(stage);
  new ResizeObserver(() => {
    resize();
    queue();
  }).observe(stage);
  canvas.addEventListener('webglcontextlost', () => {
    visible = false;
    hero.classList.remove('rendered');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    visible = true;
    queue();
  });
  reduced.addEventListener('change', queue);
  resize();
  sync();
  if (recording) {
    window.tripFrame = (t, orbit = 0, progress = clamp((t - 0.46) / 2.87)) => {
      spin = orbit;
      pose(t, progress);
      hero.classList.add('rendered');
    };
    window.tripFrame(4);
  } else queue();
}
startIsland();
