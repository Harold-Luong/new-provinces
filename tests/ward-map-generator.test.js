import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
let moduleVersion = 0;
// Each scenario gets a fresh metadata cache, as in a new CLI process.
const loadGenerator = () => import(`../scripts/generate-ward-map.mjs?test=${moduleVersion++}`);

const ring = [[105, 20], [106, 20], [106, 21], [105, 21], [105, 20]];
const hole = [[105.2, 20.2], [105.8, 20.2], [105.8, 20.8], [105.2, 20.2]];
const feature = (id, coordinates = [[ring]]) => ({
    type: "Feature", id, properties: { fullName: `Xã ${id}` },
    geometry: { type: "MultiPolygon", coordinates },
});

function source(features, { failGeometry = false } = {}) {
    const requests = [];
    return {
        requests,
        fetchImpl: async url => {
            requests.push(url);
            const path = new URL(url).pathname;
            let data;
            if (path.endsWith("/full_json_generated_data_vn_units.json")) {
                data = [
                    { Code: "01", CodeName: "ha_noi", FullName: "Thành phố Hà Nội", Wards: features.map((f, index) => ({ Code: f.id, CodeName: `ward_${index}` })) },
                    { Code: "48", CodeName: "da_nang", FullName: "Thành phố Đà Nẵng", Wards: [{ Code: "20000", CodeName: "ward_0" }] },
                ];
            } else {
                if (failGeometry) return new Response("Unavailable", { status: 503 });
                const index = Number(path.match(/_ward_(\d+)\.geojson$/)?.[1]);
                assert.ok(Number.isInteger(index), `Unexpected request: ${url}`);
                data = { type: "FeatureCollection", features: [features[index]] };
            }
            return Response.json(data);
        },
    };
}

async function temporaryOutput(t) {
    const path = await mkdtemp(join(tmpdir(), "ward-generator-"));
    t.after(() => rm(path, { recursive: true, force: true }));
    return { path, output: pathToFileURL(`${path}/`) };
}

test("generates different provinces/counts, keeps leading zeros, holes and disconnected polygons", async t => {
    const { generateWardMap } = await loadGenerator();
    const { path, output } = await temporaryOutput(t);
    const remote = source([feature("00002", [[ring, hole], [ring]]), feature("00001")]);
    const map = await generateWardMap("01", { output, fetchImpl: remote.fetchImpl });
    assert.equal(map.provinceCode, "01");
    assert.deepEqual(map.wards.map(w => w.code), ["00001", "00002"]);
    assert.equal(map.wards[1].path.match(/M/g).length, 3);
    for (const ward of map.wards) {
        assert.ok(ward.path.match(/\d+(?:\.\d+)?/g).map(Number).every(n => n >= 16 && n <= 624));
    }
    assert.equal(map.provinceCodeName, "ha_noi");
    assert.equal("sourceUrl" in map, false);
    assert.equal("revision" in map, false);
    assert.deepEqual(JSON.parse(await readFile(join(path, "01-wards.json"), "utf8")), map);
    const second = await generateWardMap("48", { output, fetchImpl: source([feature("20000")]).fetchImpl });
    assert.equal(second.wards.length, 1);
    assert.equal(second.provinceCodeName, "da_nang");
    assert.equal("sourceUrl" in second, false);
    assert.equal("revision" in second, false);
    assert.equal((await readdir(path)).length, 2);
    assert.ok(remote.requests.every(url => url.includes("d0f710f5e3f00d0d386fe9c4cfd2ddb66ff48ddb")));
});

test("invalid/unknown province codes and empty datasets create no output", async t => {
    const { generateWardMap } = await loadGenerator();
    const { path, output } = await temporaryOutput(t);
    const remote = source([]);
    for (const code of [undefined, "1", "abc", "../80", 80]) {
        await assert.rejects(generateWardMap(code, { output, fetchImpl: remote.fetchImpl }), /2 chữ số/);
    }
    assert.equal(remote.requests.length, 0);
    await assert.rejects(generateWardMap("99", { output, fetchImpl: remote.fetchImpl }), /Không tìm thấy tỉnh/);
    await assert.rejects(generateWardMap("01", { output, fetchImpl: remote.fetchImpl }), /chưa có danh sách/);
    assert.deepEqual(await readdir(path), []);
});

test("bad source metadata/geometry or geometry download failure preserves existing data", async t => {
    const { path, output } = await temporaryOutput(t);
    await writeFile(join(path, "01-wards.json"), "existing data");
    const invalidGeometry = feature("00001");
    invalidGeometry.geometry.coordinates[0][0] = [[NaN, 20], ...ring];
    // JSON turns NaN into null, which is also rejected as a coordinate.
    for (const remote of [
        source([feature("00001"), feature("00001")]),
        source([invalidGeometry]),
        source([feature("00001")], { failGeometry: true }),
    ]) {
        const { generateWardMap } = await loadGenerator();
        await assert.rejects(generateWardMap("01", { output, fetchImpl: remote.fetchImpl }));
        assert.equal(await readFile(join(path, "01-wards.json"), "utf8"), "existing data");
        assert.deepEqual(await readdir(path), ["01-wards.json"]);
    }
});
