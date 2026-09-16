<script setup>
import { ref } from "vue";

defineProps({ placeholder: { type: String, default: "Tìm theo tên…" }, label: { type: String, default: "Tìm kiếm theo tên" } });
const emit = defineEmits(["search"]);
const query = ref("");
function update(value) { query.value = value; emit("search", value); }
</script>
<template>
    <div class="search-field">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" stroke-width="1.4"/><path d="m13 13 4 4" stroke="currentColor" stroke-width="1.4"/></svg>
        <input type="search" :value="query" :placeholder="placeholder" :aria-label="label" @input="update($event.target.value)" />
        <button v-if="query" type="button" aria-label="Xóa tìm kiếm" @click="update('')">×</button>
    </div>
</template>
<style scoped>
.search-field { display: flex; align-items: center; gap: 10px; min-width: 0; border: 1px solid var(--border); border-radius: 3px; background: var(--surface); padding: 0 13px; }
.search-field:focus-within { border-color: var(--forest); box-shadow: 0 0 0 1px var(--forest); }
svg { width: 18px; height: 18px; flex-shrink: 0; color: var(--text); }
input { width: 100%; min-width: 0; border: 0; background: none; padding: 12px 0; outline: 0; color: var(--text-h); font-size: 13px; }
input::-webkit-search-cancel-button { display: none; }
input::placeholder { color: #7b8072; }
button { border: 0; padding: 4px 8px; margin-right: -8px; background: none; font-size: 20px; line-height: 1; }
</style>
