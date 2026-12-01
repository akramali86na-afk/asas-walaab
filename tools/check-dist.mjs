import fs from "node:fs";
const s = fs.readFileSync("dist/index.html", "utf8");
console.log("title ok:", s.includes("أسّس ولعّب"));
console.log("asset refs:", [...s.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).join(" | "));
const js = fs.readFileSync("dist/assets/index-BcwoHVuG.js", "utf8");
console.log("js has BASE ./:", js.includes('"./"') || js.includes('"./audio/clips-v2/"'));
