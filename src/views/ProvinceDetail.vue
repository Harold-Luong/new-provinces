<script setup>
import { computed, nextTick, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import Search from "../components/Search.vue";
import WardBoundaryMap from "../components/WardBoundaryMap.vue";
import { getProvinceBySlug, getWards } from "../services/locationCatalog.js";
import { getWardCatalog } from "../services/wardCatalog.js";
import { visitedWards } from "../services/visitedWards.js";
import { filteredArr, sortArr } from "../utils/helper.js";
import { getWardColor } from "../utils/wardColors.js";

const route = useRoute();
const province = ref(null);
const wards = ref([]);
const boundaries = ref(null);
const loading = ref(true);
const mapLoading = ref(false);
const error = ref("");
const mapError = ref("");
const retry = ref(0);
const query = ref("");
const activeWardCode = ref("");
const selectedWardCode = ref("");
const mapPanel = ref(null);
const filteredWards = computed(() => filteredArr(wards.value, query.value, "name"));
const visitedCount = computed(() => wards.value.filter(ward => visitedWards.hasVisited(province.value?.code, ward.code)).length);

watch([() => route.params.provinceNameSlug, retry], async ([slug], previous, onCleanup) => {
    let active = true;
    onCleanup(() => { active = false; });
    province.value = null;
    wards.value = [];
    boundaries.value = null;
    selectedWardCode.value = "";
    activeWardCode.value = "";
    if (previous?.[0] !== slug) query.value = "";
    loading.value = true;
    mapLoading.value = false;
    error.value = "";
    mapError.value = "";
    try {
        const item = await getProvinceBySlug(slug);
        if (!active) return;
        if (!item) {
            error.value = "Không tìm thấy tỉnh/thành phố trong đường dẫn.";
            return;
        }
        const list = await getWards(item.code);
        if (!active) return;
        province.value = item;
        wards.value = sortArr(list, "name");
        loading.value = false;
        mapLoading.value = true;
        try {
            const catalog = await getWardCatalog(item.code);
            if (active) boundaries.value = catalog.boundaries;
        } catch {
            if (active) mapError.value = "Chưa tải được bản đồ. Bạn vẫn có thể tra cứu danh sách xã/phường.";
        }
    } catch {
        if (active) error.value = "Không mở được thông tin tỉnh/thành phố. Vui lòng thử lại.";
    } finally {
        if (active) {
            loading.value = false;
            mapLoading.value = false;
        }
    }
}, { immediate: true });

async function selectFromList(ward) {
    selectedWardCode.value = ward.code;
    await nextTick();
    // On a narrow screen the map is above the list; bring its action into view.
    if (window.matchMedia("(max-width: 800px)").matches && boundaries.value) {
        const control = mapPanel.value?.querySelector(".visit-toggle");
        control?.scrollIntoView({ block: "center" });
        control?.focus({ preventScroll: true });
    }
}
</script>

<template>
    <section class="province-detail page-shell" aria-labelledby="province-title">
        <RouterLink class="breadcrumb" to="/provinces">← Tất cả tỉnh &amp; thành</RouterLink>
        <header class="page-heading">
            <div>
                <p v-if="province" class="eyebrow">Mã tỉnh {{ province.code }}</p>
                <h1 id="province-title">{{ province?.name || 'Chi tiết tỉnh & thành' }}</h1>
                <p v-if="province" class="province-summary"><span>{{ wards.length }} xã, phường</span><span aria-hidden="true">·</span><span role="status">{{ visitedCount }} nơi đã đi</span></p>
            </div>
            <RouterLink class="text-link" to="/map">Về bản đồ Việt Nam ↗</RouterLink>
        </header>

        <p v-if="loading" class="empty-state" role="status">Đang mở thông tin tỉnh/thành phố…</p>
        <div v-else-if="error" class="empty-state" role="alert"><p>{{ error }}</p><button type="button" @click="retry++">Thử lại</button></div>
        <div v-else-if="province" class="detail-layout">
            <section ref="mapPanel" class="province-map" aria-labelledby="province-map-title" :aria-busy="mapLoading">
                <div class="section-heading"><h2 id="province-map-title">Bản đồ xã &amp; phường</h2><a class="jump-to-list" href="#province-wards">Tìm xã/phường ↓</a></div>
                <div class="map-paper">
                    <p v-if="mapLoading" class="map-message" role="status">Đang tải bản đồ…</p>
                    <div v-else-if="mapError" class="map-message" role="alert"><p>{{ mapError }}</p><button type="button" @click="retry++">Tải lại bản đồ</button></div>
                    <WardBoundaryMap
                        v-else-if="boundaries"
                        :key="province.code"
                        v-model:active-code="activeWardCode"
                        :selected-code="selectedWardCode"
                        :province-name="province.name"
                        :boundaries="boundaries"
                        :query="query"
                        @select="selectedWardCode = $event.code"
                    />
                    <p v-else class="map-message">Tỉnh/thành phố này chưa có bản đồ xã/phường.</p>
                </div>
                <p class="local-note">Dấu đã đi được lưu trên trình duyệt này.</p>
            </section>

            <aside id="province-wards" class="wards-panel" aria-labelledby="province-wards-title">
                <div class="section-heading"><h2 id="province-wards-title">Xã &amp; phường</h2><span class="ward-count">{{ wards.length }}</span></div>
                <Search :key="route.params.provinceNameSlug" placeholder="Tìm xã, phường…" label="Tìm xã, phường trong tỉnh" @search="query = $event" />
                <p class="search-count" role="status">{{ filteredWards.length }} / {{ wards.length }} xã, phường</p>
                <p v-if="!filteredWards.length" class="no-wards">Không tìm thấy xã/phường phù hợp. Thử một tên khác hoặc tìm không dấu.</p>
                <ul v-else class="ward-list">
                    <li v-for="ward in filteredWards" :key="ward.code">
                        <button type="button" :aria-pressed="selectedWardCode === ward.code" :class="{ selected: selectedWardCode === ward.code, active: activeWardCode === ward.code }" @click="selectFromList(ward)" @mouseenter="activeWardCode = ward.code" @mouseleave="activeWardCode = ''" @focus="activeWardCode = ward.code" @blur="activeWardCode = ''">
                            <strong><i v-if="visitedWards.hasVisited(province.code, ward.code)" class="visited-swatch" :style="{ backgroundColor: getWardColor(ward.code) }" aria-hidden="true"></i>{{ ward.name }}</strong>
                            <span>Mã {{ ward.code }}<span v-if="visitedWards.hasVisited(province.code, ward.code)" class="visited-label">✓ Đã đi</span></span>
                        </button>
                    </li>
                </ul>
                <RouterLink class="directory-link" :to="{ name: 'wards', params: { provinceNameSlug: route.params.provinceNameSlug } }">Mở danh sách đầy đủ →</RouterLink>
            </aside>
        </div>
    </section>
</template>

<style scoped>
.province-detail { padding-top: 30px; }
.page-heading { border-bottom: 1px solid var(--border); padding-bottom: 30px; }
.province-summary { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; font-size: 13px; }
.detail-layout { display: grid; grid-template-columns: minmax(0, 1fr) 330px; align-items: start; gap: 42px; }
.province-map, .wards-panel { min-width: 0; }
.section-heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 20px; }
.section-heading h2 { font-size: 25px; }
.map-paper { background: #eef0e5; border: 1px solid #d7ddcd; padding: 22px; }
.map-paper :deep(.ward-boundary-map) { max-width: 620px; margin: auto; }
.map-message { padding: 100px 20px; text-align: center; color: var(--text); font-size: 13px; }
.map-message button { margin-top: 18px; }
.local-note { font-size: 11px; color: var(--text); margin-top: 14px; }
.wards-panel { position: sticky; top: 24px; scroll-margin-top: 24px; }
.ward-count { font: 12px var(--mono); color: var(--text); }
.search-count { font: 10px var(--mono); color: var(--text); margin: 16px 0 10px; }
.ward-list { list-style: none; padding: 0; margin: 0; max-height: min(620px, 65dvh); overflow-y: auto; scrollbar-width: thin; scrollbar-color: #c5cbbd transparent; }
.ward-list li { border-bottom: 1px solid var(--border); }
.ward-list button { display: flex; flex-direction: column; gap: 6px; width: 100%; padding: 15px 12px; border: 0; border-radius: 0; background: transparent; text-align: left; }
.ward-list button strong { font-weight: 500; font-size: 13px; color: var(--text-h); }
.ward-list button > span { font: 10px var(--mono); color: var(--text); }
.ward-list button:hover, .ward-list button.active { background: var(--accent-bg); }
.ward-list button.selected { background: var(--accent-bg); box-shadow: inset 3px 0 var(--forest); }
.ward-list button:focus-visible { outline-offset: -2px; }
.visited-swatch { display: inline-block; width: 9px; height: 9px; margin-right: 7px; border-radius: 50%; }
.visited-label { margin-left: 16px; color: var(--forest); }
.no-wards { padding: 24px 0; font-size: 13px; color: var(--text); }
.directory-link { display: inline-block; font-size: 12px; color: var(--forest); margin-top: 20px; }
.directory-link:hover { color: var(--accent); }
.jump-to-list { display: none; font-size: 11px; color: var(--forest); }
@media (max-width: 1000px) { .detail-layout { grid-template-columns: minmax(0, 1fr) 280px; gap: 28px; } .map-paper { padding: 16px; } }
@media (max-width: 800px) { .detail-layout { grid-template-columns: 1fr; gap: 36px; } .wards-panel { position: static; } .jump-to-list { display: block; } .section-heading h2 { font-size: 23px; } .ward-list { max-height: 480px; } .map-paper { padding: 12px; } }
</style>
