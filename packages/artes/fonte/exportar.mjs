// node exportar.mjs <pasta-dos-svg> <pasta-dos-jpg>  (usa o Chrome instalado)
import { createRequire } from "node:module"; import { readdirSync } from "node:fs"; import { resolve } from "node:path";
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR ?? import.meta.url)("playwright");
const [, , de, para] = process.argv;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
for (const f of readdirSync(de).filter((x) => x.endsWith(".svg"))) { await p.goto("file://" + resolve(de, f)); await p.screenshot({ path: resolve(para, f.replace(".svg", ".jpg")), type: "jpeg", quality: 76 }); }
await b.close();
