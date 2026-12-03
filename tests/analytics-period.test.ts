import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsPeriod, storeCalendar, storeOrderPeriod } from "../backend/src/lib/analytics-period";

// Historical instants avoid dependence on revised future rules in different runtime tzdb versions.
for (const [at, start] of [
    ["2025-11-24T22:59:59.999Z", "2025-11-23T23:00:00.000Z"],
    ["2025-11-24T23:00:00.000Z", "2025-11-24T23:00:00.000Z"],
    ["2026-02-15T22:00:00.000Z", "2026-02-14T23:00:00.000Z"],
    ["2026-03-22T22:00:00.000Z", "2026-03-22T00:00:00.000Z"],
]) test(`Today follows Moroccan midnight and clock changes at ${at}`, () => {
    const now = new Date(at), period = analyticsPeriod(1, now);
    assert.equal(period.start.toISOString(), start);
    assert.equal(period.end.toISOString(), at);
    assert.equal(now.toISOString(), at);
});
test("Historical analytics periods retain their rolling duration", () => {
    const now = new Date("2026-11-24T23:30:00Z");
    for (const days of [7, 30, 90]) {
        const period = analyticsPeriod(days, now);
        assert.equal(period.end.getTime() - period.start.getTime(), days * 86400_000);
    }
    for (const days of [0, 2, -1, 365]) assert.throws(() => analyticsPeriod(days, now), RangeError);
});

test("The authoritative store calendar handles 23-hour and 25-hour days", () => {
    for (const [instant, day, hours] of [["2026-02-15T22:00:00Z", "2026-02-15", 25], ["2026-03-22T22:00:00Z", "2026-03-22", 23]] as const) {
        const calendar = storeCalendar(new Date(instant));
        assert.equal(calendar.day, day);
        assert.equal(calendar.timeZone, "Africa/Casablanca");
        assert.equal((calendar.end.getTime() - calendar.start.getTime()) / 3600_000, hours);
    }
});

test("Order shortcuts use inclusive calendar days across month/year and clock boundaries", () => {
    for (const [instant, expected] of [
        ["2026-01-03T12:00:00Z", ["2026-01-03", "2025-12-28", "2025-12-05", "2025-10-06"]],
        ["2026-03-24T12:00:00Z", ["2026-03-24", "2026-03-18", "2026-02-23", "2025-12-25"]],
    ] as const) {
        for (const [index, days] of [1, 7, 30, 90].entries()) {
            const range = storeOrderPeriod(days, new Date(instant));
            assert.equal(range.from, expected[index]);
            assert.equal(range.day, expected[0]);
            assert.equal(range.days, days);
            assert.equal(range.end.getTime(), storeCalendar(new Date(instant)).end.getTime());
            assert.ok(Math.abs(range.end.getTime() - range.start.getTime() - days * 86400_000) <= 2 * 3600_000);
        }
    }
    for (const days of [0, 2, 31, 91, NaN]) assert.throws(() => storeOrderPeriod(days), RangeError);
});
