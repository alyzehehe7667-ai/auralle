// Copies MediaPipe's WASM runtime into /public so it is served from our own domain.
import fs from "node:fs";
import path from "node:path";
const src = path.join(process.cwd(), "node_modules", "@mediapipe", "tasks-vision", "wasm");
const dest = path.join(process.cwd(), "public", "mediapipe");
if (fs.existsSync(src)) {
  fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(dest, f));
  console.log("MediaPipe WASM copied to public/mediapipe");
}
