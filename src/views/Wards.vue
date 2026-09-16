<script setup>
import { ref, watch, computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { getProvinceBySlug, getWards } from "../services/locationCatalog.js";
import { sortArr, filteredArr } from "../utils/helper.js";
import Search from "../components/Search.vue";
import { visitedWards } from "../services/visitedWards.js";
import { getWardColor } from "../utils/wardColors.js";

const route = useRoute();
const province = ref(null);

const wards = ref([]);
const loading = ref(false);
const error = ref("");
const loadAttempt = ref(0);
const searchQuery = ref("");

const handleSearch = (query) => {
    searchQuery.value = query;
};

watch(
    [() => route.params.provinceNameSlug, loadAttempt],
    async ([slug], previous, onCleanup) => {
        let active = true;
        onCleanup(() => {
            active = false;
        });

        if (previous?.[0] !== slug) searchQuery.value = "";
        loading.value = true;
        error.value = "";
        province.value = null;
        wards.value = [];

        try {
            const selectedProvince = await getProvinceBySlug(slug);
            if (!active) return;
            if (!selectedProvince) {
                error.value = "Không tìm thấy tỉnh/thành phố trong đường dẫn.";
                return;
            }

            province.value = selectedProvince;
            const data = await getWards(selectedProvince.code);
            if (active) wards.value = sortArr(data, "name");
        } catch {
            if (active)
                error.value =
                    "Không tải được danh sách phường/xã. Vui lòng thử lại.";
        } finally {
            if (active) loading.value = false;
        }
    },
    { immediate: true, flush: "post" },
);

const filteredWards = computed(() => {
    return filteredArr(wards.value, searchQuery.value, "name");
});
</script>
<template>
    <section class="page-shell" aria-labelledby="wards-title">
        <RouterLink class="breadcrumb" to="/provinces">← Tất cả tỉnh &amp; thành</RouterLink>
        <header class="page-heading">
            <div>
                <p v-if="province" class="eyebrow">Xã, phường / Mã tỉnh {{ province.code }}</p>
                <h1 id="wards-title">{{ province?.name || 'Xã & phường' }}</h1>
            </div>
            <RouterLink v-if="province" class="text-link" :to="{ name: 'province-detail', params: { provinceNameSlug: route.params.provinceNameSlug } }">Xem bản đồ tỉnh ↗</RouterLink>
        </header>
        <div class="catalog-toolbar"><Search :key="route.params.provinceNameSlug" placeholder="Tìm xã, phường…" @search="handleSearch" /><p class="result-count" role="status">{{ filteredWards.length }} / {{ wards.length }} xã, phường</p></div>
        <p v-if="loading" class="empty-state" role="status">Đang mở danh mục…</p>
        <div v-else-if="error" class="empty-state" role="alert"><p>{{ error }}</p><button @click="loadAttempt++">Thử lại</button></div>
        <p v-else-if="!wards.length" class="empty-state">Tỉnh, thành phố này chưa có dữ liệu xã/phường.</p>
        <p v-else-if="!filteredWards.length" class="empty-state">Không tìm thấy xã/phường phù hợp. Thử một tên khác hoặc tìm không dấu.</p>
        <ul v-else class="ward-directory">
            <li v-for="ward in filteredWards" :key="ward.code"><span class="ward-code">{{ ward.code }}</span><span class="ward-name">{{ ward.name }}</span><span v-if="visitedWards.hasVisited(province.code, ward.code)" class="visited-label"><i :style="{ background: getWardColor(ward.code) }" aria-hidden="true"></i>Đã đi</span></li>
        </ul>
    </section>
</template>
<style scoped>
.ward-directory { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 48px; }
.ward-directory li { display: flex; align-items: center; gap: 22px; padding: 22px 4px; border-bottom: 1px solid var(--border); }
.ward-code { font: 11px var(--mono); color: var(--text); }
.ward-name { font-size: 14px; }
.visited-label { margin-left: auto; font-size: 10px; white-space: nowrap; }
.visited-label i { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 5px; }
@media (max-width: 700px) { .ward-directory { grid-template-columns: 1fr; } .ward-directory li { padding-block: 18px; } }
</style>
