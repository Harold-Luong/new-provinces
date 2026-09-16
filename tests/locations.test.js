import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { filteredArr, sortArr } from "../src/utils/helper.js";
import { generateSlugByProvinceName } from "../src/utils/location.js";

const hanoi = { code: "01", name: "Thành phố Hà Nội" };
const danang = { code: "48", name: "Thành phố Đà Nẵng" };
let requests = [];
const originalFetch = globalThis.fetch;
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const { getProvinces, getProvinceBySlug, getWards } = await import("../src/services/locationCatalog.js");

beforeEach(() => {
    requests = [];
    globalThis.fetch = async url => {
        requests.push(url);
        throw new Error("Network is unavailable");
    };
    Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        get() { throw new Error("Storage blocked"); },
    });
});

afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else delete globalThis.localStorage;
    assert.deepEqual(requests, [], "Administrative lookups must not make network requests");
});

test("search handles Vietnamese, spaces, backspacing and clearing without changing the source", () => {
    const provinces = [hanoi, danang];
    assert.deepEqual(filteredArr(provinces, "  HA   NOI  ", "name"), [hanoi]);
    assert.deepEqual(filteredArr(provinces, "da nang", "name"), [danang]);
    assert.deepEqual(filteredArr(provinces, "ha", "name"), provinces);
    assert.deepEqual(filteredArr(provinces, "", "name"), provinces);
    assert.deepEqual(provinces, [hanoi, danang]);
});

test("Vietnamese sorting copies the array and slugs keep existing route names", () => {
    const provinces = [hanoi, danang];
    assert.deepEqual(sortArr(provinces, "name"), [danang, hanoi]);
    assert.deepEqual(provinces, [hanoi, danang]);
    assert.equal(generateSlugByProvinceName(hanoi.name), "ha-noi");
    assert.equal(generateSlugByProvinceName(" Tỉnh Đắk Lắk "), "dak-lak");
});

test("all provinces and wards load offline with blocked storage and match the local maps", async () => {
    const provinces = await getProvinces();
    const directory = new URL("../src/assets/maps/", import.meta.url);
    const files = (await readdir(directory)).filter(file => /^\d{2}-wards\.json$/.test(file)).sort();
    assert.equal(provinces.length, 34);
    assert.deepEqual(provinces.map(p => `${p.code}-wards.json`), files);
    const svg = await readFile(new URL("../src/assets/vietnam-provinces.svg", import.meta.url), "utf8");
    const allWardCodes = new Set();
    const slugs = new Set();
    for (const province of provinces) {
        assert.match(province.code, /^\d{2}$/);
        assert.ok(province.name.trim());
        const tag = [...svg.matchAll(/<path\b[^>]*>/g)].find(([tag]) => tag.includes(`id="VN${province.code}"`))?.[0];
        assert.ok(tag?.includes(`name="${province.name}"`));
        const slug = generateSlugByProvinceName(province.name);
        assert.ok(!slugs.has(slug));
        slugs.add(slug);
        assert.deepEqual(await getProvinceBySlug(slug), province);
        const map = JSON.parse(await readFile(new URL(`${province.code}-wards.json`, directory), "utf8"));
        const wards = await getWards(province.code);
        const expected = map.wards.map(({ code, name }) => ({ code, name, provinceCode: province.code }))
            .sort((a, b) => a.code.localeCompare(b.code));
        assert.deepEqual(wards, expected);
        for (const ward of wards) {
            assert.match(ward.code, /^\d{5}$/);
            assert.ok(ward.name.trim());
            assert.ok(!allWardCodes.has(ward.code), `Duplicate ward ${ward.code}`);
            allWardCodes.add(ward.code);
        }
    }
    assert.equal(allWardCodes.size, 3321);
});

test("stale or corrupt browser cache and navigation state cannot override the local catalog", async () => {
    for (const saved of ["{broken", "[]", JSON.stringify([{ ...hanoi, code: "99" }])]) {
        Object.defineProperty(globalThis, "localStorage", {
            configurable: true,
            value: { getItem: () => saved, setItem: () => { throw new Error("Must not cache catalog"); } },
        });
        assert.equal((await getProvinces()).length, 34);
        assert.deepEqual(await getProvinceBySlug("ha-noi", { ...hanoi, code: "99" }), hanoi);
        assert.deepEqual(await getProvinceBySlug("da-nang", hanoi), danang);
    }
});

test("unknown or invalid slugs return null without an API fallback", async () => {
    for (const slug of ["does-not-exist", "", undefined, null, 48]) {
        assert.equal(await getProvinceBySlug(slug), null);
    }
});

test("wards validate province codes and preserve leading zeroes", async () => {
    for (const code of [undefined, null, "", " "]) await assert.rejects(getWards(code), /Thiếu mã/);
    for (const code of [1, "1", "001", "../01", "toString"]) {
        await assert.rejects(getWards(code), { code: "VALIDATION_ERROR" });
    }
    await assert.rejects(getWards("99"), { code: "PROVINCE_NOT_FOUND" });
    assert.ok((await getWards("01")).some(ward => ward.code === "00004"));
    assert.ok((await getWards("48")).some(ward => ward.code === "20242"));
});

test("callers cannot mutate the shared catalog", async () => {
    const provinces = await getProvinces();
    provinces[0].name = "Changed";
    provinces.pop();
    const province = await getProvinceBySlug("ha-noi");
    province.code = "99";
    assert.deepEqual((await getProvinces())[0], hanoi);
    assert.equal((await getProvinces()).length, 34);
    assert.deepEqual(await getProvinceBySlug("ha-noi"), hanoi);
    const wards = await getWards("01");
    const first = { ...wards[0] };
    wards[0].name = "Changed";
    wards.pop();
    assert.deepEqual((await getWards("01"))[0], first);
    assert.equal((await getWards("01")).length, 126);
});
