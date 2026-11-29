import { test } from "node:test";
import assert from "node:assert/strict";
import { orbitPose, orbitFrames } from "../apps/web/src/lib/hero-orbit";

test("Circular positions preserve the centre and join in both directions without a jump", () => {
  for (const width of [304, 374, 624, 752, 1424]) {
    const card = width * (width < 640 ? 0.42 : 0.36);
    const centre = orbitPose(0, width, card);
    assert.match(centre.transform, /translate3d\(0.000px,0.000px,0.000px\)/);
    assert.equal(centre.zIndex, "30");
    for (const direction of [-1, 1])
      for (const slot of [-1, 0, 1]) {
        const frames = orbitFrames(slot, direction, width, card);
        assert.equal(frames.length, 41);
        assert.equal(frames.at(-1)?.transform, orbitPose(slot * 120, width, card).transform);
        assert.equal(
          frames[0].transform,
          orbitPose((slot + direction) * 120, width, card).transform,
        );
        for (const frame of frames) {
          assert.doesNotMatch(frame.transform, /NaN|Infinity/);
          const [x, , z] = frame.transform
            .match(/translate3d\(([^)]+)\)/)![1]
            .split(",")
            .map(parseFloat);
          const scale = Number(frame.transform.match(/scale\(([^)]+)\)/)![1]);
          const projectedEdge = ((Math.abs(x) + (card * scale) / 2) * 1200) / (1200 - z);
          assert.ok(projectedEdge <= width / 2 + 0.1, `${width}: ${projectedEdge}`);
        }
      }
  }
});

test("Compact frames interpolate their width without leaving the circular stage", () => {
  for (const width of [304, 374, 624, 1004, 1450, 1900])
    for (const direction of [-1, 1])
      for (const slot of [-1, 0, 1]) {
        const supportingRatio = width < 640 ? 0.42 : 0.25;
        const start = width * (slot + direction === 0 ? 0.5 : supportingRatio);
        const end = width * (slot === 0 ? 0.5 : supportingRatio);
        const frames = orbitFrames(slot, direction, width, end, start);
        assert.equal(parseFloat(frames[0].width!), start);
        assert.equal(parseFloat(frames.at(-1)!.width!), end);
        for (const frame of frames) {
          const card = parseFloat(frame.width!);
          const [x, , z] = frame.transform
            .match(/translate3d\(([^)]+)\)/)![1]
            .split(",")
            .map(parseFloat);
          const scale = Number(frame.transform.match(/scale\(([^)]+)\)/)![1]);
          assert.ok(((Math.abs(x) + (card * scale) / 2) * 1200) / (1200 - z) <= width / 2 + 0.1);
        }
      }
});
