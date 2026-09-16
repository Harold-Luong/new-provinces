// Extract the checked-in administrative snapshot without downloading anything.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const mapsDirectory = new URL("../src/assets/maps/", import.meta.url);
const output = new URL("../src/data/", import.meta.url);
const svg = await readFile(new URL("../src/assets/vietnam-provinces.svg", import.meta.url), "utf8");
const provinces = [];
for (const [tag] of svg.matchAll(/<path\b[^>]*>/g)) {
    const code = tag.match(/\bid="VN(\d{2})"/)?.[1];
    const name = tag.match(/\bname="([^"]+)"/)?.[1];
    if (code && name) provinces.push({ code, name });
}
provinces.sort((a, b) => a.code.localeCompare(b.code));
if (!provinces.length || new Set(provinces.map(p => p.code)).size !== provinces.length) {
    throw new Error("Missing or duplicate provinces in the SVG.");
}
const mapFiles = (await readdir(mapsDirectory)).filter(file => /^\d{2}-wards\.json$/.test(file));
if (mapFiles.length !== provinces.length) throw new Error("Province and ward map counts differ.");

const wards = {};
const wardCodes = new Set();
for (const province of provinces) {
    const map = JSON.parse(await readFile(new URL(`${province.code}-wards.json`, mapsDirectory), "utf8"));
    if (map.provinceCode !== province.code || !Array.isArray(map.wards) || !map.wards.length) {
        throw new Error(`Invalid ward map for ${province.code}.`);
    }
    wards[province.code] = map.wards.map(({ code, name }) => {
        if (typeof code !== "string" || !/^\d{5}$/.test(code)
            || typeof name !== "string" || !name.trim() || wardCodes.has(code)) {
            throw new Error(`Invalid or duplicate ward in ${province.code}: ${code}.`);
        }
        wardCodes.add(code);
        return { code, name, provinceCode: province.code };
    }).sort((a, b) => a.code.localeCompare(b.code));
}

await mkdir(output, { recursive: true });
await writeFile(new URL("provinces.json", output), `${JSON.stringify(provinces, null, 2)}\n`);
// One ward per line keeps the snapshot easy to review without unnecessary bulk.
const groups = provinces.map(({ code }) => `  "${code}": [\n${wards[code].map(ward => `    ${JSON.stringify(ward)}`).join(",\n")}\n  ]`);
await writeFile(new URL("wards.json", output), `{\n${groups.join(",\n")}\n}\n`);
console.log(`Generated ${provinces.length} provinces and ${wardCodes.size} wards from local maps.`);
