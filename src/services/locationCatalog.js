import provinces from "../data/provinces.json" with { type: "json" };
import wards from "../data/wards.json" with { type: "json" };
import { generateSlugByProvinceName } from "../utils/location.js";

const provincesBySlug = new Map(provinces.map(province => [
    generateSlugByProvinceName(province.name), province,
]));

// Return copies so callers cannot change the shared administrative snapshot.
export async function getProvinces() {
    return provinces.map(province => ({ ...province }));
}

export async function getProvinceBySlug(slug) {
    const province = provincesBySlug.get(slug);
    return province ? { ...province } : null;
}

export async function getWards(provinceCode) {
    if (provinceCode == null || String(provinceCode).trim() === "") {
        throw new Error("Thiếu mã tỉnh/thành phố.");
    }
    if (typeof provinceCode !== "string" || !/^\d{2}$/.test(provinceCode)) {
        throw Object.assign(new Error("Mã tỉnh/thành phố phải có đúng 2 chữ số."), { code: "VALIDATION_ERROR" });
    }
    if (!Object.hasOwn(wards, provinceCode)) {
        throw Object.assign(new Error("Không tìm thấy tỉnh/thành phố trong đường dẫn."), { code: "PROVINCE_NOT_FOUND" });
    }
    return wards[provinceCode].map(ward => ({ ...ward }));
}
