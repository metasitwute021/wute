// รวมหน้าสุ่ม + ฉาก 3D เป็นไฟล์เดียวที่เปิดจากเครื่องได้เลย: npm run build:3d
import { build } from "esbuild";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const lib = await build({ entryPoints: ["src/three-lite.js"], bundle: true, minify: true, format: "iife", globalName: "THREE", write: false, legalComments: "inline" });
const inline = (js) => "<script>" + js.replaceAll("</script", "<\\/script") + "</script>\n";
const read = (path) => readFileSync(path, "utf8");
const page = read("public/host.html"), mark = "<!-- ฉาก 3D -->\n";
if (!page.includes(mark)) throw new Error("ไม่พบจุดแทรกฉาก 3D ใน host.html");
for (const [scene, file, ...parts] of [["src/stage3d.js", "public/host3d.html"], ["src/stage-egg.js", "public/host-egg.html", "src/zoo.js", "src/scenery.js"]]) {
  const css = scene.replace(/js$/, "css");
  const out = page.replace(mark, () => (existsSync(css) ? `<style>\n${read(css)}</style>\n` : "") + [lib.outputFiles[0].text, read("src/ring.js"), ...parts.map(read), read(scene)].map(inline).join(""));
  writeFileSync(file, out);
  console.log(file, Math.round(out.length / 1024), "KB");
}
