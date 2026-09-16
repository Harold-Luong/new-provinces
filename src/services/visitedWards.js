import { shallowRef } from "vue";

const STORAGE_KEY = "visited-wards:v1";
const validKey = key => typeof key === "string" && /^\d{2}:\d{5}$/.test(key);

export function createVisitedWardsStore(getStorage = () => localStorage) {
    const visited = shallowRef(new Set());
    const storageError = shallowRef(false);
    try {
        const saved = JSON.parse(getStorage().getItem(STORAGE_KEY));
        if (Array.isArray(saved)) visited.value = new Set(saved.filter(validKey));
    } catch {
        // The map also works when storage is blocked or its contents are invalid.
    }

    function setVisited(provinceCode, wardCode, value) {
        if (typeof provinceCode !== "string" || !/^\d{2}$/.test(provinceCode)
            || typeof wardCode !== "string" || !/^\d{5}$/.test(wardCode)
            || typeof value !== "boolean") {
            throw new TypeError("Mã tỉnh, mã xã/phường hoặc trạng thái đã đi không hợp lệ.");
        }
        const key = `${provinceCode}:${wardCode}`;
        if (visited.value.has(key) === value && !storageError.value) return;
        const next = new Set(visited.value);
        if (value) next.add(key);
        else next.delete(key);
        visited.value = next;
        try {
            getStorage().setItem(STORAGE_KEY, JSON.stringify([...next]));
            storageError.value = false;
        } catch {
            // Keep the current session's marks even if persistence is unavailable.
            storageError.value = true;
        }
    }

    function hasVisited(provinceCode, wardCode) {
        return visited.value.has(`${provinceCode}:${wardCode}`);
    }

    return { setVisited, hasVisited, storageError };
}

export const visitedWards = createVisitedWardsStore();
