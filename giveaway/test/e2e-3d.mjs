// หน้าสุ่ม 3D เปิดเป็นไฟล์เดี่ยว: node test/e2e-3d.mjs host3d | host-egg
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const FILE = process.argv[2] ?? "host3d";
const OUT = "/tmp/shots-" + FILE;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function check(tag, viewport, extra = {}) {
  const page = await (await browser.newContext({ viewport, ...extra })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text()));
  const shot = (n) => page.screenshot({ path: `${OUT}/${tag}-${n}.png`, timeout: 60000 });
  await page.goto(pathToFileURL(`public/${FILE}.html`).href);
  assert.ok(await page.evaluate(() => !!window.stage3d), "3D ไม่ทำงาน");
  await shot("empty");
  await page.click("#sample");
  await page.fill("#paste", "ชื่อที่ยาวมากๆ ของคนที่ชอบตั้งชื่อยาวใน");
  await page.click("#add");
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1500);
  await shot("idle");
  for (let i = 0; i < 2; i++) {
    await page.click(i ? "#again" : "#go");
    if (!i) {
      const fps = await page.evaluate(() => new Promise((done) => { let n = 0; const t0 = performance.now(); (function f(t) { n++; t - t0 < 2000 ? requestAnimationFrame(f) : done(n / 2); })(t0); }));
      console.log(tag, "ภาพต่อวินาทีตอนหมุน (วาดด้วย CPU ล้วน)", fps);
      await shot("spin");
    }
    if (!i && FILE === "host-egg" && tag !== "calm") {
      await page.waitForFunction(() => window.stage3d.hatching(), null, { timeout: 60000 });
      await page.waitForTimeout(1200);
      await shot("hatch");
      assert.equal(await page.locator("#wins li").count(), 0, "ผลหลุดก่อนไข่ฟัก");
    }
    await page.waitForFunction(() => !document.getElementById("winner").hidden, null, { timeout: 60000 });
    const [front, won] = await page.evaluate(() => [window.stage3d.front().name, document.querySelector("#winner .nm").textContent]);
    assert.equal(front, won, "ใบหน้าสุดไม่ตรงกับผล");
  }
  await page.waitForTimeout(900);
  await shot("won");
  assert.equal(await page.locator("#pool li").count(), 19);
  await page.click("#go");
  await page.waitForTimeout(800);
  await shot("after");
  const info = await page.evaluate(() => ({ calls: window.stage3d.info().calls, tris: window.stage3d.info().triangles }));
  assert.deepEqual(errors, []);
  console.log(tag, "ผ่าน", info);
}
await Promise.all([
  check("tall", { width: 540, height: 960 }),
  check("wide", { width: 1280, height: 720 }),
  check("calm", { width: 390, height: 844 }, { reducedMotion: "reduce" }),
]);
await browser.close();
