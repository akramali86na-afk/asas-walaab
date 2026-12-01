import fs from "node:fs";

// 1) clips.ts / audio.ts -> base-relative asset URLs
let c = fs.readFileSync("src/clips.ts", "utf8");
c = c.replace("export type VoicePack = { id: string; label: string; base: string };",
 "const BASE = import.meta.env.BASE_URL;\nexport type VoicePack = { id: string; label: string; base: string };");
c = c.replace("{ id: 'v2', label: 'الصوت الجديد', base: '/audio/clips-v2/' }", "{ id: 'v2', label: 'الصوت الجديد', base: 'audio/clips-v2/' }");
c = c.replace("{ id: 'v1', label: 'الصوت الأصلي', base: '/audio/clips-v1/' }", "{ id: 'v1', label: 'الصوت الأصلي', base: 'audio/clips-v1/' }");
c = c.replace("return p.base + key + '.mp3';", "return BASE + p.base + key + '.mp3';");
fs.writeFileSync("src/clips.ts", c);

let a = fs.readFileSync("src/audio.ts", "utf8");
a = a.replace("export const quranUrl = (key: string) => '/audio/quran/' + key + '.mp3';",
 "export const quranUrl = (key: string) => import.meta.env.BASE_URL + 'audio/quran/' + key + '.mp3';");
fs.writeFileSync("src/audio.ts", a);

// 2) player.ts index.json path
let p = fs.readFileSync("src/player.ts", "utf8");
p = p.replace("fetch(p.base + 'index.json', { cache: 'force-cache' })", "fetch(import.meta.env.BASE_URL + p.base + 'index.json', { cache: 'force-cache' })");
fs.writeFileSync("src/player.ts", p);

// 3) Activation logo path
let act = fs.readFileSync("src/Activation.tsx", "utf8");
act = act.replace('src="/brand/logo-192.png"', "src={import.meta.env.BASE_URL + 'brand/logo-192.png'}");
fs.writeFileSync("src/Activation.tsx", act);

// 4) generator templates
let g = fs.readFileSync("tools/extract-audio.mjs", "utf8");
g = g.replace("base: '/audio/clips-v2/'", "base: 'audio/clips-v2/'").replace("base: '/audio/clips-v1/'", "base: 'audio/clips-v1/'");
g = g.replace("return p.base + key + '.mp3';", "return BASE + p.base + key + '.mp3';");
g = g.replace("export type VoicePack", "const BASE = import.meta.env.BASE_URL;\nexport type VoicePack");
g = g.replace("export const quranUrl = (key: string) => '/audio/quran/' + key + '.mp3';",
  "export const quranUrl = (key: string) => import.meta.env.BASE_URL + 'audio/quran/' + key + '.mp3';");
fs.writeFileSync("tools/extract-audio.mjs", g);

// 5) package-lock version sync
let lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
lock.name = "asas-walaab"; lock.version = "2.0.0";
if (lock.packages && lock.packages[""]) { lock.packages[""].name = "asas-walaab"; lock.packages[""].version = "2.0.0"; }
fs.writeFileSync("package-lock.json", JSON.stringify(lock, null, 2) + "\n");
console.log("patched");
