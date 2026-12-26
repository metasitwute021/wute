// ลำดับชื่อบนวงที่หมุน ใช้ร่วมกันทุกฉาก 3D: ฉากวาดเอง ส่วนนี้บอกว่าช่องไหนถือชื่อใคร
window.fitText = (c, text, font, size, min, width) => {
  for (; size > min; size -= 2) { c.font = font(size); if (c.measureText(text).width <= width) return text; }
  c.font = font(size);
  if (c.measureText(text).width <= width) return text;
  const parts = [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text)].map((x) => x.segment);
  while (parts.length > 1 && c.measureText(parts.join("") + "…").width > width) parts.pop();
  return parts.join("") + "…";
};

// faces: ช่องบนวง, print(face): ฉากวาดชื่อใหม่ลงช่อง, speed: ช่องต่อวินาทีตอนรอชื่อ
window.makeRing = (faces, print, speed) => {
  const N = faces.length;
  let offset = 0, mode = "idle", list = [], known = new Set(), fresh = [], cursor = 0, plan = null, spin = null;
  faces.forEach((f) => Object.assign(f, { k: null, e: null, pop: 0 }));
  const next = () => (fresh.length ? fresh.shift() : list.length ? list[cursor++ % list.length] : null);
  const put = (f, e) => { f.e = e; print(f); };
  const front = () => faces[((Math.round(offset) % N) + N) % N];
  return {
    get offset() { return offset; },
    get mode() { return mode; },
    set mode(m) { mode = m; },
    front,
    idle(entries) {
      const was = mode, now = new Set(entries);
      mode = "idle"; plan = null;
      fresh = fresh.filter((e) => now.has(e));
      const added = entries.filter((e) => !known.has(e));
      known = now; list = entries;
      if (was !== "idle" || faces.some((f) => (f.e && !now.has(f.e)) || (!f.e && entries.length))) {
        cursor = Math.max(0, entries.length - N);
        [...faces].sort((a, b) => Math.abs(a.k - offset) - Math.abs(b.k - offset)).forEach((f) => put(f, next()));
      } else if (added.length) {
        // ชื่อใหม่เด้งขึ้นช่องหน้าทันที คนดูจะได้เห็นชื่อตัวเอง
        fresh.push(...added.slice(-20));
        const f = front();
        f.pop = 1;
        put(f, fresh.pop());
      }
    },
    run(won, pool, ms, tick) {
      mode = "spin"; fresh = [];
      const from = offset, to = Math.round(offset) + Math.ceil(56 / N) * N + 2;
      const others = pool.length > 1 ? pool.filter((e) => e !== won) : pool;
      plan = (k) => (k === to ? won : others[Math.floor(Math.random() * others.length)]);
      faces.forEach(print);
      return new Promise((done) => { spin = { from, to, ms, tick, done, t0: null, last: Math.round(from) }; });
    },
    step(now, dt, calm) {
      if (mode === "spin" && spin) {
        spin.t0 ??= now;
        const p = Math.min(1, (now - spin.t0) / spin.ms);
        offset = p === 1 ? spin.to : spin.from + (spin.to - spin.from) * (1 - (1 - p) ** 4);
        const slot = Math.round(offset);
        if (slot !== spin.last) { spin.last = slot; spin.tick(); }
      } else if (mode === "idle" && !calm) offset += dt * speed;
      faces.forEach((f, i) => {
        const k = i + N * Math.round((offset - i) / N);
        if (f.k !== k) { f.k = k; put(f, plan ? plan(k) : next()); }
        f.pop = Math.max(0, f.pop - dt * 2.5);
      });
    },
    // เรียกหลังวาดภาพแล้ว ช่องที่เห็นว่าหยุดจึงตรงกับผลเสมอ
    settle() {
      if (spin && offset === spin.to) { const { done } = spin; spin = null; done(); }
    },
  };
};
