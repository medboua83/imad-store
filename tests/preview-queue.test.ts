import { test } from "node:test";
import assert from "node:assert/strict";
import { previewQueue } from "../backend/src/lib/preview-queue";

test("Two decoders serve a gallery burst, share duplicates and bound the backlog", async () => {
    let running = 0, peak = 0, calls = 0;
    const load = previewQueue(async name => {
        calls++;
        peak = Math.max(peak, ++running);
        await new Promise(r => setImmediate(r));
        running--;
        if (name === "broken") throw new Error("broken");
        return name;
    });
    const batch = Array.from({ length: 16 }, (_, i) => load(String(i)));
    assert.equal(load("15"), batch[15]);
    assert.equal(load("overflow"), undefined);
    assert.deepEqual(await Promise.all(batch), batch.map((_, i) => String(i)));
    assert.equal(calls, 16);
    assert.equal(peak, 2);
    await assert.rejects(load("broken")!, /broken/);
    assert.equal(await load("overflow"), "overflow");
});
