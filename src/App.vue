<script setup>
import Nav from "./components/nav.vue";
import { RouterLink, RouterView } from "vue-router";
</script>
<template>
    <a class="skip-link" href="#main-content">Đến nội dung chính</a>
    <Nav />
    <main id="main-content" tabindex="-1"><RouterView /></main>
    <footer class="site-footer">
        <p>Dọc Việt Nam</p>
        <RouterLink to="/provinces">Tra cứu tỉnh &amp; thành <span aria-hidden="true">↗</span></RouterLink>
    </footer>
</template>
<style scoped>
main { min-height: calc(100dvh - 200px); }
.site-footer { max-width: 1224px; margin: 0 auto; padding: 22px 0 28px; display: flex; justify-content: space-between; gap: 16px; border-top: 1px solid var(--border); color: var(--text); font-size: 11px; }
.site-footer a:hover { color: var(--accent); }
.skip-link { position: fixed; top: -80px; left: 16px; z-index: 10; padding: 12px 20px; background: var(--surface); }
.skip-link:focus { top: 12px; }
@media (max-width: 1320px) { .site-footer { margin-inline: 48px; } }
@media (max-width: 700px) { .site-footer { margin-inline: 20px; flex-direction: column; } }
</style>
