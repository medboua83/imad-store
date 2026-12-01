import { test } from "node:test";
import assert from "node:assert/strict";
import {
  collectionDistance,
  collectionAutoplay,
  collectionIndex,
  collectionPose,
} from "../apps/web/src/lib/hero-collection";

test("Automatic rotation holds a centred product for reading and moves continuously across cycles", () => {
  assert.equal(collectionAutoplay(0), 0);
  assert.equal(collectionAutoplay(5200), 0);
  assert.equal(collectionAutoplay(6600), 0.5);
  assert.equal(collectionAutoplay(8000), 1);
  assert.equal(collectionAutoplay(13200), 1);
  for (let time = 0; time < 24000; time += 16) {
    const before = collectionAutoplay(time);
    const after = collectionAutoplay(time + 16);
    assert.ok(after >= before && after - before < 0.01);
  }
});

test("Merchant selections of one to eight products wrap both ways without duplicate identities", () => {
  for (let count = 1; count <= 8; count++)
    for (const position of [-101, -1, 0, 0.49, 0.51, 1, 101]) {
      const index = collectionIndex(position, count);
      assert.ok(index >= 0 && index < count);
      assert.equal(collectionIndex(position + count, count), index);
      for (let item = 0; item < count; item++)
        assert.ok(Math.abs(collectionDistance(item, position, count)) <= count / 2);
    }
});

test("Every original photograph can reach the front with a fully visible, unfiltered pose", () => {
  for (const width of [320, 390, 768, 1440, 1920])
    for (let count = 1; count <= 8; count++)
      for (let item = 0; item < count; item++) {
        const front = collectionPose(item, item, count, width);
        assert.equal(front.opacity, 1);
        assert.equal(front.distance, 0);
        assert.equal(front.zIndex, "100");
        assert.match(front.transform, /translate3d\(0.000px,0.000px,0\)/);
        assert.equal(front.filter, "brightness(1.0000) blur(0.000px)");
        for (let step = -20; step <= 20; step++) {
          const pose = collectionPose(item, step / 10, count, width);
          assert.doesNotMatch(pose.transform + pose.filter, /NaN|Infinity/);
          assert.ok(pose.opacity >= 0 && pose.opacity <= 1);
        }
      }
});

test("A rear card wraps only while invisible; projected motion is continuous in the visible arc", () => {
  for (let count = 2; count <= 8; count++) {
    for (const direction of [-1, 1]) {
      const wrap = collectionPose(0, direction * (count / 2 - 0.00001), count, 1440);
      assert.ok(wrap.opacity < 0.001);
    }
    const a = collectionPose(0, 0.1, count, 1440),
      b = collectionPose(0, 0.1001, count, 1440);
    assert.ok(Math.abs(a.opacity - b.opacity) < 0.002);
    assert.notEqual(a.transform, b.transform);
  }
});
