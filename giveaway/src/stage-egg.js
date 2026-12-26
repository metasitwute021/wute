// ฟาร์มไข่บล็อก: ไข่ติดป้ายชื่อวิ่งรอบสายพาน ใบที่หยุดด้านหน้าคือผู้ชนะ แล้วไข่ฟัก
// โมเดลทุกชิ้นปั้นจากโค้ดในไฟล์นี้ ไม่ได้ใช้ภาพหรือตัวละครจากเกมไหน
window.makeStage3d = (stage, calm) => {
  const T = window.THREE;
  const N = 12, STEP = (Math.PI * 2) / N, RAD = 3.7;
  const INK = "#14213d", GREEN = ["#8df06f", "#35bd2f", "#1f8f2a"], PINK = ["#ffb3d6", "#ff4f9a", "#cf2a74"], GOLD = "#ffcf24";
  const face = (size) => `600 ${size}px Mitr,"Noto Sans Thai",sans-serif`;

  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.domElement.className = "gl";
  renderer.domElement.setAttribute("aria-hidden", "true");
  stage.prepend(renderer.domElement);
  stage.classList.add("d3", "farm");
  document.documentElement.classList.add("farm-ui"); // หน้าตาเมนูอยู่ใน stage-egg.css

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 0.1, 120);
  scene.add(camera, new T.HemisphereLight("#eaf7ff", "#ffe9c4", 2.7));
  scene.fog = new T.Fog("#bfe9ff", 17, 42);
  const sun = new T.DirectionalLight("#fff0c9", 2.2);
  sun.position.set(-4, 8, 7);
  scene.add(sun);
  const lambert = (color) => new T.MeshLambertMaterial({ color });
  const painted = new T.MeshLambertMaterial({ vertexColors: true });

  /* ---------- บล็อก ---------- */
  const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  // cells: Map "x,y,z" -> สี สร้างเฉพาะด้านที่มองเห็น
  // rough: สีแต่ละบล็อกเพี้ยนกันเล็กน้อย, shade: ไล่เงาจากล่างขึ้นบน ให้ชิ้นงานดูมีน้ำหนัก
  function blocks(cells, size, shade = 0, rough = 0.1) {
    const pos = [], nor = [], col = [], c = new T.Color(), top = Math.max(...[...cells.keys()].map((k) => +k.split(",")[1]));
    for (const [key, color] of cells) {
      const p = key.split(",").map(Number);
      c.set(color).multiplyScalar(1 - rough * ((((p[0] * 31 + p[1] * 57 + p[2] * 83) % 11) + 11) % 11) / 11); // ผิวไม่เรียบสนิท
      for (const d of SIDES) {
        if (cells.has(p.map((v, i) => v + d[i]).join())) continue;
        const axis = d.findIndex((v) => v), u = (axis + 1) % 3, v = (axis + 2) % 3;
        const corner = (a, b) => { const q = [...p]; q[axis] += d[axis] / 2; q[u] += a / 2; q[v] += b / 2; return q.map((x) => x * size); };
        const quad = d[axis] > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]];
        for (const [a, b] of quad) { const q = corner(a, b), m = 1 - shade * (1 - Math.max(0, q[1]) / size / top); pos.push(...q); nor.push(...d); col.push(c.r * m, c.g * m, c.b * m); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    return g;
  }
  const spot = (x, y, z, n) => Math.sin(x * 1.3 + y * 0.9) + Math.sin(z * 1.4 - y * 1.1) + Math.sin(x * 0.8 - z) > n;
  const CELL = 0.105, FINE = CELL / 2;
  const shells = window.ZOO.map((z) => z.egg), eggs = shells.map((c) => blocks(c, FINE, 0.4)), pets = window.ZOO.map((z) => blocks(z.pet, CELL, 0.25));

  function box(cells, x0, x1, y0, y1, z0, z1, color) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) cells.set([x, y, z].join(), color);
  }
  /* ---------- ฉาก ---------- */
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const tc = tile.getContext("2d");
  for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) { // ตารางหญ้าสองสี มีใบหญ้าเข้มอ่อนประปราย
    const n = (x * 73 + y * 151 + ((x * y) % 17) * 31) % 41, dark = (x < 32) === (y < 32);
    tc.fillStyle = n === 0 ? "#93ea57" : n === 1 || n === 2 ? "#58b528" : dark ? "#67c730" : "#74d63a";
    tc.fillRect(x, y, 1, 1);
  }
  const grass = new T.CanvasTexture(tile);
  grass.colorSpace = T.SRGBColorSpace; grass.magFilter = T.NearestFilter; grass.anisotropy = 8;
  grass.wrapS = grass.wrapT = T.RepeatWrapping; grass.repeat.set(20, 20);
  const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshLambertMaterial({ map: grass }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const S = window.SCENERY, solid = (cells, size, y = size / 2, shade = 0) => { const m = new T.Mesh(blocks(cells, size, shade), painted); m.position.y = y; scene.add(m); return m; };
  solid(S.land(), 0.18); solid(S.near(), 0.09); solid(S.hills(), 0.55);
  const mill = solid(S.blades(), 0.18, 3.6);
  mill.position.x = 17 * 0.18; mill.position.z = -7.35;
  solid(S.flags(), 0.09, 2.75).position.z = -6;
  // น้ำตก: แผ่นลายน้ำเลื่อนลง
  const water = document.createElement("canvas");
  water.width = 16; water.height = 32;
  const wc = water.getContext("2d");
  wc.fillStyle = "#4cc3f2"; wc.fillRect(0, 0, 16, 32);
  for (let i = 0; i < 26; i++) { wc.fillStyle = ["#b8edff", "#ffffff", "#2fa6dc"][i % 3]; wc.fillRect((i * 7) % 16, (i * 11) % 28, 1 + (i % 2), 4); }
  const flow = new T.CanvasTexture(water);
  flow.colorSpace = T.SRGBColorSpace; flow.magFilter = T.NearestFilter; flow.wrapS = flow.wrapT = T.RepeatWrapping;
  const falls = new T.Mesh(new T.PlaneGeometry(1.5, S.falls.top), new T.MeshBasicMaterial({ map: flow }));
  falls.position.set(S.falls.x, S.falls.top / 2, S.falls.z);
  scene.add(falls);
  // บอลลูนไข่ลอยไกลๆ
  const balloons = [[9, -2.9, 5.6, -13], [3, 6.2, 6.4, -14], [4, -8.5, 7, -15]].map(([kind, x, y, z]) => {
    const g = new T.Group(), basket = new T.Mesh(new T.BoxGeometry(0.4, 0.3, 0.4), lambert("#a86a2d"));
    basket.position.y = -0.55;
    g.add(new T.Mesh(eggs[kind], painted), basket);
    for (const u of [-0.16, 0.16]) { const rope = new T.Mesh(new T.BoxGeometry(0.03, 0.6, 0.03), lambert("#6b4a2a")); rope.position.set(u, -0.2, 0.16); g.add(rope); }
    g.position.set(x, y, z);
    scene.add(g);
    return { g, y };
  });
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const meadow = new Map(); // ดอกไม้กับกอหญ้า
  for (let i = 0; i < 150; i++) {
    const a = rand() * Math.PI * 2, d = 4.9 + rand() * 6, x = Math.round((Math.sin(a) * d) / 0.13), z = Math.round((Math.cos(a) * d) / 0.13);
    if (z > 70 || (z > 0 && Math.abs(x) < 14)) continue;
    if (i % 3) { meadow.set([x, 0, z].join(), "#3fa524"); meadow.set([x + 1, 0, z].join(), "#4db52c"); meadow.set([x, 1, z].join(), "#4db52c"); continue; }
    const petal = ["#ff6fb1", "#ffffff", "#ffcf24", "#b06bff"][i % 4];
    box(meadow, x, x, 0, 1, z, z, "#3fa524");
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) meadow.set([x + u, 2, z + v].join(), petal);
    meadow.set([x, 2, z].join(), petal === "#ffcf24" ? "#ff8a3c" : "#ffcf24");
  }
  const flowers = new T.Mesh(blocks(meadow, 0.13), painted);
  flowers.position.y = 0.06;
  scene.add(flowers);
  const clouds = new T.Mesh(blocks(S.clouds(), 0.3, 0, 0), new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  clouds.position.z = -19;
  scene.add(clouds);

  const belt = new T.Mesh(new T.RingGeometry(RAD - 0.8, RAD + 0.8, 72), lambert("#44506b"));
  belt.rotation.x = -Math.PI / 2; belt.position.y = 0.03;
  const kerbs = [RAD - 0.8, RAD + 0.8].map((r) => { const m = new T.Mesh(new T.TorusGeometry(r, 0.07, 6, 72), lambert(GOLD)); m.rotation.x = Math.PI / 2; m.position.y = 0.06; return m; });
  const slats = new T.Group(); // ขีดบนสายพาน หมุนตามไข่
  for (let i = 0; i < N * 2; i++) {
    const m = new T.Mesh(new T.BoxGeometry(0.07, 0.02, 1.4), lambert("#64738f")), a = (i + 0.5) * STEP / 2;
    m.position.set(Math.sin(a) * RAD, 0.05, Math.cos(a) * RAD); m.rotation.y = a;
    slats.add(m);
  }
  // แท่นเรืองแสงตรงช่องที่ถูกเลือก
  const pad = new T.Mesh(new T.RingGeometry(0.62, 0.8, 40), new T.MeshBasicMaterial({ color: "#ffe873", transparent: true }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.075, RAD);
  const soft = document.createElement("canvas");
  soft.width = soft.height = 64;
  const sc = soft.getContext("2d"), glow = sc.createRadialGradient(32, 32, 4, 32, 32, 32);
  glow.addColorStop(0, "rgba(16,32,40,.6)"); glow.addColorStop(1, "rgba(16,32,40,0)");
  sc.fillStyle = glow; sc.fillRect(0, 0, 64, 64);
  const shadowMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(soft), transparent: true, depthWrite: false });
  const shadow = (size) => { const m = new T.Mesh(new T.PlaneGeometry(size, size), shadowMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.065; scene.add(m); return m; };
  shadow(4.6);
  // ไข่ยักษ์กลางลาน
  const giant = new T.Mesh(blocks(new Map([...shells[0]].map(([k, v]) => [k, v === "#fff0cf" ? GOLD : "#fff3b0"])), FINE * 1.65, 0.4), painted);
  giant.position.y = 0.55;
  solid(S.pedestal(), 0.1);
  scene.add(belt, ...kerbs, slats, giant, pad);

  /* ---------- ไข่กับป้ายชื่อ ---------- */
  function makeSign(w, h, px) {
    const canvas = document.createElement("canvas");
    canvas.width = px; canvas.height = Math.round((px * h) / w);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    return { canvas, map, mesh: new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4 })) };
  }
  function print(sign, e, tones) {
    const c = sign.canvas.getContext("2d"), w = sign.canvas.width, h = sign.canvas.height;
    let b = h * 0.06;
    c.clearRect(0, 0, w, h);
    sign.mesh.visible = !!e;
    if (e) {
      const plate = (inset, fill, round) => { c.fillStyle = fill; c.beginPath(); c.roundRect(inset, inset, w - inset * 2, h - inset * 2, h * round); c.fill(); };
      const [light, main, dark] = tones;
      plate(0, INK, 0.24);
      if (sign === title) { plate(b * 0.8, GOLD, 0.21); plate(b * 1.9, INK, 0.17); b *= 2.5; }
      plate(b, dark, 0.17);
      c.fillStyle = main; c.beginPath(); c.roundRect(b, b, w - b * 2, h * 0.92 - b * 2, h * 0.17); c.fill();
      c.fillStyle = light; c.beginPath(); c.roundRect(b + h * 0.05, b + h * 0.04, w - (b + h * 0.05) * 2, h * 0.09, h * 0.05); c.fill();
      c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = INK;
      const write = (text, size, min, y) => {
        const s = window.fitText(c, text, face, size, min, w * (sign === title ? 0.8 : 0.88));
        c.lineWidth = parseFloat(c.font.split(" ")[1]) * 0.22;
        c.strokeText(s, w / 2, y); c.fillStyle = "#fff"; c.fillText(s, w / 2, y);
      };
      write(e.name, h * 0.5, h * 0.2, h * (e.id ? 0.42 : 0.53));
      if (e.id) write(e.id, h * 0.2, h * 0.13, h * 0.79);
    }
    sign.map.needsUpdate = true;
  }
  const faces = Array.from({ length: N }, (_, i) => {
    const sign = makeSign(2.35, 0.66, 720), egg = new T.Mesh(eggs[i % eggs.length], painted);
    scene.add(egg, sign.mesh);
    return { sign, egg, shade: shadow(1.7), kind: i % eggs.length };
  });
  const ring = window.makeRing(faces, (f) => print(f.sign, f.e, GREEN), 0.35);

  /* ---------- ฟักไข่ ---------- */
  const hero = new T.Mesh(eggs[0], painted), pet = new T.Mesh(pets[0], painted), title = makeSign(3.2, 1, 1280);
  const rays = new T.Group();
  for (let i = 0; i < 10; i++) {
    const m = new T.Mesh(new T.ConeGeometry(0.42, 5, 4, 1, true), new T.MeshBasicMaterial({ color: "#fff7b8", transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false }));
    m.geometry.rotateX(Math.PI); m.geometry.translate(0, 2.5, 0);
    m.rotation.z = (i / 10) * Math.PI * 2;
    rays.add(m);
  }
  const BITS = 320, bits = new T.InstancedMesh(new T.BoxGeometry(CELL, CELL, CELL), new T.MeshLambertMaterial(), BITS);
  bits.frustumCulled = false;
  bits.setColorAt(0, new T.Color("#fff"));
  camera.add(title.mesh);
  scene.add(hero, pet, rays, bits);
  const hide = () => { for (const m of [hero, pet, rays, bits, title.mesh]) m.visible = false; faces.forEach((f) => { f.egg.visible = true; }); };
  hide();

  const dummy = new T.Object3D(), tint = new T.Color(), HOP = 0.55, KNOCKS = [0.75, 1.3, 1.8], BURST = 2.35, BIG = 1.55;
  const base = { x: 0, y: 0.12, z: RAD + 0.7 };
  const PARTY = ["#ff4f9a", "#ffcf24", "#ffffff", "#28a8f5", "#a64bf0"];
  const AURA = ["#fff7b8", "#b6ff8a", "#b18cff", "#ffc21a"]; // สีแสงตามระดับไข่ 0 = ไม่แบ่งระดับ
  const aura = (e) => rays.children.forEach((m) => { m.material.color.set(AURA[e.tier ?? 0]); m.material.opacity = e.tier > 1 ? 0.72 : 0.5; });
  let hatch = null, bitList = [];
  const skins = [];
  const surface = (kind) => (skins[kind] ??= [...shells[kind]].filter(([k]) => { const [x, y, z] = k.split(",").map(Number); return z > 0 && !shells[kind].has([x, y, z + 1].join()); }));
  // เศษเปลือกเริ่มจากตำแหน่งบล็อกจริงบนไข่ power 0 = แค่ร่วง, 1 = แตกกระจาย
  function chips(kind, count, power, now) {
    const cells = surface(kind);
    for (let i = 0; i < count; i++) {
      const [key, color] = cells[Math.floor(Math.random() * cells.length)], [x, y, z] = key.split(",").map((v) => v * FINE * BIG);
      const a = Math.atan2(x, z) + Math.random() * 0.6 - 0.3, v = power ? 1.5 + Math.random() * 3.2 : 0.7;
      bitList.push({ x: base.x + x, y: base.y + y, z: base.z + z, vx: Math.sin(a) * v, vy: power ? 2.5 + Math.random() * 4.5 : 1.2, vz: Math.cos(a) * v * 0.7, r: Math.random() * 6, t0: now, color: power && i % 2 ? PARTY[i % PARTY.length] : color, s: power ? BIG * (0.8 + Math.random()) : 1 });
    }
    bitList = bitList.slice(-BITS);
    bitList.forEach((b, i) => bits.setColorAt(i, tint.set(b.color)));
    bits.instanceColor.needsUpdate = true;
    bits.count = bitList.length; bits.visible = true;
  }
  function reveal(e, sound) {
    if (calm) return Promise.resolve();
    const f = ring.front();
    hero.geometry = f.egg.geometry; hero.visible = true;
    f.egg.visible = f.sign.mesh.visible = false;
    ring.mode = "hatch"; bitList = []; aura(e);
    return new Promise((done) => { hatch = { t0: performance.now(), kind: f.kind, tier: e.tier, knocks: 0, done, sound }; });
  }
  let wonAt = 0;
  function win(e) {
    const f = ring.front();
    hero.visible = f.egg.visible = f.sign.mesh.visible = false;
    print(title, e, PINK); aura(e);
    pet.geometry = pets[f.kind];
    pet.visible = rays.visible = true;
    ring.mode = "won"; wonAt = performance.now();
    if (!calm) chips(f.kind, BITS, 1, wonAt);
  }

  /* ---------- วาด ---------- */
  let w = 0, h = 0, dist = 10, halfW = 1, halfH = 1, focus = 0, before = 0, shown = 0;
  function resize() {
    w = stage.clientWidth; h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    halfH = Math.tan(T.MathUtils.degToRad(camera.fov / 2)); halfW = halfH * camera.aspect;
    dist = Math.max(3.7 / (2 * halfW), 3.7 / (2 * halfH * 0.6));
    camera.setViewOffset(w, h, 0, h * 0.04, w, h); // ยกขึ้นหนีแชต
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  const clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => x * x * (3 - 2 * x);
  const bounce = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;

  function frame(now) {
    requestAnimationFrame(frame);
    if (ring.mode === "idle" && now - shown < 30) return; // ตอนรอชื่อวาด 30 ภาพต่อวินาที เหลือแรงเครื่องให้โปรแกรมไลฟ์
    shown = now;
    const dt = Math.min(0.1, (now - before) / 1000);
    before = now;
    ring.step(now, dt, calm);
    const { offset, mode } = ring;

    faces.forEach((f) => {
      const d = f.k - offset, a = d * STEP, x = -Math.sin(a) * RAD, z = Math.cos(a) * RAD;
      const near = smooth(clamp(1 - Math.abs(d) * 1.9)), pop = Math.sin(f.pop * Math.PI);
      f.egg.position.set(x, 0.12 + pop * 0.5 + near * 0.05, z);
      f.shade.position.x = x; f.shade.position.z = z;
      f.egg.rotation.y = a * 2;
      f.egg.scale.setScalar(0.85 + near * 0.3);
      f.sign.mesh.position.set(x * (1 - near * 0.3), 0.36 + near * 1.78 + pop * 0.3, z + 0.75 - near * 0.3);
      f.sign.mesh.scale.setScalar(0.6 + near * 0.78);
      f.sign.mesh.visible = !!f.e && z > 0.6 && f.egg.visible;
    });
    slats.rotation.y = offset * STEP;
    pad.material.opacity = calm ? 0.9 : 0.65 + Math.sin(now / (mode === "spin" ? 70 : 420)) * 0.35;
    if (!calm) { giant.rotation.y = now / 4000; clouds.position.x = Math.sin(now / 16000) * 2; mill.rotation.z = -now / 1800; flow.offset.y = (now / 1400) % 1; balloons.forEach((b, i) => { b.g.position.y = b.y + Math.sin(now / 2300 + i * 2) * 0.18; }); }

    if (hatch) {
      const t = (now - hatch.t0) / 1000, p = smooth(clamp(t / HOP));
      while (KNOCKS[hatch.knocks] <= t) { chips(hatch.kind, 10 + hatch.knocks * 14, 0, now); hatch.sound(150 + hatch.knocks * 60, 0, 0.18, 0.35); hatch.knocks++; }
      const since = hatch.knocks ? t - KNOCKS[hatch.knocks - 1] : 1, shake = Math.exp(-since * 7) * Math.sin(since * 42) * (0.12 + hatch.knocks * 0.05);
      const swell = t > KNOCKS[2] + 0.25 ? clamp((t - KNOCKS[2] - 0.25) / 0.3) * 0.16 : 0, s = 1.15 + (BIG - 1.15) * p;
      hero.position.set(0, base.y + Math.sin(p * Math.PI) * 0.8, RAD + (base.z - RAD) * p);
      hero.rotation.set(0, (1 - p) * 1.2, shake);
      hero.scale.set(s * (1 + swell), s * (1 - swell * 0.4), s * (1 + swell));
      if (hatch.tier && t > KNOCKS[0]) { // แสงบอกระดับลอดออกมาก่อนไข่แตก
        rays.visible = true; rays.position.set(0, 1.2, base.z - 1.1); rays.rotation.z = t * 0.9;
        rays.scale.setScalar(clamp((t - KNOCKS[0]) / (BURST - KNOCKS[0])) * (0.5 + hatch.tier * 0.2));
      }
      if (t >= BURST) { const { done, sound } = hatch; hatch = null; sound(90, 0, 0.5, 0.5); done(); }
    }
    if (mode === "won") {
      const t = calm ? 9 : (now - wonAt) / 1000, up = calm ? 0 : Math.abs(Math.sin(t * 4.2)) * 0.32 * Math.exp(-t * 0.25);
      pet.position.set(0, base.y + up, base.z);
      pet.scale.setScalar(1.02 * bounce(clamp(t / 0.35)));
      pet.rotation.y = calm ? 0 : Math.sin(t * 1.7) * 0.3;
      rays.position.set(0, 0.95, base.z - 1.1);
      rays.rotation.z = calm ? 0 : t * 0.35;
      rays.scale.setScalar(clamp(t / 0.5));
      const near = 5, scale = Math.min((halfW * near * 2 * 0.9) / 3.2, halfH * near * 2 * 0.18);
      title.mesh.position.set(0, halfH * near * 0.31, -near);
      title.mesh.scale.setScalar(Math.max(0.01, scale * bounce(clamp((t - 0.15) / 0.4))));
      title.mesh.visible = t > 0.15;
    }
    if (bits.visible) {
      bitList.forEach((b, i) => {
        const t = (now - b.t0) / 1000, y = b.y + b.vy * t - 6 * t * t;
        dummy.position.set(b.x + b.vx * t, Math.max(0.06, y), b.z + b.vz * t);
        dummy.rotation.set(y > 0.06 ? b.r + t * 5 : 0, b.r, 0);
        dummy.scale.setScalar(b.s * clamp((3.2 - t) * 2));
        dummy.updateMatrix();
        bits.setMatrixAt(i, dummy.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
    }
    focus += ((mode === "hatch" || mode === "won" ? 1 : 0) - focus) * (calm ? 1 : Math.min(1, dt * 4));
    const sway = calm || mode !== "idle" ? 0 : Math.sin(now / 3000) * 0.3, away = dist * (1 - focus * 0.08);
    camera.position.set(sway, 1.3 + away * 0.2, RAD + away);
    camera.lookAt(0, 1.15, RAD);
    if (w && h) renderer.render(scene, camera);
    ring.settle();
  }
  requestAnimationFrame(frame);
  document.fonts?.load("600 40px Mitr", "กA").then(() => faces.forEach((f) => print(f.sign, f.e, GREEN))).catch(() => {});

  return {
    idle(entries) { hide(); ring.idle(entries); },
    run(...args) { hide(); return ring.run(...args); },
    kind: (i) => { faces.forEach((f) => { f.kind = i; f.egg.geometry = eggs[i]; }); }, // ใช้ตอนตรวจหน้าตาไข่ทีละธีม
    reveal, win, front: () => ring.front().e,
    hatching: () => !!hatch,
    info: () => renderer.info.render,
  };
};
