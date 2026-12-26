// ฉากหลังฟาร์ม ปั้นจากบล็อกทั้งหมด แต่ละก้อนคืนเป็น Map "x,y,z" -> สี แล้วรวมเป็นโมเดลเดียว เครื่องจึงวาดเบา
{
  const set = (c, x, y, z, color) => c.set([x, y, z].join(), color);
  const box = (c, x0, x1, y0, y1, z0, z1, color) => {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) set(c, x, y, z, typeof color === "function" ? color(x, y, z) : color);
  };
  const mix = (x, y, z, n) => (((x * 73 + y * 151 + z * 199) % n) + n) % n;
  const wallTop = (x) => 9 + Math.round(3 * Math.sin(x * 0.17) + 4 * Math.sin(x * 0.065));

  function land() { // หน่วยละ 0.18
    const c = new Map();
    // หน้าผา: หญ้าย้อย ชั้นดิน ก้อนหิน คริสตัล
    for (let x = -84; x <= 84; x++) {
      const top = wallTop(x), drip = 1 + mix(x, 3, 1, 3);
      for (let y = 0; y <= top; y++) {
        const checker = ((x >> 1) + (y >> 1)) % 2;
        set(c, x, y, -52, y === top ? "#74d23a" : y > top - drip ? "#57b32c" : y < 2 + mix(x, 1, 5, 2) ? (checker ? "#8f97a8" : "#7d8597") : y === 5 ? "#b9692f" : checker ? "#dd9150" : "#cf7d3b");
      }
      if (mix(x, 7, 2, 9) === 0) box(c, x, x + 1, 3, 4, -51, -51, "#a3abbb");
      if (mix(x, 5, 9, 23) === 0) { box(c, x, x, 1, 4, -51, -51, "#b06bff"); box(c, x + 1, x + 1, 1, 2, -51, -51, "#d9b3ff"); }
      if (mix(x, 2, 4, 5) === 0) set(c, x, top + 1, -52, ["#ff6fb1", "#ffffff", "#ffcf24"][mix(x, 1, 1, 3)]);
    }
    // รั้วไม้พร้อมตะปูและโคม
    for (let x = -64; x <= 64; x++) for (const y of [3, 6]) set(c, x, y, -34, mix(x, y, 0, 7) ? "#c9793a" : "#b5682e");
    for (let x = -64; x <= 64; x += 9) {
      box(c, x, x + 1, 0, 8, -34, -33, "#a85c26"); box(c, x, x + 1, 9, 9, -34, -33, "#e09a57");
      set(c, x, 3, -32, "#5b2f12"); set(c, x, 6, -32, "#5b2f12");
      if (x % 2) { box(c, x, x + 1, 10, 11, -34, -33, "#fff0a3"); box(c, x, x + 1, 12, 12, -34, -33, "#4a2a18"); }
    }
    // โรงนาแดง
    const bx = -23, bz = -46;
    box(c, bx, bx + 14, 0, 11, bz, bz + 6, (x) => (x % 2 ? "#d8433a" : "#c93a32"));
    for (let i = 0; i <= 8; i++) { box(c, bx - 1 + i, bx + 15 - i, 12 + i, 12 + i, bz, bz + 6, i > 7 ? "#5a3a34" : "#d8433a"); for (const x of [bx - 1 + i, bx + 15 - i]) box(c, x, x, 12 + i, 13 + i, bz - 1, bz + 7, "#6b4a43"); }
    box(c, bx, bx, 0, 11, bz + 7, bz + 7, "#ffffff"); box(c, bx + 14, bx + 14, 0, 11, bz + 7, bz + 7, "#ffffff"); box(c, bx, bx + 14, 11, 11, bz + 7, bz + 7, "#ffffff");
    box(c, bx + 4, bx + 10, 0, 8, bz + 7, bz + 7, "#8e2620");
    for (let i = 0; i <= 6; i++) { set(c, bx + 4 + i, 1 + i, bz + 8, "#ffffff"); set(c, bx + 10 - i, 1 + i, bz + 8, "#ffffff"); }
    box(c, bx + 4, bx + 10, 8, 8, bz + 8, bz + 8, "#ffffff"); box(c, bx + 6, bx + 8, 13, 15, bz + 7, bz + 7, "#ffe27a"); set(c, bx + 7, 14, bz + 8, "#ffffff");
    // ตัวกังหันลม (ใบพัดแยกไว้หมุน)
    for (let y = 0; y <= 21; y++) { const r = y < 8 ? 3 : 2; box(c, 17 - r, 17 + r, y, y, -46 - r, -46 + r, y % 7 === 6 ? "#e7c9a0" : "#fff6e3"); }
    box(c, 14, 20, 22, 22, -49, -43, "#c9443c"); box(c, 15, 19, 23, 23, -48, -44, "#d8534a"); box(c, 16, 18, 24, 24, -47, -45, "#e56a5f");
    box(c, 16, 18, 0, 4, -42, -42, "#8a4b22"); box(c, 17, 17, 11, 13, -43, -43, "#7fd0f7");
    // ต้นไม้ผล
    for (const [x, z, h, fruit] of [[-40, -42, 11, "#ff5a4f"], [33, -44, 13, "#ffb02e"], [52, -42, 9, "#ff5a4f"], [-58, -44, 12, "#ff9fd0"], [-31, -40, 7, "#ffb02e"]]) {
      box(c, x, x + 1, 0, h, z, z + 1, (a, y) => (y % 3 ? "#8a4b22" : "#75401d"));
      for (let a = -5; a <= 6; a++) for (let y = 0; y <= 8; y++) for (let b = -4; b <= 5; b++) {
        const d = ((a - 0.5) / 5.5) ** 2 + ((y - 4) / 4.6) ** 2 + ((b - 0.5) / 5) ** 2;
        if (d < 1) set(c, x + a, h + y, z + b, d > 0.72 && mix(a, y, b, 31) === 0 ? fruit : y > 5 ? "#5fcb4c" : y > 2 ? "#46b545" : "#2f9e3a");
      }
    }
    // พุ่มไม้ ฟาง ลังไข่ ริมรั้ว
    for (const [x, z, r] of [[-30, -30, 3], [27, -30, 3], [-50, -30, 4], [44, -30, 4], [10, -31, 2], [-10, -31, 2]]) for (let a = -r; a <= r; a++) for (let y = 0; y <= r; y++) for (let b = -r; b <= r; b++) if (a * a + y * y + b * b <= r * r + 1) set(c, x + a, y, z + b, mix(a, y, b, 13) === 0 ? "#ff8fc8" : y > r / 2 ? "#5fcb4c" : "#3aa53c");
    for (const [x, z] of [[-39, -20], [35, -22], [36, -12]]) { box(c, x, x + 7, 0, 4, z, z + 4, (a, y) => ((a + y) % 3 ? "#f2c74e" : "#dca931")); for (const a of [2, 5]) box(c, x + a, x + a, 0, 5, z - 1, z + 5, "#b5522e"); }
    // บ่อน้ำใต้น้ำตก
    for (let a = -9; a <= 9; a++) for (let b = -4; b <= 5; b++) { const d = (a / 9) ** 2 + (b / 5) ** 2; if (d <= 1) set(c, -46 + a, 0, -44 + b, d > 0.7 ? "#a3abbb" : (a + b) % 5 ? "#4cc3f2" : "#b8edff"); }
    return c;
  }

  function near() { // ของชิ้นเล็กรอบสายพาน หน่วยละ 0.09
    const c = new Map();
    for (const [x, z, w, d] of [[-4, 56, 7, 3], [2, 61, 6, 3], [-6, 66, 7, 4], [1, 72, 8, 4], [-7, 78, 8, 4]]) box(c, x, x + w, 0, 0, z, z + d, (a, y, b) => (mix(a, y, b, 5) ? "#b9c1cf" : "#a3abbb")); // แผ่นหินทางเดิน
    const mushroom = (x, z, h, cap) => { box(c, x, x + 1, 0, h, z, z + 1, "#fff0dc"); box(c, x - 2, x + 3, h + 1, h + 2, z - 2, z + 3, (a, y, b) => (mix(a, y, b, 7) ? cap : "#ffffff")); box(c, x - 1, x + 2, h + 3, h + 3, z - 1, z + 2, cap); };
    mushroom(27, 60, 2, "#f0453a"); mushroom(33, 63, 1, "#ff8a2b"); mushroom(-46, 38, 3, "#a64bf0"); mushroom(52, 32, 3, "#f0453a");
    // ตะกร้าไข่
    const basket = (x, z) => {
      for (let a = 0; a <= 10; a++) for (let b = 0; b <= 6; b++) for (let y = 0; y <= 3; y++) if (!y || !(a % 10) || !(b % 6)) set(c, x + a, y, z + b, (a + b + y) % 2 ? "#c98a46" : "#a86a2d");
      [["#ff6fb1", 2], ["#7fd0f7", 5], ["#9be86a", 8]].forEach(([color, a]) => { box(c, x + a - 1, x + a + 1, 2, 4, z + 2, z + 4, color); set(c, x + a, 5, z + 3, color); set(c, x + a, 4, z + 5, "#ffffff"); });
    };
    basket(-23, 58); basket(44, 44); basket(-58, 30);
    return c;
  }

  function pedestal() { // แท่นใต้ไข่ยักษ์ หน่วยละ 0.1
    const c = new Map();
    const stone = (x, y, z) => (mix(x, y, z, 6) ? "#9aa5ba" : "#838ea4");
    box(c, -13, 13, 0, 1, -13, 13, stone); box(c, -11, 11, 2, 3, -11, 11, stone);
    box(c, -11, 11, 3, 3, -11, 11, (x, y, z) => (Math.max(Math.abs(x), Math.abs(z)) === 11 ? "#ffcf24" : "#aab4c7"));
    for (const x of [-12, 12]) for (const z of [-12, 12]) { box(c, x, x, 2, 5, z, z, "#ffcf24"); set(c, x, 6, z, "#fff6c2"); }
    for (let i = -8; i <= 8; i += 4) { set(c, i, 1, 14, "#4fe08a"); set(c, i, 2, 12, "#ffcf24"); }
    return c;
  }

  function hills() { // เนินเขาไกลๆ หน่วยละ 0.55
    const c = new Map();
    for (let x = -46; x <= 46; x++) for (const [z, base, amp, tint] of [[-36, 5, 2, ["#7fd08c", "#86d593"]], [-44, 8, 3, ["#7dbbe0", "#83c0e4"]]]) {
      const top = Math.round(base + amp * Math.sin(x * 0.16 + z) + 2 * Math.sin(x * 0.37));
      for (let y = 0; y <= top; y++) set(c, x, y, z, y === top ? "#c9f2cf" : tint[(x + y) % 2 ? 1 : 0]);
      if (z === -44 && top > 10) box(c, x, x, top - 1, top, z, z, "#ffffff");
    }
    return c;
  }

  function clouds() { // หน่วยละ 0.3
    const c = new Map();
    for (const [x, y, s] of [[-26, 19, 1], [9, 25, 1.2], [30, 18, 1.1], [-8, 33, 0.9], [-46, 27, 1.2], [48, 30, 1]]) for (const [a, b, r] of [[0, 0, 3], [4, 1, 4], [9, 0, 3], [-4, -1, 2], [13, -1, 2]]) for (let i = -5; i <= 5; i++) for (let j = -1; j <= 5; j++) for (let k = -2; k <= 2; k++) if (i * i + j * j + k * k * 2 <= (r * s) ** 2) set(c, Math.round(x + a * s) + i, y + b + j, k, j < 0 ? "#dcefff" : "#ffffff");
    return c;
  }

  function blades() { // ใบกังหัน หน่วยละ 0.18
    const c = new Map();
    box(c, -1, 1, -1, 1, 0, 1, "#8a4b22");
    for (let i = 2; i <= 12; i++) for (const [x, y, u, v] of [[0, i, 1, 0], [0, -i, -1, 0], [i, 0, 0, -1], [-i, 0, 0, 1]]) {
      set(c, x, y, 0, "#8a4b22");
      if (i > 3) for (const k of [1, 2]) set(c, x + u * k, y + v * k, 0, i % 3 ? "#ffffff" : "#ffd9d5");
    }
    return c;
  }

  function flags() { // ธงราวเหนือรั้ว หน่วยละ 0.09
    const c = new Map(), colors = ["#ff4f9a", "#ffcf24", "#28a8f5", "#35bd2f", "#a64bf0", "#ff8a2b"];
    for (let x = -128; x <= 128; x++) {
      const sag = Math.round(5 * ((((x + 128) % 64) - 32) / 32) ** 2);
      set(c, x, sag, 0, "#4a2a18");
      const k = (x + 128) % 9;
      if (k < 7) for (let y = 1; y <= 6 - Math.abs(k - 3) * 1.6; y++) set(c, x, sag - y, 0, colors[Math.floor((x + 128) / 9) % colors.length]);
    }
    return c;
  }

  window.SCENERY = { land, near, pedestal, hills, clouds, blades, flags, falls: { x: -46 * 0.18, z: -50.4 * 0.18, top: (wallTop(-46) + 1) * 0.18 } };
}
