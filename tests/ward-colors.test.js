import assert from "node:assert/strict";
import { test } from "node:test";
import { getWardColor } from "../src/utils/wardColors.js";

test("ward colors are stable, bright and unique across all five-digit codes", () => {
    const colors = new Set();
    for (let code = 0; code < 100000; code++) {
        const wardCode = String(code).padStart(5, "0");
        const color = getWardColor(wardCode);
        assert.equal(color, getWardColor(wardCode));
        const channels = color.slice(1).match(/../g).map(value => parseInt(value, 16));
        assert.equal(Math.max(...channels), 248);
        colors.add(color);
    }
    assert.equal(colors.size, 100000);
    assert.equal(getWardColor("20242").length, 7);
    for (const value of [null, 20242, "42", "abcde", "100000"]) assert.equal(getWardColor(value), null);
});
