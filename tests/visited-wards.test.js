import assert from "node:assert/strict";
import { test } from "node:test";
import { computed } from "vue";
import { createVisitedWardsStore } from "../src/services/visitedWards.js";

const key = "visited-wards:v1";

test("marking and unmarking update readers immediately and survive reloading storage", () => {
    const values = new Map([[key, JSON.stringify(["01:00004"])]]);
    let writes = 0;
    const storage = { getItem: key => values.get(key), setItem: (key, value) => { writes++; values.set(key, value); } };
    const store = createVisitedWardsStore(() => storage);
    const visited = computed(() => store.hasVisited("48", "20242"));
    assert.equal(visited.value, false);
    store.setVisited("48", "20242", true);
    assert.equal(visited.value, true);
    assert.equal(writes, 1);
    assert.equal(store.hasVisited("80", "20242"), false);
    store.setVisited("48", "20242", true);
    assert.equal(writes, 1);
    assert.equal(createVisitedWardsStore(() => storage).hasVisited("48", "20242"), true);
    store.setVisited("48", "20242", false);
    assert.equal(visited.value, false);
    assert.equal(writes, 2);
    const restored = createVisitedWardsStore(() => storage);
    assert.equal(restored.hasVisited("48", "20242"), false);
    assert.equal(restored.hasVisited("01", "00004"), true);
    store.setVisited("48", "20242", false);
    assert.equal(writes, 2);
    store.setVisited("01", "00004", false);
    assert.deepEqual(JSON.parse(values.get(key)), []);
});

test("legacy marks load without migration; corrupt or invalid saved entries are ignored", () => {
    for (const saved of ["broken", "{}", '["bad",null,123,"48:20242","48:20242"]']) {
        const values = new Map([[key, saved]]);
        const store = createVisitedWardsStore(() => ({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) }));
        assert.equal(store.hasVisited("48", "20242"), saved.startsWith("["));
        store.setVisited("01", "00004", true);
        assert.deepEqual(JSON.parse(values.get(key)), saved.startsWith("[") ? ["48:20242", "01:00004"] : ["01:00004"]);
    }
});

test("invalid codes or non-boolean state cannot change or persist marks", () => {
    let writes = 0;
    const store = createVisitedWardsStore(() => ({ getItem: () => '["48:20242"]', setItem: () => writes++ }));
    for (const args of [[undefined, "20242", true], [48, "20242", true], ["4", "20242", true], ["48", "42", true], ["48", 20242, true], ["48", "20242", "false"], ["48", "20242", undefined]]) {
        assert.throws(() => store.setVisited(...args), TypeError);
    }
    assert.equal(writes, 0);
    assert.equal(store.hasVisited("48", "20242"), true);
});

test("blocked storage keeps marks usable in memory and reports persistence failure", () => {
    const store = createVisitedWardsStore(() => { throw new Error("Storage blocked"); });
    store.setVisited("48", "20242", true);
    assert.equal(store.hasVisited("48", "20242"), true);
    assert.equal(store.storageError.value, true);
    store.setVisited("48", "20242", false);
    assert.equal(store.hasVisited("48", "20242"), false);
});

test("failed writes can be retried and the next successful save clears the warning", () => {
    let blocked = true;
    const values = new Map();
    const store = createVisitedWardsStore(() => ({
        getItem: key => values.get(key),
        setItem: (key, value) => { if (blocked) throw new Error("Quota exceeded"); values.set(key, value); },
    }));
    store.setVisited("48", "20242", true);
    assert.equal(store.storageError.value, true);
    blocked = false;
    store.setVisited("48", "20242", true);
    assert.equal(store.storageError.value, false);
    assert.equal(createVisitedWardsStore(() => ({ getItem: key => values.get(key) })).hasVisited("48", "20242"), true);
});
