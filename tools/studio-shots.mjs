// Снимает главную страницу («Студия») в headless Chrome:
//   media/og.jpg                     карточка для превью ссылок, 1200x630
//   media/styles/studio-l.webp, -s   картинки для меню стилей, 1600x1000 и 480x300
//
// Запуск: node tools/studio-shots.mjs [папка сайта]   (нужен Google Chrome с WebGL2 и Node 22+)
// Пути к Chrome и к временной папке можно задать переменными CHROME и TMP_DIR.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";

const site = resolve(process.argv[2] || ".");
const CHROME = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
if (!CHROME) throw new Error("Google Chrome not found (set CHROME=path)");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  let f = join(site, decodeURIComponent(req.url.split("?")[0]));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
  if (!f.startsWith(site) || !existsSync(f)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }).end(readFileSync(f));
}).listen(0, "127.0.0.1");
await new Promise((r) => server.on("listening", r));

const profile = mkdtempSync(join(process.env.TMP_DIR || tmpdir(), "studio-shots-"));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "--enable-gpu", "--ignore-gpu-blocklist", "about:blank"], { stdio: "ignore" });
let tab;
for (let i = 0; i < 80 && !tab; i++) {
  try { tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch {}
  await sleep(150);
}
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const wait = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result); wait.delete(m.id); });
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;

async function open(width, height, lang) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/?shot=${width}` });
  for (let i = 0; i < 100 && !(await run(`document.readyState==="complete"&&document.documentElement.classList.contains("live")`)); i++) await sleep(120);
  await run(`KIT.setLang("${lang}")`);
}
async function shot(file, format, quality, small) {
  let { data } = await send("Page.captureScreenshot", small ? { format: "png" } : { format, quality });
  // Chrome makes a smaller copy without jagged letters
  if (small) data = (await run(`(async()=>{const i=new Image();i.src="data:image/png;base64,${data}";await i.decode();const c=document.createElement("canvas");c.width=${small[0]};c.height=${small[1]};const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(i,0,0,c.width,c.height);return c.toDataURL("image/${format}",${quality / 100})})()`)).split(",")[1];
  writeFileSync(join(site, "media", file), Buffer.from(data, "base64"));
  console.log(file, Math.round(statSync(join(site, "media", file)).size / 1024), "KB");
}

await send("Page.enable");
// the preview in a messenger is about 400 px wide: no menu, and three words big enough to read there
await open(1200, 630, "en");
await run(`document.head.insertAdjacentHTML("beforeend","<style>.top{display:none!important}.hero p{font-size:34px!important;line-height:1.2;white-space:pre}</style>");document.querySelector(".hero p").textContent="Full Stack\\ndeveloper,\\nTashkent"`);
await sleep(2500);
await shot("og.jpg", "jpeg", 88);

await open(1600, 1000, "ru");
await sleep(2500);
await shot("styles/studio-l.webp", "webp", 90);
await run(`document.head.insertAdjacentHTML("beforeend","<style>.top,.hero p{display:none!important}</style>")`);
await sleep(300);
await shot("styles/studio-s.webp", "webp", 88, [480, 300]);

ws.close();
chrome.on("exit", () => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {} process.exit(); });
chrome.kill();
server.close();
