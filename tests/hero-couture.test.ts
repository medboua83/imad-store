import { test } from "node:test";
import assert from "node:assert/strict";
import { coutureIndex, coutureSlots } from "../apps/web/src/lib/hero-couture";

test("Couture keeps three distinct real products around the central identity, including wraparound", () => {
  for (let count = 1; count <= 8; count++)
    for (let position = -10; position < 15; position++) {
      const slots = coutureSlots(position, count);
      assert.equal(slots.length, Math.min(3, count));
      assert.equal(new Set(slots.map((s) => s.index)).size, slots.length);
      assert.equal(slots[0].index, coutureIndex(position, count));
      assert.equal(slots[0].slot, 0);
      assert.ok(slots.every((s) => s.index >= 0 && s.index < count));
    }
  assert.deepEqual(coutureSlots(0, 0), []);
});

test("A newly selected fourth product reaches centre in merchant order without a generated scene", () => {
  const ids = ["grey", "brown", "shawl", "new-product"];
  assert.equal(ids[coutureSlots(3, ids.length)[0].index], "new-product");
  assert.deepEqual(
    coutureSlots(3, ids.length).map((s) => ids[s.index]),
    ["new-product", "grey", "shawl"],
  );
  assert.equal(ids[coutureSlots(4, ids.length)[0].index], "grey");
});

import { heroProductHref } from "../apps/web/src/lib/hero-couture";

test("Cutouts follow their source colour, without silently substituting a different in-stock colour", () => {
  const variant = { id: "1", sku: "T1", color: "#ffedd4", colorNameFr: "Beige", colorNameAr: "", colorNameEn: "", stock: 0 };
  const coat = {
    slug: "trench", images: ["cream", "black"],
    variants: [variant, { ...variant, color: "#000000", colorNameFr: "Noir", stock: 1 }],
    colorPhotos: [{ image: "cream", colorKey: "#ffedd4|beige" }, { image: "black", colorKey: "#000000|noir" }],
  };
  const content = { heroLayout: "couture", heroAutoCutout: true } as const;
  const visual = { image: "transparent" };
  const path = "/products/trench";
  const linked = path + "?color=%23ffedd4";
  assert.equal(heroProductHref(coat, content, visual), linked);
  assert.equal(heroProductHref(coat, content, { ...visual, sourceImage: null }), path);
  assert.equal(heroProductHref(coat, { ...content, heroAutoCutout: false }, visual), path);
  assert.equal(heroProductHref(coat, content, { ...visual, sourceImage: "missing" }), path);
  assert.equal(heroProductHref({ ...coat, images: ["black", "cream"] }, content, { ...visual, sourceImage: "cream" }), linked);
  assert.equal(heroProductHref({ ...coat, colorPhotos: [] }, content, visual), path);
  assert.equal(heroProductHref({ ...coat, colorPhotos: coat.colorPhotos.map(link => ({ ...link, image: "cream" })) }, content, visual), path);
  assert.equal(heroProductHref({ ...coat, variants: [...coat.variants, { ...variant, colorNameFr: "Sable" }] }, content, visual), path);
});
