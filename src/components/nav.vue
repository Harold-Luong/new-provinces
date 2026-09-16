<script setup>
import { RouterLink, useRoute } from "vue-router";
const route = useRoute();
</script>
<template>
    <header class="site-header">
        <RouterLink to="/" class="brand" aria-label="Dọc Việt Nam — trang chủ">
            <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="m4 7 8-3 8 3 8-3v21l-8 3-8-3-8 3Z" stroke="currentColor" stroke-width="1.5"/><path d="M12 4v21M20 7v21" stroke="currentColor" stroke-width="1.5"/><path d="m13 10 4 4-3 4 4 4" stroke="#a44b32" stroke-width="2"/></svg>
            <span>Dọc Việt Nam</span>
        </RouterLink>
        <nav aria-label="Điều hướng chính">
            <RouterLink to="/" exact-active-class="active">Trang chủ</RouterLink>
            <RouterLink to="/provinces" active-class="active" :class="{ active: ['wards', 'province-detail'].includes(route.name) }">Tỉnh &amp; thành</RouterLink>
            <RouterLink to="/map" active-class="active">Bản đồ</RouterLink>
        </nav>
    </header>
</template>
<style scoped>
.site-header { max-width: 1320px; margin: auto; padding: 26px 48px; display: flex; justify-content: space-between; align-items: center; gap: 24px; border-bottom: 1px solid var(--border); }
.brand { display: flex; align-items: center; gap: 12px; font: 24px/1.1 var(--serif); color: var(--forest); }
.brand svg { width: 34px; height: 34px; }
nav { display: flex; align-items: center; gap: 32px; }
nav a { font-size: 13px; padding: 10px 0; border-bottom: 2px solid transparent; color: var(--text); }
nav a:hover { color: var(--text-h); }
nav a.active { color: var(--forest); border-color: var(--forest); }
@media (max-width: 700px) { .site-header { padding: 22px 20px 0; flex-wrap: wrap; gap: 18px; } nav { width: 100%; gap: 26px; } nav a { padding-bottom: 14px; } .brand { font-size: 23px; } }
</style>
