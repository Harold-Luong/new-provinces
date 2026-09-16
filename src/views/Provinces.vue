<script setup>
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import provinces from "../data/provinces.json";
import wards from "../data/wards.json";
import Search from "../components/Search.vue";
import { filteredArr } from "../utils/helper.js";
import { generateSlugByProvinceName } from "../utils/location.js";
const query = ref("");
const filteredProvinces = computed(() => filteredArr(provinces, query.value, "name"));
const shortName = name => name.replace(/^(Tỉnh|Thành phố)\s+/, "");
</script>
<template>
    <section class="page-shell" aria-labelledby="provinces-title">
        <header class="page-heading">
            <h1 id="provinces-title">Tỉnh, thành phố</h1>
            <RouterLink class="text-link" to="/map">Xem bản đồ ↗</RouterLink>
        </header>
        <div class="catalog-toolbar"><Search placeholder="Tìm tỉnh, thành phố…" @search="query = $event" /><p class="result-count" role="status">{{ filteredProvinces.length }} / {{ provinces.length }} tỉnh, thành</p></div>
        <p v-if="!filteredProvinces.length" class="empty-state">Không tìm thấy tỉnh, thành phố phù hợp. Bạn có thể thử tìm không dấu.</p>
        <ul v-else class="province-grid">
            <li v-for="province in filteredProvinces" :key="province.code">
                <RouterLink :to="{ name: 'province-detail', params: { provinceNameSlug: generateSlugByProvinceName(province.name) } }">
                    <span class="code">{{ province.code }}</span>
                    <div><span class="province-type">{{ province.name.startsWith('Tỉnh') ? 'TỈNH' : 'THÀNH PHỐ' }}</span><h2>{{ shortName(province.name) }}</h2><p>{{ wards[province.code]?.length ?? 0 }} xã, phường</p></div>
                    <span class="arrow" aria-hidden="true">↗</span>
                </RouterLink>
            </li>
        </ul>
    </section>
</template>
<style scoped>
.province-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 36px; list-style: none; padding: 0; margin: 0; }
.province-grid li { border-bottom: 1px solid var(--border); }
.province-grid a { display: flex; align-items: start; gap: 18px; padding: 29px 8px; height: 100%; transition: background .15s; }
.province-grid a:hover { background: var(--accent-bg); }
.code { color: var(--accent); font: 12px var(--mono); padding-top: 5px; }
.province-type { font-size: 9px; letter-spacing: 1.6px; color: var(--text); }
h2 { font-size: 25px; line-height: 1.3; margin: 6px 0 9px; }
.province-grid p { color: var(--text); font-size: 11px; }
.arrow { margin-left: auto; color: #808c74; padding-top: 25px; }
@media (max-width: 1000px) { .province-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; } }
@media (max-width: 560px) { .province-grid { grid-template-columns: 1fr; } .province-grid a { padding: 22px 6px; } }
</style>
