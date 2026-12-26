// ไข่ 12 ธีมกับสัตว์ที่ฟักออกมา ปั้นเองจากบล็อกทั้งหมด: window.ZOO[i] = { egg, pet } เป็น Map "x,y,z" -> สี
{
  const INK = "#14213d", WHITE = "#ffffff";
  const box = (c, x0, x1, y0, y1, z0, z1, color) => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) c.set([x, y, z].join(), color);
  };
  const both = (fn) => { fn(-1); fn(1); };
  const spot = (x, y, z, n) => Math.sin(x * 1.3 + y * 0.9) + Math.sin(z * 1.4 - y * 1.1) + Math.sin(x * 0.8 - z) > n;
  const speck = (x, y, z, n) => ((x * 73 + y * 151 + z * 199) % 29 + 29) % 29 < n;

  /* ---------- ไข่: ลายผิว + ของตกแต่งให้จำทรงได้ ---------- */
  const TALL = 14;
  function egg(paint, extra) {
    const c = new Map();
    for (let y = 0; y < TALL; y++) {
      const t = (y + 0.5) / TALL, r = 5.4 * Math.sin(Math.PI * t) ** 0.55 * (1.12 - 0.42 * t);
      for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (x * x + z * z <= r * r) c.set([x, y, z].join(), paint(x, y, z));
    }
    extra?.(c);
    return c;
  }
  const ring = (c, r0, r1, y, color, tilt = 0) => {
    for (let x = -r1; x <= r1; x++) for (let z = -r1; z <= r1; z++) { const d = Math.hypot(x, z); if (d >= r0 && d <= r1) c.set([x, y + Math.round(x * tilt), z].join(), color(x, z)); }
  };

  /* ---------- สัตว์: ตัวป้อมทรงเดียวกัน ต่างกันที่หู เขา ปาก ปีก หาง ---------- */
  function pet({ body, belly, feet = body, arm = body, cheek, skin, extra, eye = INK, white }) {
    const c = new Map();
    const paint = skin ?? (() => body);
    for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) for (let y = 2; y <= 10; y++) {
      if (y === 10 && (Math.abs(x) > 3 || Math.abs(z) > 2)) continue;
      c.set([x, y, z].join(), paint(x, y, z));
    }
    if (belly) box(c, -2, 2, 2, 5, 4, 4, belly);
    both((s) => {
      if (white) box(c, s * 2, s * 3, 7, 8, 4, 4, WHITE);
      box(c, s * 2, s * 2, 7, 8, white ? 5 : 4, white ? 5 : 4, eye);
      if (cheek) box(c, s * 3, s * 3, 5, 5, 4, 4, cheek);
      box(c, s * 5, s * 5, 3, 6, -1, 1, arm);
      box(c, s * 2, s * 3, 0, 1, -1, 1, feet); box(c, s * 2, s * 3, 0, 0, 2, 2, feet);
    });
    extra?.(c);
    // มงกุฎผู้ชนะ มีทุกตัว
    box(c, -2, 2, 11, 11, -1, 1, "#ffcf24");
    for (const x of [-2, 0, 2]) box(c, x, x, 12, x ? 12 : 13, 1, 1, "#ffcf24");
    for (const x of [-2, 2]) box(c, x, x, 12, 12, -1, -1, "#ffcf24");
    c.set("0,11,2", "#ff4f9a");
    return c;
  }
  const ears = (c, color, inner, h = 3) => both((s) => { box(c, s * 3, s * 4, 11, 9 + h, -1, 0, color); box(c, s * 4, s * 4, 10 + h, 10 + h, -1, 0, color); box(c, s * 3, s * 3, 11, 10 + h - 2, 1, 1, inner); });
  const wings = (c, color, tip) => both((s) => { for (let i = 0; i < 5; i++) box(c, s * (5 + i), s * (5 + i), 5 + Math.min(i, 3), 8 + i - (i > 3 ? 1 : 0), -2, -2, i % 2 ? tip : color); });

  window.ZOO = [
    { // ฟาร์ม: ลูกเจี๊ยบ
      egg: egg((x, y, z) => (spot(x, y, z, 1) ? "#f59a3c" : "#fff0cf")),
      pet: pet({ body: "#ffe14a", belly: "#fff6c2", feet: "#f08a2c", arm: "#f5b81f", cheek: "#ff8fb0", extra: (c) => box(c, -1, 1, 6, 6, 4, 5, "#f08a2c") }),
    },
    { // ภูเขาไฟ: มังกรลาวา
      egg: egg((x, y, z) => (Math.abs(Math.sin(x * 0.7 + y * 0.55) + Math.sin(z * 0.8 - y * 0.5)) < 0.32 ? "#ff8a1f" : y < 2 ? "#ff5a1f" : "#3b3440"),
        (c) => { box(c, -1, 1, 14, 14, -1, 1, "#ff5a1f"); box(c, 0, 0, 15, 16, 0, 0, "#ffcf24"); box(c, 1, 1, 15, 15, 0, 0, "#ff8a1f"); }),
      pet: pet({ body: "#40343f", belly: "#ff8a1f", feet: "#ff5a1f", arm: "#40343f", eye: "#ffd23a",
        skin: (x, y, z) => (speck(x, y, z, 5) ? "#ff6a1f" : "#40343f"),
        extra: (c) => { box(c, -2, 2, 5, 6, 4, 5, "#574852"); both((s) => { c.set([s, 6, 6].join(), "#ff8a1f"); box(c, s * 4, s * 4, 11, 13, -1, -1, "#ffb03a"); box(c, s * 5, s * 5, 13, 14, -1, -1, "#ffb03a"); }); wings(c, "#c9341f", "#ff6a1f"); } }),
    },
    { // หิมะ: เพนกวิน
      egg: egg((x, y, z) => (y > 9 + ((x + z + 20) % 3) - 1 ? "#ffffff" : y < 4 ? "#7fd0f7" : speck(x, y, z, 3) ? "#ffffff" : "#bfe8fb"),
        (c) => { for (const [x, z, h] of [[-3, 0, 2], [0, 0, 4], [3, 1, 3]]) box(c, x, x, 12, 12 + h, z, z, "#8fe0ff"); }),
      pet: pet({ body: "#26375c", belly: "#ffffff", feet: "#ff9a2e", arm: "#1c2947", cheek: "#ffb3c7", white: true,
        extra: (c) => { box(c, -3, 3, 5, 5, 4, 4, "#ffffff"); box(c, -1, 1, 6, 6, 4, 6, "#ff9a2e"); box(c, -4, 4, 4, 4, -3, 4, "#e8413c"); box(c, 3, 3, 1, 3, 4, 5, "#e8413c"); } }),
    },
    { // อวกาศ: แมวดาว
      egg: egg((x, y, z) => (speck(x, y, z, 3) ? "#fff3b0" : y % 6 === 2 ? "#7a4bd8" : "#2c2468"),
        (c) => ring(c, 7, 8.4, 6, (x, z) => ((x + z) % 2 ? "#7ff0ff" : "#ff8fe0"), 0.2)),
      pet: pet({ body: "#4a37a8", belly: "#c9b8ff", feet: "#362683", cheek: "#ff8fe0", white: true, eye: "#1b1445",
        skin: (x, y, z) => (speck(x, y, z, 3) ? "#fff3b0" : "#4a37a8"),
        extra: (c) => { ears(c, "#4a37a8", "#ff8fe0"); box(c, 0, 0, 6, 6, 4, 4, "#ff8fe0"); box(c, 0, 0, 3, 3, -8, -4, "#4a37a8"); box(c, 0, 0, 4, 7, -8, -8, "#7ff0ff"); } }),
    },
    { // ทะเลลึก: ลูกฉลาม
      egg: egg((x, y) => { const w = y + Math.round(Math.sin(x * 0.9) * 1.2); return w % 5 === 0 ? "#d8f6ff" : y < 6 ? "#1767b8" : "#2f9be8"; },
        (c) => { box(c, 0, 0, 13, 14, -3, 1, "#1767b8"); box(c, 0, 0, 15, 16, -3, -1, "#1767b8"); both((s) => box(c, s * 6, s * 8, 5, 5, -1, 0, "#1767b8")); }),
      pet: pet({ body: "#3b8fd6", belly: "#eef8ff", feet: "#2a6fae", arm: "#2a6fae", white: true,
        extra: (c) => { box(c, -3, 3, 4, 5, 4, 5, "#7a1f35"); for (let x = -3; x <= 3; x += 2) { c.set([x, 5, 6].join(), WHITE); c.set([x + (x < 3 ? 1 : 0), 4, 6].join(), WHITE); } box(c, 0, 0, 9, 14, -5, -3, "#2a6fae"); box(c, 0, 0, 12, 14, -6, -6, "#2a6fae"); both((s) => box(c, s * 6, s * 8, 4, 4, -1, 0, "#2a6fae")); } }),
    },
    { // ป่า: จิ้งจอก
      egg: egg((x, y, z) => (y < 4 ? "#ffffff" : y === 7 || y === 8 ? "#ffe1c4" : "#f2762e"),
        (c) => both((s) => { box(c, s * 2, s * 4, 11, 12, 0, 0, "#f2762e"); box(c, s * 3, s * 3, 13, 14, 0, 0, "#5a2f22"); })),
      pet: pet({ body: "#f2762e", belly: "#ffffff", feet: "#5a2f22", arm: "#d9601d", cheek: "#ffffff",
        extra: (c) => { ears(c, "#f2762e", "#5a2f22", 4); box(c, -2, 2, 5, 6, 4, 5, WHITE); box(c, 0, 0, 6, 6, 6, 6, INK); box(c, -1, 1, 3, 5, -7, -4, "#f2762e"); box(c, -1, 1, 5, 7, -8, -7, WHITE); } }),
    },
    { // พงไพร: เสือ
      egg: egg((x, y, z) => ((y + (Math.abs(x) >> 1)) % 4 === 0 ? "#2b2230" : y < 3 ? "#fff0d6" : "#ffa22e"),
        (c) => { box(c, 0, 0, 14, 15, 0, 0, "#2f9e3a"); both((s) => { box(c, s, s * 3, 15, 15, 0, 0, "#46c24f"); box(c, s * 4, s * 4, 14, 14, 0, 0, "#46c24f"); }); }),
      pet: pet({ body: "#ffa22e", belly: "#fff6e6", feet: "#fff6e6", cheek: "#ffc9d4",
        skin: (x, y, z) => ((Math.abs(x) > 2 || z < 0) && y % 3 === 0 ? "#2b2230" : "#ffa22e"),
        extra: (c) => { both((s) => { box(c, s * 4, s * 5, 10, 12, -1, 0, "#ffa22e"); c.set([s * 4, 11, 1].join(), "#ff9db4"); }); box(c, -2, 2, 5, 6, 4, 5, "#fff6e6"); box(c, 0, 0, 6, 6, 6, 6, "#e0577b"); for (let i = 0; i < 6; i++) box(c, 0, 0, 3 + (i > 3 ? i - 3 : 0), 3 + (i > 3 ? i - 3 : 0), -4 - i, -4 - i, i % 2 ? "#2b2230" : "#ffa22e"); } }),
    },
    { // ทะเลทราย: อูฐ
      egg: egg((x, y) => (y % 5 === 1 ? "#a8713a" : y % 5 === 2 ? "#c99250" : "#ecc98a"),
        (c) => { box(c, 5, 7, 4, 5, 0, 1, "#3f9e4d"); box(c, 7, 7, 6, 8, 0, 1, "#3f9e4d"); box(c, -7, -5, 6, 7, 0, 1, "#3f9e4d"); box(c, -7, -7, 8, 9, 0, 1, "#3f9e4d"); c.set("7,9,0", "#ff6fb1"); }),
      pet: pet({ body: "#dba864", belly: "#f6ddb0", feet: "#8a5a2c", arm: "#c98f4b", cheek: "#ffb38a", white: true,
        extra: (c) => { box(c, -3, 3, 4, 6, 4, 6, "#f0cb91"); both((s) => { c.set([s * 2, 6, 7].join(), "#8a5a2c"); box(c, s * 5, s * 5, 9, 10, 0, 0, "#c98f4b"); }); box(c, -2, 2, 7, 11, -6, -4, "#c98f4b"); box(c, -1, 1, 12, 12, -6, -4, "#a8713a"); box(c, -4, 4, 6, 6, -3, 3, "#e8413c"); } }),
    },
    { // ดึกดำบรรพ์: ไดโนเสาร์
      egg: egg((x, y, z) => (spot(x, y, z, 1.1) ? "#7fae4a" : "#efe6cf"),
        (c) => { ring(c, 5, 7.5, 0, (x, z) => ((x * 3 + z) % 3 ? "#a87b45" : "#7d5629")); ring(c, 6, 8, 1, (x, z) => ((x + z * 2) % 3 ? "#8f6535" : "#c79a5f")); }),
      pet: pet({ body: "#5fae45", belly: "#e8f0b8", feet: "#4a8f35", arm: "#4a8f35", eye: "#14213d", white: true,
        skin: (x, y, z) => (spot(x, y, z, 1.5) ? "#4a8f35" : "#5fae45"),
        extra: (c) => { box(c, -3, 3, 4, 6, 4, 6, "#5fae45"); for (let x = -3; x <= 3; x += 2) c.set([x, 3, 6].join(), WHITE); both((s) => c.set([s, 6, 7].join(), INK)); for (const y of [3, 6, 9]) box(c, 0, 0, y, y + 1, -5, -4, "#ffb03a"); box(c, -1, 1, 2, 3, -7, -4, "#5fae45"); box(c, 0, 0, 2, 2, -9, -8, "#4a8f35"); } }),
    },
    { // ซากุระ: กวาง
      egg: egg((x, y, z) => { const u = ((x + 20) % 6) - 2, v = (y % 6) - 2; return u === 0 && v === 0 ? "#ffcf24" : Math.abs(u) + Math.abs(v) === 1 && z > -2 ? "#ff6fb1" : y > 11 ? "#ff9fd0" : "#fff4fa"; },
        (c) => both((s) => { box(c, s * 5, s * 7, 9, 9, 0, 0, "#7a4a35"); box(c, s * 7, s * 8, 10, 11, -1, 1, "#ff9fd0"); })),
      pet: pet({ body: "#d99a6c", belly: "#fff1e2", feet: "#7a4a35", cheek: "#ff8fc0", white: true,
        skin: (x, y, z) => (z < 1 && speck(x, y, z, 5) ? "#fff1e2" : "#d99a6c"),
        extra: (c) => { box(c, -2, 2, 5, 6, 4, 5, "#fff1e2"); box(c, 0, 0, 6, 6, 6, 6, "#7a4a35"); both((s) => { box(c, s * 5, s * 6, 9, 9, 0, 0, "#d99a6c"); box(c, s * 3, s * 3, 11, 14, 0, 0, "#7a4a35"); box(c, s * 4, s * 5, 13, 13, 0, 0, "#7a4a35"); box(c, s * 5, s * 6, 14, 15, 0, 1, "#ff8fc8"); box(c, s * 3, s * 4, 15, 16, 0, 1, "#ffb3da"); }); } }),
    },
    { // บึง: กบ
      egg: egg((x, y, z) => (y < 5 ? "#38a7c9" : speck(x, y, z, 4) ? "#9be86a" : "#46b84f"),
        (c) => { ring(c, 6, 7.4, 4, (x, z) => (x > 2 && Math.abs(z) < 2 ? "#38a7c9" : "#2f9440")); box(c, -1, 1, 14, 14, -1, 1, "#ff8fc8"); box(c, 0, 0, 15, 15, 0, 0, "#ffe14a"); }),
      pet: pet({ body: "#4cc24f", belly: "#e6f8b5", feet: "#2f9440", arm: "#2f9440", cheek: "#ff9db4", eye: "#4cc24f",
        extra: (c) => { both((s) => { box(c, s * 2, s * 4, 10, 12, 1, 3, "#4cc24f"); box(c, s * 3, s * 4, 11, 12, 4, 4, WHITE); box(c, s * 3, s * 3, 11, 12, 5, 5, INK); box(c, s * 4, s * 5, 0, 0, 1, 3, "#2f9440"); }); box(c, -3, 3, 6, 6, 4, 4, "#1f6f2f"); } }),
    },
    { // วิหารโบราณ: โกเลมคริสตัล
      egg: egg((x, y, z) => (z > 2 && Math.abs(x) + Math.abs(y - 6) < 3 ? "#8dffb0" : z > 2 && Math.abs(x) + Math.abs(y - 6) === 3 ? "#3c4654" : y > 10 && spot(x, y, z, 0) ? "#5fae45" : (y % 4 === 0 || (x + (y >> 2) * 3 + 20) % 6 === 0) ? "#69758a" : "#95a1b5"),
        (c) => { for (const [x, z, h] of [[-4, 0, 3], [0, -2, 4], [4, 0, 2]]) { box(c, x, x, 11, 11 + h, z, z, "#4fe08a"); box(c, x, x, 12 + h, 12 + h, z, z, "#c9ffdc"); } }),
      pet: pet({ body: "#8b97ab", feet: "#69758a", arm: "#69758a", eye: "#6dffa5",
        skin: (x, y, z) => (y > 8 && spot(x, y, z, 0.2) ? "#5fae45" : (x + y * 2 + 20) % 7 === 0 ? "#69758a" : "#8b97ab"),
        extra: (c) => { box(c, -1, 1, 3, 5, 4, 4, "#4fe08a"); c.set("0,4,5", "#d9ffe6"); box(c, -3, 3, 9, 9, 4, 4, "#69758a"); both((s) => { box(c, s * 5, s * 7, 1, 7, -1, 2, "#7b879b"); box(c, s * 5, s * 6, 8, 8, -1, 1, "#5fae45"); box(c, s * 6, s * 6, 9, 11, 0, 0, "#4fe08a"); }); } }),
    },
  ];
}
