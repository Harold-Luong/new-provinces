<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import Search from "../components/Search.vue";
import vietnamMap from "../assets/vietnam-provinces.svg?raw";
import provinces from "../data/provinces.json";
import { filteredArr } from "../utils/helper.js";
import { generateSlugByProvinceName } from "../utils/location.js";

defineProps({ introductory: Boolean });
const mapSvg = vietnamMap.replace(/^<\?xml[^>]*\?>\s*/, "");
const route = useRoute();
const router = useRouter();
const mapCanvas = ref(null);
const query = ref("");
const hoveredName = ref("");
const filteredProvinces = computed(() =>
    filteredArr(provinces, query.value, "name"),
);
const shortName = (name) => name.replace(/^(Tỉnh|Thành phố)\s+/, "");

onMounted(() => {
    mapCanvas.value
        .querySelectorAll("[data-province-code]")
        .forEach((region) => {
            region.setAttribute("tabindex", "0");
            region.setAttribute("role", "button");
            region.setAttribute(
                "aria-label",
                `Xem phường/xã: ${region.getAttribute("name") || region.dataset.provinceName}`,
            );
            region.removeAttribute("aria-labelledby");
        });
    if (
        typeof route.query.province === "string" &&
        /^\d{2}$/.test(route.query.province)
    )
        selectProvince(route.query.province, true);
});

function provinceLocation(province) {
    return { name: "province-detail", params: { provinceNameSlug: generateSlugByProvinceName(province.name) } };
}
function selectProvince(code, replace = false) {
    const province = provinces.find(item => item.code === code);
    if (!province) return;
    // Replace old map query links so Back returns to the actual previous page.
    if (replace) router.replace(provinceLocation(province));
    else router.push(provinceLocation(province));
}
function openProvince(event) {
    const region = event.target.closest("[data-province-code]");
    if (!region || !mapCanvas.value.contains(region)) return;
    if (event.type === "keydown") {
        if (!["Enter", " "].includes(event.key)) return;
        event.preventDefault();
    }
    region.focus({ preventScroll: true });
    selectProvince(region.dataset.provinceCode);
}
function inspectProvince(event) {
    const region = event.target.closest("[data-province-code]");
    hoveredName.value =
        region?.getAttribute("name") || region?.dataset.provinceName || "";
}
</script>

<template>
    <section class="atlas page-shell" aria-labelledby="atlas-title">
        <aside class="atlas-sidebar">
            <h1 id="atlas-title" v-if="introductory">
                Đánh dấu<br /><em>nơi đã đi</em>
            </h1>
            <h1 id="atlas-title" v-else>Bản đồ Việt&nbsp;Nam</h1>
            <div class="atlas-numbers">
                <div><strong>34</strong><span>TỈNH &amp; THÀNH</span></div>
                <div><strong>3.321</strong><span>XÃ &amp; PHƯỜNG</span></div>
            </div>
            <div class="province-picker">
                <div class="picker-heading">
                    <h2>Tỉnh, thành phố</h2>
                    <span>{{ filteredProvinces.length }} / {{ provinces.length }}</span>
                </div>
                <Search
                    placeholder="Tìm tỉnh, thành phố…"
                    label="Tìm tỉnh trên bản đồ"
                    @search="query = $event"
                />
                <ul class="picker-list" aria-label="Chọn tỉnh trên bản đồ">
                    <li
                        v-for="province in filteredProvinces"
                        :key="province.code"
                    >
                        <RouterLink :to="provinceLocation(province)">
                            <span class="province-code">{{
                                province.code
                            }}</span
                            ><span>{{ shortName(province.name) }}</span
                            ><span class="row-arrow" aria-hidden="true">↗</span>
                        </RouterLink>
                    </li>
                </ul>
                <p
                    v-if="!filteredProvinces.length"
                    class="no-result"
                    role="status"
                >
                    Không tìm thấy tỉnh, thành phố phù hợp.
                </p>
                <RouterLink class="all-provinces" to="/provinces"
                    >Xem danh sách tỉnh &amp; thành
                    <span aria-hidden="true">→</span></RouterLink
                >
            </div>
        </aside>
        <div class="atlas-main">
            <figure class="map-sheet">
                <div class="sheet-heading">
                    <span>VIỆT NAM</span><span>BẢN ĐỒ HÀNH CHÍNH</span>
                </div>
                <div class="map-stage">
                    <div class="compass" aria-hidden="true">
                        <span>B</span
                        ><svg viewBox="0 0 32 54">
                            <path
                                d="M16 2 24 42 16 34 8 42Z"
                                fill="none"
                                stroke="currentColor"
                            />
                            <path d="M16 2v32L8 42Z" fill="currentColor" />
                        </svg>
                    </div>
                    <div
                        ref="mapCanvas"
                        class="map-canvas"
                        role="group"
                        aria-label="Bản đồ Việt Nam với 34 tỉnh, thành phố"
                        @click="openProvince"
                        @keydown="openProvince"
                        @mouseover="inspectProvince"
                        @focusin="inspectProvince"
                        @mouseleave="hoveredName = ''"
                        @focusout="hoveredName = ''"
                        v-html="mapSvg"
                    ></div>
                </div>
                <figcaption class="sheet-caption">
                    <span class="map-dot" aria-hidden="true"></span
                    ><span>{{
                        hoveredName ||
                        "Chọn tỉnh, thành phố để xem các xã, phường"
                    }}</span
                    ><span class="sheet-index" aria-hidden="true">VN / 01</span>
                </figcaption>
            </figure>
            <div class="map-footnote">
                <p>Gồm Hoàng Sa &amp; Trường Sa.</p>
                <a
                    href="https://commons.wikimedia.org/wiki/File:Blank_Map_of_provinces_of_Vietnam.svg"
                    target="_blank"
                    rel="noopener noreferrer"
                    >Bản đồ: Thomson Walt · CC0 ↗</a
                >
            </div>
        </div>
    </section>
</template>

<style scoped>
.atlas {
    display: grid;
    grid-template-columns: 310px minmax(0, 1fr);
    gap: 60px;
    padding-top: 42px;
}
.atlas-sidebar {
    padding-top: 12px;
}
h1 {
    font-size: 48px;
    line-height: 1.16;
}
h1 em {
    color: var(--forest);
    font-weight: 400;
}
.atlas-numbers {
    display: flex;
    gap: 42px;
    margin: 28px 0 32px;
    padding-bottom: 26px;
    border-bottom: 1px solid var(--border);
}
.atlas-numbers strong {
    display: block;
    font: 32px/1.2 var(--serif);
    color: var(--forest);
}
.atlas-numbers span {
    display: block;
    font-size: 9px;
    letter-spacing: 1.5px;
    color: var(--text);
    margin-top: 8px;
}
.picker-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
}
.picker-heading h2 {
    font-size: 21px;
}
.picker-heading > span {
    font-size: 10px;
    color: var(--text);
}
.picker-list {
    list-style: none;
    padding: 0;
    margin: 12px 0;
    max-height: 202px;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #c5cbbd transparent;
}
.picker-list a {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 15px;
    padding: 11px 10px 11px 3px;
    background: none;
    border: 0;
    border-bottom: 1px solid var(--border);
    border-radius: 0;
    text-align: left;
    font-size: 13px;
}
.picker-list a:hover {
    background: var(--accent-bg);
}
.province-code {
    font: 10px var(--mono);
    color: #7b8072;
}
.row-arrow {
    margin-left: auto;
    color: #8e9782;
}
.all-provinces {
    display: flex;
    justify-content: space-between;
    color: var(--forest);
    font-size: 12px;
    padding-top: 10px;
}
.all-provinces:hover {
    color: var(--accent);
}
.no-result {
    padding: 16px 0;
    color: var(--text);
    font-size: 12px;
}
.map-sheet {
    border: 1px solid #cfd4c4;
    background: #eef0e5;
    padding: 22px 26px 0;
}
.sheet-heading {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    letter-spacing: 2px;
    color: #65735e;
    padding-bottom: 14px;
    border-bottom: 1px solid #d5dacb;
}
.sheet-heading > span:first-child {
    font-weight: 700;
}
.map-stage {
    position: relative;
}
.compass {
    position: absolute;
    left: 3px;
    top: 30px;
    width: 32px;
    text-align: center;
    color: #65735e;
    font: 9px var(--mono);
    pointer-events: none;
}
.compass svg {
    display: block;
    width: 26px;
    margin: 4px auto 0;
}
.map-canvas :deep(svg) {
    display: block;
    width: 100%;
    height: auto;
    min-height: 380px;
}
.map-canvas :deep(svg > path),
.map-canvas :deep(#hoang-sa-islands),
.map-canvas :deep(#truong-sa-islands) {
    fill: #b8c4a5 !important;
    stroke: #eef0e5;
    transition: fill 0.16s;
}
.map-canvas :deep(svg > path:is(:hover, :focus-visible)),
.map-canvas :deep(svg:has(#hoang-sa:is(:hover, :focus-visible)) > #VN48),
.map-canvas :deep(svg:has(#truong-sa:is(:hover, :focus-visible)) > #VN56),
.map-canvas
    :deep(
        svg:has(
                #VN48:is(:hover, :focus-visible),
                #hoang-sa:is(:hover, :focus-visible)
            )
            #hoang-sa-islands
    ),
.map-canvas
    :deep(
        svg:has(
                #VN56:is(:hover, :focus-visible),
                #truong-sa:is(:hover, :focus-visible)
            )
            #truong-sa-islands
    ) {
    fill: var(--forest) !important;
    cursor: pointer;
}
.map-canvas :deep([data-province-code]:focus) {
    outline: none;
}
.map-canvas :deep(.archipelago-label) {
    fill: #55644d;
    stroke: #eef0e5;
}
.sheet-caption {
    min-height: 58px;
    display: flex;
    align-items: center;
    gap: 9px;
    border-top: 1px solid #d5dacb;
    font-size: 11px;
    color: #56634e;
}
.map-dot {
    width: 6px;
    height: 6px;
    background: var(--forest);
    border-radius: 50%;
    flex-shrink: 0;
}
.sheet-index {
    margin-left: auto;
    font: 9px var(--mono);
    white-space: nowrap;
}
.map-footnote {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    font-size: 10px;
    color: var(--text);
    margin-top: 13px;
}
.map-footnote a:hover {
    color: var(--accent);
}
@media (min-width: 1400px) {
    .map-stage {
        padding: 8px;
    }
}
@media (max-width: 1050px) {
    .atlas {
        gap: 30px;
        grid-template-columns: 270px minmax(0, 1fr);
    }
    h1 {
        font-size: 42px;
    }
    .map-sheet {
        padding-inline: 16px;
    }
}
@media (max-width: 780px) {
    .atlas {
        grid-template-columns: 1fr;
        gap: 30px;
    }
    .atlas-sidebar {
        display: contents;
    }
    h1 {
        font-size: 44px;
    }
    .atlas-numbers {
        margin: -8px 0 0;
        padding-bottom: 22px;
    }
    .atlas-main {
        grid-row: 3;
    }
    .province-picker {
        margin-top: 2px;
    }
    .map-canvas :deep(svg) {
        min-height: 0;
    }
    .map-sheet {
        padding-top: 16px;
    }
    .map-footnote {
        flex-wrap: wrap;
        gap: 4px;
    }
    .compass {
        top: 20px;
    }
}
</style>
