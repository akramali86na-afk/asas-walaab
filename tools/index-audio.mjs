import fs from "node:fs";
for (const pack of ["clips-v1", "clips-v2"]) {
  const dir = `public/audio/${pack}`;
  const keys = fs.readdirSync(dir).filter(f => f.endsWith(".mp3")).map(f => f.replace(/\.mp3$/, "")).sort();
  fs.writeFileSync(`${dir}/index.json`, JSON.stringify({ count: keys.length, keys }, null, 0));
  console.log(pack, keys.length);
}
const v1 = new Set(fs.readdirSync("public/audio/clips-v1").filter(f=>f.endsWith(".mp3")).map(f=>f.replace(".mp3","")));
const v2 = new Set(fs.readdirSync("public/audio/clips-v2").filter(f=>f.endsWith(".mp3")).map(f=>f.replace(".mp3","")));
console.log("v2 missing (will fall back to v1):", [...v1].filter(k=>!v2.has(k)).length);
console.log("v2 only:", [...v2].filter(k=>!v1.has(k)).join(",") || "none");
