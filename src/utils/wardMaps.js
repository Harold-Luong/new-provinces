// Discover files without importing their URL modules on page load.
// Calling a loader imports only the selected province's URL module.
const mapLoaders = import.meta.glob("../assets/maps/[0-9][0-9]-wards.json", {
    query: "?url",
    import: "default",
});

export function getWardMapLoader(provinceCode) {
    return mapLoaders[`../assets/maps/${provinceCode}-wards.json`] ?? null;
}
