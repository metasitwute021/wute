// เปิด `npm run dev` ก่อน แล้วรัน: node test/e2e.mjs  (ใช้ฐานข้อมูลในเครื่องที่ยังไม่ตั้งรหัส)
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { WebSocketServer } = require("ws");
const BASE = process.env.BASE ?? "http://localhost:8787";
const OUT = "/tmp/shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];
const open = async (url, viewport, extra = {}) => {
  const page = await (await browser.newContext({ viewport, ...extra })).newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  return page;
};
const phone = { width: 390, height: 844 };

// ผู้ชมสามเครื่อง + ชื่อซ้ำ
const host = await open(BASE + "/host", { width: 1280, height: 800 });
await host.fill("#pass", "test-รหัส-1234");
await host.click("#login button");
await host.waitForSelector("#secLink:not([hidden])");
const viewers = [];
for (const name of ["@Somchai_99", "น้องฟ้า 💙", "<img src=x onerror=alert(1)>"]) {
  const v = await open(BASE + "/", phone);
  await v.fill("#name", name);
  await v.click("#send");
  await v.waitForSelector("#done:not([hidden])");
  viewers.push(v);
}
await viewers[0].reload();
await viewers[0].waitForSelector("#done:not([hidden])");
const dup = await open(BASE + "/", phone);
await dup.screenshot({ path: OUT + "/join.png" });
await dup.fill("#name", "somchai_99");
await dup.click("#send");
await dup.waitForSelector("#err:not([hidden])");
assert.match(await dup.textContent("#err"), /ลงไปแล้ว/);
await viewers[1].screenshot({ path: OUT + "/joined.png" });
await host.waitForFunction(() => document.querySelectorAll("#pool li").length === 3);

// สิทธิ์: คนดูอ่านรายชื่อไม่ได้
const r = await fetch(BASE + "/api/host/entries", { method: "POST", body: "{}" });
assert.equal(r.status, 401);
assert.equal((await fetch(BASE + "/api/login", { method: "POST", body: JSON.stringify({ pass: "wrongwrong" }) })).status, 401);

// คนลงพร้อมกัน 50 คน
await Promise.all(Array.from({ length: 50 }, (_, i) =>
  fetch(BASE + "/api/join", { method: "POST", body: JSON.stringify({ name: "viewer" + i, device: "device-000000000" + i }) }).then((x) => assert.equal(x.status, 200, "join " + i))));
await host.waitForFunction(() => document.querySelectorAll("#pool li").length === 53);

// คอมเมนต์จำลองตามรูปแบบของ TikFinity: คนเดิมเมนต์ซ้ำ และคนที่ลงลิงก์ไปแล้ว ต้องไม่ซ้ำ
const wss = new WebSocketServer({ port: 21213 });
wss.on("connection", (ws) => {
  const chat = (uniqueId, nickname, comment) => ws.send(JSON.stringify({ event: "chat", data: { uniqueId, nickname, comment } }));
  chat("kanom_wan", "ขนมหวาน", "สุ่ม"); chat("kanom_wan", "ขนมหวาน", "สุ่มๆ");
  chat("somchai_99", "สมชาย", "สุ่ม"); chat("no_word", "ไม่ได้พิมพ์คำ", "สวัสดี");
  ws.send(JSON.stringify({ event: "gift", data: { uniqueId: "gifter", nickname: "x" } }));
});
await host.fill("#word", "สุ่ม");
await host.selectOption("#claim", "0"); // การยืนยันตัวผู้ชนะตรวจใน live.mjs
await host.click("#tk");
await host.waitForFunction(() => document.querySelectorAll("#pool li").length === 54);
await host.waitForTimeout(500);
assert.equal(await host.locator("#pool li").count(), 54);
await host.screenshot({ path: OUT + "/host.png" });

// ปิดรับชื่อ
await host.click("#open");
await host.waitForTimeout(500);
await dup.fill("#name", "late");
await dup.click("#send");
await dup.waitForFunction(() => /ปิดรับชื่อ/.test(document.getElementById("err").textContent));

// สุ่ม: ผู้ชนะต้องตรงกับใบที่หยุดกลางช่อง และหลุดจากรายชื่อ
await host.click("#go");
await host.waitForTimeout(3000);
await host.screenshot({ path: OUT + "/spin.png" });
assert.equal(await host.locator("#wins li").count(), 0, "ผลหลุดก่อนหมุนจบ");
await host.waitForTimeout(3100);
const mid = await host.evaluate(() => {
  const v = document.getElementById("view").getBoundingClientRect(), y = v.top + v.height / 2;
  return [...document.querySelectorAll("#strip .ticket")].find((t) => { const b = t.getBoundingClientRect(); return b.top < y && b.bottom > y; }).textContent;
});
await host.waitForSelector("#winner:not([hidden])");
await host.waitForTimeout(700);
await host.screenshot({ path: OUT + "/won.png" });
assert.equal(await host.textContent("#winner"), mid);
assert.equal(await host.locator("#pool li").count(), 53);
await host.click("#again");
await host.waitForSelector("#winner:not([hidden])", { timeout: 9000 });
assert.equal(await host.locator("#wins li").count(), 2);
assert.equal(await host.locator("#wins small").count(), 1);

// โหลดหน้าใหม่ ผลยังอยู่ แล้วเริ่มรอบใหม่
await host.reload();
await host.waitForSelector("#secLink:not([hidden])");
assert.equal(await host.locator("#wins li").count(), 2);
await host.click("#reset"); await host.click("#reset");
await host.waitForFunction(() => document.querySelectorAll("#pool li").length === 0);
await host.waitForTimeout(3000);
assert.equal(await host.locator("#pool li").count(), 0);
await host.click("#open");
await host.waitForTimeout(500);
await viewers[0].reload();
await viewers[0].waitForSelector("#form:not([hidden])");

// ไฟล์เดี่ยวเปิดจากเครื่อง ไม่มีเซิร์ฟเวอร์
const file = await open(pathToFileURL("public/host.html").href, phone);
await file.fill("#paste", "ก\nข\nก\n\nชื่อที่ยาวมากๆ ของคนที่ชอบตั้งชื่อยาวในติ๊กต็อก");
await file.click("#add");
assert.match(await file.textContent("#addMsg"), /เพิ่ม 3 ชื่อ ตัดชื่อซ้ำ 1 ชื่อ/);
await file.click("#sample");
await file.click("#tk");
await file.waitForFunction(() => /ขนมหวาน|ไม่ได้พิมพ์คำ|สมชาย/.test(document.getElementById("pool").textContent));
await file.fill("#prize", "แจกเสื้อ 3 ตัว");
await file.evaluate(() => scrollTo(0, 0));
await file.waitForTimeout(300);
await file.screenshot({ path: OUT + "/m-idle.png" });
await file.click("#go"); await file.waitForTimeout(2500);
await file.screenshot({ path: OUT + "/m-spin.png" });
await file.waitForSelector("#winner:not([hidden])", { timeout: 9000 });
await file.waitForTimeout(700);
await file.screenshot({ path: OUT + "/m-won.png" });
assert.ok(await file.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

assert.deepEqual(errors, []);
console.log("ผ่านทั้งหมด");
await browser.close(); wss.close();
