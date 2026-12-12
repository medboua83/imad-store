"use client";
import { useEffect, useRef, useState } from "react";
import type Hls from "hls.js";

export default function AdaptiveVideo({
  src,
  fill,
  fallback,
  onVideo,
}: {
  src: string;
  fill: boolean;
  fallback: () => void;
  onVideo: (video: HTMLVideoElement | null) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [levels, setLevels] = useState<number[]>([]);
  const [quality, setQuality] = useState(-1);
  const engine = useRef<Hls | null>(null);
  useEffect(() => {
    const video = ref.current!;
    let closed = false;
    let timeout: ReturnType<typeof setTimeout>;
    const fail = () => {
      if (!closed) fallback();
    };
    const wait = () => {
      clearTimeout(timeout);
      timeout = setTimeout(fail, 9500);
    };
    const ready = () => clearTimeout(timeout);
    video.muted = true;
    onVideo(video);
    const start = () => {
      ready();
      if (video.paused)
        void video.play().catch((error) => {
          if (!closed && video.paused && error.name === "NotAllowedError")
            video.dispatchEvent(new Event("live-play-denied"));
        });
    };
    video.addEventListener("error", fail);
    video.addEventListener("ended", fail);
    video.addEventListener("canplay", start, { once: true });
    video.addEventListener("playing", ready);
    video.addEventListener("pause", ready);
    video.addEventListener("waiting", wait);
    // The first HLS segment may not exist yet when WHIP connects. HEAD
    // does not allocate a viewing session. Bound warm-up before WebRTC fallback.
    const controller = new AbortController();
    let retry: ReturnType<typeof setTimeout>;
    const open = async (attempt = 0): Promise<void> => {
      try {
        const response = await fetch(src, {
          method: "HEAD",
          cache: "no-store",
          signal: controller.signal,
        });
        if (closed) return;
        if (response.status === 404 && attempt < 6) {
          retry = setTimeout(() => void open(attempt + 1), 1200);
          return;
        }
        if (response.status === 404) return fail();
      } catch {
        if (closed) return;
      }
      wait();
      const native = video.canPlayType("application/vnd.apple.mpegurl");
      if (native && (!window.MediaSource || navigator.vendor === "Apple Computer, Inc.")) {
        video.src = src;
      } else {
        void import("hls.js")
          .then(({ default: Hls }) => {
            if (closed) return;
            if (!Hls.isSupported()) {
              if (native) video.src = src;
              else fail();
              return;
            }
            const hls = (engine.current = new Hls({
              enableWorker: false,
              liveSyncDurationCount: 3,
              liveMaxLatencyDurationCount: 6,
              maxLiveSyncPlaybackRate: 1.08,
              backBufferLength: 5,
              maxBufferLength: 6,
              startLevel: -1,
              abrEwmaDefaultEstimate: 550000,
            }));
            hls.on(Hls.Events.ERROR, (_, event) => {
              if (event.fatal) fail();
            });
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              if (!closed) setLevels(hls.levels.map((level) => level.width));
            });
            hls.attachMedia(video);
            hls.loadSource(src);
          })
          .catch(fail);
      }
    };
    wait();
    void open();
    return () => {
      closed = true;
      controller.abort();
      clearTimeout(retry);
      onVideo(null);
      ready();
      video.removeEventListener("error", fail);
      video.removeEventListener("ended", fail);
      video.removeEventListener("canplay", start);
      video.removeEventListener("playing", ready);
      video.removeEventListener("pause", ready);
      video.removeEventListener("waiting", wait);
      engine.current?.destroy();
      engine.current = null;
      video.removeAttribute("src");
      video.load();
    };
  }, [src, fallback, onVideo]);

  useEffect(() => {
    if (fill) return;
    const video = ref.current!;
    const background = canvas.current?.getContext("2d");
    const timer = setInterval(() => {
      if (!document.hidden && !video.paused && video.readyState >= 2)
        background?.drawImage(video, 0, 0, 54, 96);
    }, 200);
    return () => clearInterval(timer);
  }, [fill]);

  return (
    <>
      {!fill && <canvas className="live-blur" ref={canvas} aria-hidden width={54} height={96} />}
      {/* Live camera feed. Captions, if provided, are carried by the broadcaster. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        className="live-hls"
        ref={ref}
        autoPlay
        muted
        playsInline
        controls
        aria-label="البث المباشر"
        style={{ objectFit: fill ? "cover" : "contain" }}
      />
      {levels.length > 1 && (
        <select
          className="live-quality"
          aria-label="جودة الفيديو"
          value={quality}
          onChange={(event) => {
            const selected = Number(event.target.value);
            if (engine.current) engine.current.nextLevel = selected;
            setQuality(selected);
          }}
        >
          <option value={-1}>تلقائي</option>
          {levels.map((width, index) => (
            <option key={index} value={index}>
              {width}p
            </option>
          ))}
        </select>
      )}
    </>
  );
}
