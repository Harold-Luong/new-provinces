import { normalizeText } from "./helper.js";

export function generateSlugByProvinceName(provinceName) {
    return normalizeText(provinceName)
        .replace(/^(tinh|thanh pho)\s+/, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}
