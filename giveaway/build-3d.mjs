// รวมหน้าสุ่ม + ฉาก 3D เป็นไฟล์เดียวที่เปิดจากเครื่องได้เลย: npm run build:3d
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const lib = await build({ entryPoints: ["src/three-lite.js"], bundle: true, minify: true, format: "iife", globalName: "THREE", write: false, legalComments: "inline" });
const inline = (js) => "<script>" + js.replaceAll("</script", "<\\/script") + "</script>\n";
const page = readFileSync("public/host.html", "utf8");
const mark = "<!-- ฉาก 3D -->\n";
if (!page.includes(mark)) throw new Error("ไม่พบจุดแทรกฉาก 3D ใน host.html");
const out = page.replace(mark, () => inline(lib.outputFiles[0].text) + inline(readFileSync("src/stage3d.js", "utf8")));
writeFileSync("public/host3d.html", out);
console.log("public/host3d.html", Math.round(out.length / 1024), "KB");
