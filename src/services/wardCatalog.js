import { getWards } from "./locationCatalog.js";
import { getWardMapLoader } from "../utils/wardMaps.js";

const maps = new Map();

export async function getWardCatalog(provinceCode) {
    const wards = await getWards(provinceCode);
    const code = provinceCode;
    const loadUrl = getWardMapLoader(code);
    if (!loadUrl) return { wards, boundaries: null };

    // Only the province detail page needs the large boundary asset; lists use the catalog.
    if (!maps.has(code)) {
        const request = (async () => {
            const url = await loadUrl();
            const response = await fetch(url);
            if (!response.ok) throw new Error("Cannot load ward boundaries.");
            const data = await response.json();
            if (data.provinceCode !== code || !data.viewBox || !Array.isArray(data.wards)
                || data.wards.some(ward => !ward || typeof ward.code !== "string" || !/^\d{5}$/.test(ward.code)
                    || typeof ward.name !== "string" || !ward.name.trim()
                    || typeof ward.path !== "string" || !ward.path)) {
                throw new Error("Invalid province boundary data.");
            }
            return data;
        })().catch(error => {
            maps.delete(code);
            throw error;
        });
        maps.set(code, request);
    }
    return { wards, boundaries: await maps.get(code) };
}

export { getWards as getProvinceWards } from "./locationCatalog.js";
