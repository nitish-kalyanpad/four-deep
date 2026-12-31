// Run `node stamp.mjs` before pushing. It gives this version of the site a name,
// so phones holding an older copy notice and fetch the new one.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const root = new URL("./", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
const modules = readdirSync(new URL("js", root)).filter((f) => f.endsWith(".js")).sort().map((f) => "js/" + f);

export function stamped() {
  const plain = read("index.html").replace(/\?v=\w+/g, "?v=").replace(/(name="version" content=")\w*/, "$1").replace(/<script type="importmap">.*?<\/script>/s, "");
  const hash = createHash("sha256").update(plain);
  for (const f of [...modules, "css/style.css"]) hash.update(f).update(read(f));
  const v = hash.digest("hex").slice(0, 10);
  // Phones that know import maps load each file under this version's name.
  const map = JSON.stringify({ imports: Object.fromEntries(modules.map((f) => ["./" + f, `./${f}?v=${v}`])) });
  const html = read("index.html")
    .replace(/\?v=\w*/g, "?v=" + v)
    .replace(/(name="version" content=")\w*/, "$1" + v)
    .replace(/<script type="importmap">.*?<\/script>/s, `<script type="importmap">${map}</script>`);
  return { "index.html": html, "version.txt": v + "\n" };
}

if (process.argv[1]?.endsWith("stamp.mjs")) {
  const files = stamped();
  for (const [f, text] of Object.entries(files)) writeFileSync(new URL(f, root), text);
  console.log("stamped", files["version.txt"].trim());
}
