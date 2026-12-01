import fs from "node:fs";
let a = fs.readFileSync("src/license.ts", "utf8");
a = a.replace("export type ActivateResult = { ok: true; activation: Activation } | { ok: false; error: string };",
  "export type ActivateResult = { ok: boolean; activation?: Activation; error?: string };");
fs.writeFileSync("src/license.ts", a);
let b = fs.readFileSync("src/Activation.tsx", "utf8");
b = b.replace("    if (res.ok) {\n      try { history.replaceState(null, \'\', location.pathname); } catch { /* ignore */ }\n      onDone(res.activation.phone);\n    } else setErr(res.error);",
  "    if (res.ok && res.activation) {\n      try { history.replaceState(null, \'\', location.pathname); } catch { /* ignore */ }\n      onDone(res.activation.phone);\n    } else setErr(res.error || 'تعذّر التفعيل. حاول تاني.');");
fs.writeFileSync("src/Activation.tsx", b);
console.log("patched");
