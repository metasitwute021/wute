// วงล้อตั๋ว 3D: หน้าสุ่มเรียก makeStage3d() ถ้าเครื่องวาด 3D ไม่ได้จะคืน null แล้วใช้แบบ 2D แทน
window.makeStage3d = (stage, calm) => {
  const T = window.THREE;
  const FACES = 14, W = 3.5, H = 0.8, R = 2.02, STEP = (Math.PI * 2) / FACES;
  const BLUE = "#1d2fd1", INK = "#0b1145", YELLOW = "#ffd60a", PINK = "#ff6fa3";
  const FONT = 'Mitr,"Noto Sans Thai",sans-serif';

  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.domElement.className = "gl";
  renderer.domElement.setAttribute("aria-hidden", "true");
  stage.prepend(renderer.domElement);
  stage.classList.add("d3");

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  scene.add(new T.AmbientLight("#fff", 1.7));
  const sun = new T.DirectionalLight("#fff", 2.2);
  sun.position.set(-3, 5, 9);
  scene.add(sun);
  const lambert = (color) => new T.MeshLambertMaterial({ color });

  /* ---------- ตั๋ว ---------- */
  function ticketGeometry(w, h, depth) {
    const n = h * 0.13, s = new T.Shape();
    s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, -n);
    s.absarc(w / 2, 0, n, -Math.PI / 2, Math.PI / 2, true);
    s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, n);
    s.absarc(-w / 2, 0, n, Math.PI / 2, -Math.PI / 2, true);
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    // แยกด้านหลังออก ชื่อจะได้ไม่กลับด้านตอนตั๋วพลิก
    const [caps, side] = g.groups;
    g.clearGroups();
    g.addGroup(0, caps.count / 2, 2);
    g.addGroup(caps.count / 2, caps.count / 2, 0);
    g.addGroup(side.start, side.count, 1);
    return g;
  }
  function makeTicket(w, h, depth, px) {
    const canvas = document.createElement("canvas");
    canvas.width = px; canvas.height = Math.round((px * h) / w);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mesh = new T.Mesh(ticketGeometry(w, h, depth), [new T.MeshLambertMaterial({ map }), lambert("#d9a800"), lambert(YELLOW)]);
    return { mesh, canvas, map };
  }
  function fit(c, text, weight, size, min, width) {
    for (; size > min; size -= 2) { c.font = `${weight} ${size}px ${FONT}`; if (c.measureText(text).width <= width) break; }
    c.font = `${weight} ${size}px ${FONT}`;
    if (c.measureText(text).width <= width) return text;
    const parts = [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text)].map((x) => x.segment);
    while (parts.length > 1 && c.measureText(parts.join("") + "…").width > width) parts.pop();
    return parts.join("") + "…";
  }
  function print(t, e, color) {
    const c = t.canvas.getContext("2d"), w = t.canvas.width, h = t.canvas.height;
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    if (e) {
      const cut = w * 0.82;
      c.fillStyle = INK; c.textBaseline = "middle"; c.textAlign = "left";
      const name = fit(c, e.name, 600, h * 0.46, h * (t === hero ? 0.13 : 0.24), cut - w * 0.11);
      c.fillText(name, w * 0.07, h * (e.id ? 0.42 : 0.53));
      if (e.id) { const id = fit(c, e.id, 500, h * 0.19, h * 0.14, cut - w * 0.11); c.fillText(id, w * 0.07, h * 0.78); }
      c.textAlign = "center";
      const no = fit(c, String(e.no), 500, h * 0.3, h * 0.1, w * 0.09);
      c.fillText(no, w * 0.881, h * 0.53);
      c.strokeStyle = INK; c.lineWidth = Math.max(3, h * 0.018); c.setLineDash([h * 0.07, h * 0.055]);
      c.beginPath(); c.moveTo(cut, h * 0.14); c.lineTo(cut, h * 0.88); c.stroke();
    }
    t.map.needsUpdate = true;
  }

  /* ---------- วงล้อ ---------- */
  const rig = new T.Group(), drum = new T.Group();
  scene.add(rig); rig.add(drum);
  const core = new T.Mesh(new T.CylinderGeometry(R - 0.12, R - 0.12, W + 0.1, FACES), lambert("#1523a3"));
  core.rotation.z = Math.PI / 2;
  drum.add(core);
  const faces = Array.from({ length: FACES }, () => {
    const t = makeTicket(W, H, 0.06, 896);
    drum.add(t.mesh);
    return { ...t, k: null, e: null, pop: 0 };
  });
  const BULBS = 28, bulbs = new T.InstancedMesh(new T.SphereGeometry(0.075, 10, 8), new T.MeshBasicMaterial(), BULBS * 2);
  const wheel = new T.Group(), dummy = new T.Object3D(), lit = new T.Color("#fff6c8"), dim = new T.Color("#b8447a");
  drum.add(wheel);
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + 0.16);
    const rim = new T.Mesh(new T.TorusGeometry(R + 0.08, 0.15, 10, 56), lambert(PINK));
    rim.rotation.y = Math.PI / 2; rim.position.x = x;
    wheel.add(rim);
    for (let i = 0; i < 4; i++) {
      const spoke = new T.Mesh(new T.BoxGeometry(0.08, R * 2, 0.16), lambert(PINK));
      spoke.position.x = x; spoke.rotation.x = (i * Math.PI) / 4;
      wheel.add(spoke);
    }
    for (let i = 0; i < BULBS; i++) {
      const a = (i / BULBS) * Math.PI * 2;
      dummy.position.set(x, Math.sin(a) * (R + 0.22), Math.cos(a) * (R + 0.22));
      dummy.updateMatrix();
      bulbs.setMatrixAt((side > 0 ? BULBS : 0) + i, dummy.matrix);
    }
    // ขาตั้งกับลูกศรชี้ช่องที่ถูกเลือก
    for (const lean of [-1, 1]) {
      const leg = new T.Mesh(new T.BoxGeometry(0.16, 3.5, 0.2), lambert("#fff"));
      leg.position.set(side * (W / 2 + 0.42), -1.55, lean * 0.75); leg.rotation.x = -lean * 0.45;
      rig.add(leg);
    }
    const arrow = new T.Mesh(new T.ConeGeometry(0.2, 0.42, 4), lambert("#fff"));
    arrow.position.set(side * (W / 2 + 0.12), 0, R + 0.36); arrow.rotation.z = side * (Math.PI / 2);
    rig.add(arrow);
  }
  wheel.add(bulbs);
  const floor = new T.Mesh(new T.CircleGeometry(4.2, 48), new T.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.15;
  rig.add(floor);

  /* ---------- ใบผู้ชนะกับกระดาษโปรย ---------- */
  const hero = makeTicket(W, 1.5, 0.08, 1400);
  hero.mesh.visible = false;
  // ติดกับกล้อง ใบผู้ชนะจึงอยู่กลางจอเสมอ
  camera.add(hero.mesh); scene.add(camera);
  const BITS = 140, bits = new T.InstancedMesh(new T.PlaneGeometry(0.12, 0.2), new T.MeshBasicMaterial({ side: T.DoubleSide }), BITS);
  const rain = Array.from({ length: BITS }, (_, i) => {
    bits.setColorAt(i, new T.Color([YELLOW, "#fff", BLUE][i % 3]));
    return { x: Math.random() - 0.5, z: Math.random() * 3, d: Math.random() * 1.2, v: 2 + Math.random() * 1.6, r: Math.random() * 9 };
  });
  bits.visible = false; bits.frustumCulled = false;
  scene.add(bits);

  /* ---------- สถานะ ---------- */
  let offset = 0, mode = "idle", list = [], known = new Set(), fresh = [], cursor = 0, plan = null, spin = null, wonAt = 0, away = 0;
  const colorNow = () => (mode === "spin" ? "#ffffff" : YELLOW);
  const next = () => (fresh.length ? fresh.shift() : list.length ? list[cursor++ % list.length] : null);
  function assign(f, k) {
    f.k = k;
    f.e = plan ? plan(k) : next();
    print(f, f.e, colorNow());
  }
  const slotOf = (i) => i + FACES * Math.round((offset - i) / FACES);
  const front = () => faces[((Math.round(offset) % FACES) + FACES) % FACES];

  function idle(entries) {
    if (mode === "won") { hero.mesh.visible = bits.visible = false; }
    const was = mode, gone = new Set(entries);
    mode = "idle"; plan = null;
    fresh = fresh.filter((e) => gone.has(e));
    const added = entries.filter((e) => !known.has(e));
    known = gone; list = entries;
    const refill = was !== "idle" || faces.some((f) => (f.e && !gone.has(f.e)) || (!f.e && entries.length));
    if (refill) {
      cursor = Math.max(0, entries.length - FACES);
      const near = [...faces].sort((a, b) => Math.abs(a.k - offset) - Math.abs(b.k - offset));
      near.forEach((f) => { f.e = next(); print(f, f.e, YELLOW); });
    } else {
      // ชื่อใหม่เด้งขึ้นใบหน้าทันที คนดูจะได้เห็นชื่อตัวเอง
      fresh.push(...added.slice(-20));
      if (fresh.length) { const f = front(); f.e = fresh.pop(); f.pop = 1; print(f, f.e, YELLOW); }
    }
  }

  function run(won, pool, ms, tick) {
    hero.mesh.visible = bits.visible = false;
    mode = "spin"; fresh = [];
    const from = offset, to = Math.round(offset) + FACES * 4 + 2;
    const others = pool.length > 1 ? pool.filter((e) => e !== won) : pool;
    plan = (k) => (k === to ? won : others[Math.floor(Math.random() * others.length)]);
    for (const f of faces) print(f, f.e, "#ffffff");
    return new Promise((done) => { spin = { from, to, ms, tick, done, t0: null, last: Math.round(from) }; });
  }

  function win(e) {
    print(hero, e, YELLOW);
    mode = "won"; wonAt = performance.now();
    hero.mesh.visible = true; bits.visible = !calm;
  }

  /* ---------- วาด ---------- */
  let dist = 12, w = 0, h = 0, halfW = 2, halfH = 1;
  function resize() {
    w = stage.clientWidth; h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    dist = Math.max(4.75 / (2 * tan * camera.aspect), 5.2 / (2 * tan * 0.56)) + R;
    halfW = tan * camera.aspect; halfH = tan;
    // ยกวงล้อขึ้นเหนือกลางจอ เพราะครึ่งล่างของไลฟ์มีแชตบัง
    camera.setViewOffset(w, h, 0, h * 0.055, w, h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  const ease = (p) => 1 - (1 - p) ** 3, clamp = (x) => Math.min(1, Math.max(0, x));
  let before = 0, shown = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    // ตอนรอชื่อวาดแค่ 30 ภาพต่อวินาที เหลือแรงเครื่องให้โปรแกรมไลฟ์
    if (mode === "idle" && now - shown < 30) return;
    shown = now;
    const dt = Math.min(0.1, (now - before) / 1000);
    before = now;

    if (mode === "spin" && spin) {
      spin.t0 ??= now;
      const p = clamp((now - spin.t0) / spin.ms);
      offset = p === 1 ? spin.to : spin.from + (spin.to - spin.from) * (1 - (1 - p) ** 4);
      const slot = Math.round(offset);
      if (slot !== spin.last) { spin.last = slot; spin.tick(); }
    } else if (mode === "idle" && !calm) offset += dt * 0.45;

    faces.forEach((f, i) => {
      const k = slotOf(i), a = (k - offset) * STEP;
      if (f.k !== k) assign(f, k);
      f.pop = Math.max(0, f.pop - dt * 2.5);
      const r = R + Math.sin(f.pop * Math.PI) * 0.35;
      f.mesh.position.set(0, Math.sin(a) * r, Math.cos(a) * r);
      f.mesh.rotation.x = -a;
    });
    wheel.rotation.x = offset * STEP;
    const beat = Math.floor(now / (mode === "spin" ? 90 : 450));
    for (let i = 0; i < BULBS * 2; i++) bulbs.setColorAt(i, (i + beat) % 2 ? lit : dim);
    bulbs.instanceColor.needsUpdate = true;

    away += ((mode === "won" ? 1 : 0) - away) * (calm ? 1 : Math.min(1, dt * 5));
    rig.position.set(0, -away * 1.6, -away * 5);
    const sway = calm || mode === "spin" ? 0 : Math.sin(now / 2600) * 0.16;
    camera.position.set(Math.sin(sway) * dist, 1.1, Math.cos(sway) * dist);
    camera.lookAt(0, 0, 0);

    if (mode === "won") {
      const t = (now - wonAt) / 1000, p = calm ? 1 : ease(clamp(t / 1.1));
      const near = 6, scale = Math.min((halfW * near * 2 * 0.88) / W, (halfH * near * 2 * 0.36) / 1.5), m = hero.mesh;
      m.position.set(0, 0.12 * p, -(dist - R) + (dist - R - near) * p);
      m.scale.setScalar(0.9 + (scale - 0.9) * p);
      m.rotation.set(calm ? 0 : Math.sin(now / 1100) * 0.05 * p, (1 - p) * Math.PI * 2 + (calm ? 0 : Math.sin(now / 1500) * 0.14 * p), 0);
      if (bits.visible) {
        const wide = halfW * dist * 2.4;
        let alive = false;
        rain.forEach((b, i) => {
          const s = Math.max(0, t - b.d);
          const y = 5 - s * b.v;
          if (y > -6) alive = true;
          dummy.position.set(b.x * wide + Math.sin(s * 2 + b.r) * 0.3, y, b.z);
          dummy.rotation.set(s * 3 + b.r, s * 2, b.r);
          dummy.updateMatrix();
          bits.setMatrixAt(i, dummy.matrix);
        });
        bits.instanceMatrix.needsUpdate = true;
        bits.visible = alive;
      }
    }
    if (w && h) renderer.render(scene, camera);
    // จบหลังวาดภาพสุดท้ายแล้ว ใบที่หยุดจึงตรงกับผล
    if (spin && mode === "spin" && offset === spin.to) { const d = spin.done; spin = null; d(); }
  }
  requestAnimationFrame(frame);
  document.fonts?.load(`600 40px Mitr`, "กA").then(() => faces.forEach((f) => print(f, f.e, colorNow()))).catch(() => {});

  return { idle, run, win, front: () => front().e, info: () => renderer.info.render };
};
