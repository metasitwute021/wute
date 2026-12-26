// คัดเฉพาะคนที่ยังอยู่ในไลฟ์ + ผู้ชนะต้องยืนยันตัว: node test/live.mjs  (จำลอง TikFinity และเร่งนาฬิกาในหน้าเว็บ)
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
const page = await (await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 720 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
let ws;
await page.routeWebSocket(/21213/, (s) => { ws = s; });
await page.clock.install();
await page.goto(pathToFileURL("public/host.html").href);
const say = async (event, id) => { ws.send(JSON.stringify({ event, data: { uniqueId: id, nickname: id.toUpperCase(), comment: "มา" } })); await page.waitForTimeout(80); };
const pass = async (sec) => { await page.clock.runFor(sec * 1000); await page.waitForTimeout(80); };
const text = (sel) => page.textContent(sel);
const quiet = () => page.locator("#pool li.quiet").count();
const draw = async (sel = "#go") => { await page.click(sel); for (let i = 0; i < 40 && await page.locator("#winner").isHidden(); i++) await pass(.2); assert.ok(await page.locator("#winner").isVisible()); await pass(.05); };

await page.click("#tk"); await pass(1);
for (const id of ["ann", "bee", "cat"]) await say("chat", id);
await say("member", "lurker"); await pass(1);
assert.equal(await page.locator("#pool li").count(), 3, "แค่เข้าไลฟ์ ไม่ลงชื่อให้");
await pass(200); await say("like", "bee"); await pass(120);
assert.equal(await quiet(), 2, "ann กับ cat เงียบเกิน 5 นาที ต้องพัก");
assert.match(await text("#how"), /ได้ลุ้น 1 คน พักอยู่ 2 คน/);

// คนที่พักอยู่ต้องไม่มีทางชนะ เหลือ bee คนเดียวที่ได้ลุ้น
await draw();
assert.match(await text("#winner"), /BEE/);
assert.match(await text("#how"), /พิมพ์อะไรก็ได้ในแชตภายใน 4\d วินาที/);
await say("chat", "ann"); // คนอื่นพิมพ์ ไม่นับแทนผู้ชนะ
assert.match(await text("#how"), /พิมพ์อะไรก็ได้/);
await pass(46);
assert.match(await text("#how"), /หมดเวลา/);
assert.match(await text("#wins"), /ไม่อยู่/);

// ann กลับมาแล้ว สุ่มใหม่ต้องได้ ann แล้วยืนยันสำเร็จ
await draw();
assert.match(await text("#winner"), /ANN/);
await say("like", "ann"); await pass(.1);
assert.match(await text("#how"), /ยืนยันแล้ว/);
assert.match(await text("#wins"), /ยืนยันแล้ว/);
await pass(60);
assert.match(await text("#how"), /ยืนยันแล้ว/, "ยืนยันแล้วห้ามหมดเวลาอีก");
await page.click("#go"); await pass(.1);
assert.ok(await page.locator("#go").isDisabled(), "เหลือแต่ cat ที่พักอยู่ ห้ามสุ่ม");

// หลุดการเชื่อมต่อ: เวลาหยุดเดิน และไม่ตัดสินผู้ชนะแทน
await say("chat", "cat"); await say("chat", "dog"); await pass(1);
await draw();
ws.close(); await pass(1);
assert.equal(await text("#how"), "ยินดีด้วย");
await pass(60);
assert.doesNotMatch(await text("#how"), /หมดเวลา/);
await page.click("#go"); await pass(1);
assert.equal(await quiet(), 0, "หลุดแป๊บเดียว ต้องไม่พักคน");

// ชื่อที่ใส่เองได้ลุ้นเสมอ และไม่ต้องยืนยัน
await page.click("#tk"); await page.click("#reset"); await page.click("#reset");
await page.fill("#paste", "ชื่อใส่เอง"); await page.click("#add"); await pass(900);
await draw();
assert.equal(await text("#how"), "ยินดีด้วย");
await page.click("#reset"); await page.click("#reset"); await pass(1);

// ไลฟ์จำลอง: คนแรกไม่ตอบ คนถัดไปตอบ หยุดแล้วชื่อจำลองหายหมด
await page.click("#demo"); await pass(12);
assert.equal(await page.locator("#pool li").count(), 20);
assert.ok(await quiet() >= 3);
await draw(); await pass(46);
assert.match(await text("#how"), /หมดเวลา/);
await draw(); await pass(6);
assert.match(await text("#how"), /ยืนยันแล้ว/);
await page.click("#demo"); await pass(1);
assert.equal(await page.locator("#pool li").count() + await page.locator("#wins li").count(), 0);
assert.deepEqual(errors, []);
console.log("live ผ่านทั้งหมด");
await browser.close();
