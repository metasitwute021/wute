// ของรางวัลตั้งเอง ระดับไข่ และนับถอยหลัง: node test/prize.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
const page = await (await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 720 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.clock.install();
await page.goto(pathToFileURL("public/host.html").href);
const pass = async (sec) => { await page.clock.runFor(sec * 1000); await page.waitForTimeout(40); };
const text = (sel) => page.textContent(sel);
const lefts = () => page.$$eval(".left", (els) => els.map((e) => +e.value));
const draw = async (sel = "#go") => { await page.click(sel); await pass(.1); for (let i = 0; i < 40 && await page.locator("#winner").isHidden(); i++) await pass(.2); await pass(.1); };
const keep = async () => { await page.click("#go"); await pass(.1); };

// ไม่ใส่ของ = สุ่มแค่ชื่อเหมือนเดิม
await page.click("#sample"); await pass(.1);
await draw();
assert.doesNotMatch(await text("#wins"), /ได้ /);
await keep();

await page.click("#samplePrize"); await pass(.1);
assert.deepEqual(await lefts(), [6, 3, 1]);
assert.match(await text("#odds"), /สติกเกอร์ 60%, ไอเทมในเกม 30%, บัตรเติมเกม 10%/);

// เลือกของเฉพาะรอบ: คนแรกไม่อยู่ คนถัดไปต้องได้ชิ้นเดิม และตัดของแค่ชิ้นเดียว
await page.selectOption("#now", { index: 3 });
await draw();
assert.equal(await text("#title"), "ตำนานบัตรเติมเกม");
assert.deepEqual(await lefts(), [6, 3, 0]);
await draw("#again");
assert.equal(await text("#title"), "ตำนานบัตรเติมเกม");
assert.deepEqual(await lefts(), [6, 3, 0]);
await keep();
assert.ok(await page.locator("#go").isDisabled(), "ของที่เลือกหมด ห้ามสุ่ม");
assert.match(await text("#how"), /ของที่เลือกไว้หมดแล้ว/);

// กลับมาสุ่มของที่เหลือ: แจกจนหมด ได้ครบตามจำนวนพอดี
await page.selectOption("#now", "");
await pass(.1);
for (let i = 0; i < 9; i++) { await draw(); await keep(); }
assert.deepEqual(await lefts(), [0, 0, 0]);
assert.match(await text("#how"), /ของรางวัลหมดแล้ว/);
const wins = await text("#wins");
assert.equal(wins.match(/ได้ สติกเกอร์/g).length, 6); assert.equal(wins.match(/ได้ ไอเทมในเกม/g).length, 3);

// เปลี่ยนของกลางไลฟ์ + ปิดระดับไข่ + ชื่อแทรกโค้ดต้องเป็นตัวหนังสือธรรมดา
await page.locator(".prizes .name").first().fill("<img src=x>สกินเกมใหม่ ชื่อยาวหน่อย");
await page.locator(".left").first().fill("2"); await page.click("#tiers"); await pass(.1);
await page.selectOption("#now", { index: 1 });
await draw();
assert.equal(await text("#title"), "<img src=x>สกินเกมใหม่ ชื่อยาว");
assert.equal(await page.locator("#title i").count(), 0);
assert.ok(await page.evaluate(() => title.scrollWidth <= title.clientWidth + 1), "ชื่อของล้นป้าย");
assert.deepEqual(await lefts(), [1, 0, 0]);
await keep();

// นับถอยหลัง
await page.fill("#every", "2"); await page.click("#timer"); await pass(2);
assert.match(await text("#how"), /สุ่มรอบหน้าใน 1:5\d/);
await pass(121);
assert.match(await text("#how"), /ได้เวลาสุ่มแล้ว/);
await draw(); await keep();
assert.match(await text("#how"), /ของที่เลือกไว้หมดแล้ว/);
await page.locator(".left").first().fill("5"); await pass(.3);
assert.match(await text("#how"), /สุ่มรอบหน้าใน (2:00|1:5\d)/, "เก็บผลแล้วต้องเริ่มนับใหม่");

// โหลดใหม่ของยังอยู่ และเริ่มรอบใหม่แล้วของที่แจกไปไม่กลับมา
await page.reload(); await pass(.3);
assert.deepEqual(await lefts(), [5, 0, 0]);
await page.click("#reset"); await page.click("#reset"); await pass(.1);
assert.deepEqual(await lefts(), [5, 0, 0]);
assert.deepEqual(errors, []);
console.log("prize ผ่านทั้งหมด");
await browser.close();
