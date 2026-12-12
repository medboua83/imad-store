// One private, loopback-only relay per store. No credentials, database or permanent video files.
const { createServer } = require("node:http");
const { spawn } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs/promises");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const path = process.env.IMAD_LIVE_MEDIAMTX_PATH;
if (!/^[a-z0-9][a-z0-9-]{2,63}$/.test(path || "")) throw Error("Invalid store path");
function port(key) {
  const n = Number(process.env[key]);
  if (!Number.isInteger(n) || n < 1024 || n > 65535) throw Error(key);
  return n;
}
const control = port("IMAD_LIVE_MEDIAMTX_API_PORT");
const rtsp = port("IMAD_LIVE_RTSP_PORT");
const listen = port("IMAD_LIVE_HLS_PORT");
const base = "/media-live/hls/" + path + "/";
const sessions = new Map();
let child,
  folder,
  generation,
  closing = false;
const now = () => Date.now();
function expire() {
  for (const [id, last] of sessions) {
    if (now() - last.created > 60000 && now() - last.play > 60000) sessions.delete(id);
  }
}
function encode(audio) {
  const filter =
    "[0:v:0]fps=25,split=2[main][small];" +
    ["main", "small"]
      .map((name, i) => {
        const size = i ? "360:640" : "540:960";
        return (
          "[" +
          name +
          "]scale=" +
          size +
          ":force_original_aspect_ratio=decrease:force_divisible_by=2,pad=" +
          size +
          ":(ow-iw)/2:(oh-ih)/2,setsar=1[out" +
          i +
          "]"
        );
      })
      .join(";");
  const streams = ["540", "360"]
    .map((name, i) => "v:" + i + (audio ? ",a:" + i : "") + ",name:" + name)
    .join(" ");
  return [
    "-nostdin",
    "-hide_banner",
    "-loglevel",
    "error",
    "-rtsp_transport",
    "tcp",
    "-timeout",
    "6000000",
    "-threads",
    "2",
    "-i",
    "rtsp://127.0.0.1:" + rtsp + "/" + path,
    "-filter_complex_threads",
    "1",
    "-filter_complex",
    filter,
    "-map",
    "[out0]",
    "-map",
    "[out1]",
    ...(audio
      ? ["-map", "0:a:0", "-map", "0:a:0", "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "64k"]
      : []),
    "-c:v",
    "libx264",
    "-threads:v",
    "2",
    "-preset",
    "veryfast",
    "-tune",
    "zerolatency",
    "-pix_fmt",
    "yuv420p",
    "-g",
    "25",
    "-keyint_min",
    "25",
    "-sc_threshold",
    "0",
    "-flags",
    "+cgop",
    "-b:v:0",
    "900k",
    "-maxrate:v:0",
    "1100k",
    "-bufsize:v:0",
    "1800k",
    "-b:v:1",
    "350k",
    "-maxrate:v:1",
    "420k",
    "-bufsize:v:1",
    "700k",
    "-f",
    "hls",
    "-hls_time",
    "1",
    "-hls_list_size",
    "8",
    "-hls_delete_threshold",
    "3",
    "-hls_start_number_source",
    "epoch",
    "-hls_flags",
    "delete_segments+independent_segments+temp_file+omit_endlist+program_date_time",
    "-master_pl_name",
    "auto.m3u8",
    "-var_stream_map",
    streams,
    "-hls_segment_filename",
    "s%v-%d.ts",
    "v%v.m3u8",
  ];
}
async function poll() {
  try {
    expire();
    const res = await fetch("http://127.0.0.1:" + control + "/v3/paths/get/" + path, {
      signal: AbortSignal.timeout(900),
      redirect: "error",
    });
    if (!res.ok) throw Error("source unavailable");
    const info = await res.json();
    if (closing) return;
    if (!info.ready || info.name !== path || !info.source?.id) {
      child?.kill();
      return;
    }
    if (child) {
      if (generation !== info.source.id) child.kill();
      return;
    }
    const cwd = await fs.mkdtemp(join(tmpdir(), "imad-hls-"));
    if (closing) return fs.rm(cwd, { recursive: true, force: true });
    generation = info.source.id;
    folder = cwd;
    const audio =
      !Array.isArray(info.tracks) ||
      info.tracks.some((t) => /opus|mpeg4audio|aac|g711|g722/i.test(String(t)));
    child = spawn(process.env.FFMPEG_BIN || "ffmpeg", encode(audio), { cwd, stdio: "ignore" });
    child.on("error", () => console.error("Encoder unavailable"));
    child.on("close", async (code) => {
      child = folder = generation = undefined;
      sessions.clear();
      await fs.rm(cwd, { recursive: true, force: true });
      if (code && !closing) console.error("Encoder stopped", code);
    });
  } catch {
    /* A control API outage never starts another encoder. */
  } finally {
    if (!closing) setTimeout(poll, 1500);
  }
}
const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const reject = (code = 404) => {
    res.writeHead(code);
    res.end();
  };
  if (req.method !== "GET" && req.method !== "HEAD") return reject(405);
  if (req.url === "/readers") {
    res.setHeader("Content-Type", "application/json");
    return res.end(
      JSON.stringify({
        path,
        readers: [...sessions.values()].filter((x) => x.play > now() - 10000).length,
      }),
    );
  }
  const dir = folder;
  if (!dir || !req.url.startsWith(base)) return reject();
  const relative = req.url.slice(base.length);
  try {
    let file = relative,
      session;
    if (file !== "auto.m3u8") {
      const m = /^([0-9a-f]{24})\/(v(?:360|540)\.m3u8|s(?:360|540)-[0-9]{1,16}\.ts)$/.exec(file);
      if (!m || !(session = sessions.get(m[1]))) return reject();
      file = m[2];
    }
    const segment = file.endsWith(".ts");
    let bytes = await fs.readFile(join(dir, file));
    if (dir !== folder) return reject();
    if (file === "auto.m3u8") {
      if (sessions.size >= 5000) return reject(503);
      const id = randomBytes(12).toString("hex");
      const text = bytes.toString();
      if (!text.includes("v540.m3u8") || !text.includes("v360.m3u8")) return reject(503);
      if (req.method === "GET") sessions.set(id, { created: now(), play: 0 });
      bytes = Buffer.from(text.replace(/^v(540|360)\.m3u8$/gm, id + "/$&"));
    }
    res.setHeader("Content-Type", segment ? "video/mp2t" : "application/vnd.apple.mpegurl");
    res.setHeader("Content-Length", bytes.length);
    if (segment && req.method === "GET")
      res.on("finish", () => {
        session.play = now();
      });
    res.end(req.method === "HEAD" ? undefined : bytes);
  } catch {
    reject();
  }
});
server.listen(listen, "127.0.0.1", poll);
function stop() {
  closing = true;
  child?.kill();
  server.close();
  server.closeAllConnections();
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
