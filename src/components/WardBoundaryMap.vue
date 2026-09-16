<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { filteredArr } from "../utils/helper.js";
import { getWardColor } from "../utils/wardColors.js";
import { visitedWards } from "../services/visitedWards.js";

const props = defineProps({
    provinceName: { type: String, required: true },
    boundaries: { type: Object, required: true },
    query: { type: String, default: "" },
    activeCode: { type: String, default: "" },
    selectedCode: { type: String, default: "" },
});
const emit = defineEmits(["select", "update:activeCode"]);
const zoom = ref(1);
const viewport = ref(null);
const dragging = ref(false);
let pan = null;
let suppressClick = false;
const shapes = computed(() => props.boundaries.wards);
const matchingCodes = computed(() => new Set(filteredArr(shapes.value, props.query, "name").map(ward => ward.code)));
const activeWard = computed(() => shapes.value.find(ward => ward.code === (props.activeCode || props.selectedCode)));
const selectedWard = computed(() => shapes.value.find(ward => ward.code === props.selectedCode));
const visitedShapes = computed(() => shapes.value.filter(ward => isVisited(ward.code)));
const outlinedWards = computed(() => shapes.value.filter(ward =>
    ward.code === props.selectedCode || (ward.code === props.activeCode && isVisited(ward.code)),
));

function isVisited(code) {
    return visitedWards.hasVisited(props.boundaries.provinceCode, code);
}

function wardLabel(ward) {
    return `${ward.name} · ${ward.code} · ${isVisited(ward.code) ? "Đã đi" : "Chưa có dữ liệu đã đi"}`;
}

watch(() => props.boundaries, () => {
    resetZoom();
    emit("update:activeCode", "");
}, { immediate: true });

function startPan(event) {
    if (!event.isPrimary || event.button !== 0 || pan) return;
    suppressClick = false;
    if (zoom.value <= 1) return;
    pan = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        left: viewport.value.scrollLeft,
        top: viewport.value.scrollTop,
        target: event.target,
    };
    // Capture on the original shape so a stationary click still selects it.
    pan.target.setPointerCapture(event.pointerId);
}

function movePan(event) {
    if (!pan || event.pointerId !== pan.id) return;
    const dx = event.clientX - pan.x;
    const dy = event.clientY - pan.y;
    // A little pointer jitter should still count as a click/tap.
    if (!dragging.value && Math.hypot(dx, dy) < 5) return;
    dragging.value = true;
    suppressClick = true;
    emit("update:activeCode", "");
    event.preventDefault();
    viewport.value.scrollLeft = pan.left - dx;
    viewport.value.scrollTop = pan.top - dy;
}

function endPan(event) {
    if (!pan || (event && event.pointerId !== pan.id)) return;
    const previous = pan;
    const tapped = event?.type === "pointerup" && event.pointerType === "touch" && !dragging.value;
    pan = null;
    dragging.value = false;
    if (previous.target.hasPointerCapture(previous.id)) {
        previous.target.releasePointerCapture(previous.id);
    }
    // Touch browsers may omit the synthesized click after a captured gesture.
    // Handle a stationary tap here, then ignore any duplicate mouse click.
    if (tapped) {
        const code = previous.target.closest("[data-ward-code]")?.dataset.wardCode;
        if (code) {
            selectWard(code);
            suppressClick = true;
        }
    }
}

function cancelPan() {
    endPan();
}

function preventDragClick(event) {
    if (!suppressClick) return;
    suppressClick = false;
    // Keyboard/assistive activation is independent of the previous drag.
    if (event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
}

onMounted(() => window.addEventListener("blur", cancelPan));
onBeforeUnmount(() => {
    window.removeEventListener("blur", cancelPan);
    cancelPan();
});

function highlightWard(code) {
    if (!dragging.value) emit("update:activeCode", code);
}

function selectWard(code) {
    const ward = shapes.value.find(ward => ward.code === code);
    if (ward) emit("select", ward);
}

function toggleVisited() {
    if (!selectedWard.value) return;
    const code = selectedWard.value.code;
    visitedWards.setVisited(props.boundaries.provinceCode, code, !isVisited(code));
}

function resetZoom() {
    cancelPan();
    suppressClick = false;
    zoom.value = 1;
    viewport.value?.scrollTo(0, 0);
}
</script>

<template>
    <div class="ward-boundary-map">
        <div class="map-controls" aria-label="Thu phóng bản đồ">
            <button type="button" aria-label="Thu nhỏ" :disabled="zoom <= 1" @click="zoom = Math.max(1, zoom - 0.5)">−</button>
            <span>{{ Math.round(zoom * 100) }}%</span>
            <button type="button" aria-label="Phóng to" :disabled="zoom >= 4" @click="zoom = Math.min(4, zoom + 0.5)">+</button>
            <button type="button" @click="resetZoom">Toàn tỉnh</button>
        </div>
        <div class="ward-selection">
            <template v-if="selectedWard">
                <div class="selection-info" aria-live="polite">
                    <strong>{{ selectedWard.name }}</strong>
                    <span>Mã {{ selectedWard.code }} · {{ isVisited(selectedWard.code) ? 'Đã đi' : 'Chưa đánh dấu' }}</span>
                </div>
                <button
                    type="button"
                    class="visit-toggle"
                    :class="{ 'is-visited': isVisited(selectedWard.code) }"
                    :aria-pressed="isVisited(selectedWard.code)"
                    :aria-label="`${isVisited(selectedWard.code) ? 'Bỏ đánh dấu đã đi' : 'Đánh dấu đã đi'}: ${selectedWard.name}`"
                    @click="toggleVisited"
                >{{ isVisited(selectedWard.code) ? '✓ Bỏ đánh dấu' : '+ Đánh dấu đã đi' }}</button>
            </template>
            <p v-else>Chọn một xã/phường trên bản đồ hoặc trong danh sách để đánh dấu đã đi.</p>
        </div>
        <p v-if="visitedWards.storageError.value" class="storage-warning" role="alert">Chưa lưu được trên trình duyệt. Thay đổi hiện chỉ được giữ trong phiên này.</p>
        <p class="pan-hint">{{ zoom > 1 ? 'Giữ và kéo để di chuyển bản đồ. Chạm hoặc bấm để chọn xã/phường.' : 'Phóng to để kéo và xem rõ từng xã/phường.' }}</p>
        <div
            ref="viewport"
            class="map-viewport"
            :class="{ pannable: zoom > 1, dragging }"
            @pointerdown="startPan"
            @pointermove="movePan"
            @pointerup="endPan"
            @pointercancel="endPan"
            @lostpointercapture="endPan"
            @click.capture="preventDragClick"
            @dragstart.prevent
        >
            <svg :viewBox="boundaries.viewBox" :style="{ width: `${zoom * 100}%` }" role="group" :aria-label="`Bản đồ ${shapes.length} xã, phường ${provinceName}`">
                <path
                    v-for="ward in shapes"
                    :key="ward.code"
                    :d="ward.path"
                    :data-ward-code="ward.code"
                    :class="{ active: activeCode === ward.code, selected: selectedCode === ward.code, muted: !matchingCodes.has(ward.code), visited: isVisited(ward.code) }"
                    :style="{ '--ward-color': isVisited(ward.code) ? getWardColor(ward.code) : '#c1c7b8' }"
                    fill-rule="evenodd"
                    role="button"
                    tabindex="0"
                    :aria-label="wardLabel(ward)"
                    :aria-pressed="selectedCode === ward.code"
                    @mouseenter="highlightWard(ward.code)"
                    @mouseleave="highlightWard('')"
                    @focus="emit('update:activeCode', ward.code)"
                    @blur="emit('update:activeCode', '')"
                    @click="selectWard(ward.code)"
                    @keydown.enter.prevent="selectWard(ward.code)"
                    @keydown.space.prevent="selectWard(ward.code)"
                ><title>{{ wardLabel(ward) }}</title></path>
                <!-- Draw borders last so neighboring fills cannot cover half the stroke. -->
                <g class="boundary-outlines" aria-hidden="true" pointer-events="none">
                    <path v-for="ward in outlinedWards" :key="ward.code" :d="ward.path" />
                </g>
            </svg>
        </div>
        <p class="map-hint" role="status">
            {{ activeWard ? wardLabel(activeWard) : 'Di chuột hoặc chạm vào xã, phường để xem tên và mã.' }}
        </p>
        <details class="visited-legend">
            <summary>Đã đi: {{ visitedShapes.length }} / {{ shapes.length }} xã/phường</summary>
            <p class="legend-note"><span class="color-swatch unknown" aria-hidden="true"></span> Xám: chưa có dấu đã đi lưu trên trình duyệt này.</p>
            <ul v-if="visitedShapes.length" class="color-list">
                <li v-for="ward in visitedShapes" :key="ward.code">
                    <button type="button" @click="selectWard(ward.code)" @mouseenter="emit('update:activeCode', ward.code)" @mouseleave="emit('update:activeCode', '')" @focus="emit('update:activeCode', ward.code)" @blur="emit('update:activeCode', '')">
                        <span class="color-swatch" :style="{ backgroundColor: getWardColor(ward.code) }" aria-hidden="true"></span>
                        {{ ward.name }} <span aria-label="Đã đi">✓</span>
                    </button>
                </li>
            </ul>
        </details>
    </div>
</template>

<style scoped>
.map-controls { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; font-size: 11px; }
button { padding: 6px 10px; border: 1px solid var(--border); border-radius: 3px; background: var(--surface); color: var(--text-h); font: inherit; cursor: pointer; }
button:disabled { opacity: 0.4; cursor: default; }
.map-viewport { width: 100%; aspect-ratio: 1; overflow: auto; background: transparent; border-radius: 0; }
.map-viewport.pannable { touch-action: none; user-select: none; -webkit-user-select: none; overscroll-behavior: contain; }
.map-viewport.pannable, .map-viewport.pannable path { cursor: grab; }
.map-viewport.dragging, .map-viewport.dragging path { cursor: grabbing; }
.pan-hint { margin: 0 0 10px; color: var(--text); font-size: 11px; }
svg { display: block; height: auto; }
path { fill: var(--ward-color, #c1c7b8); stroke: #f7f5ee; stroke-width: 0.7; stroke-linejoin: round; cursor: pointer; }
path.muted { opacity: 0.22; }
path.active, path:focus-visible { fill: var(--forest); opacity: 1; }
path.selected { opacity: 1; }
path.visited.active, path.visited:focus-visible { fill: var(--ward-color); opacity: 1; }
.boundary-outlines path { fill: none; stroke: #262b35; stroke-width: 2; vector-effect: non-scaling-stroke; pointer-events: none; }
path:focus { outline: none; }
.map-hint { min-height: 3em; margin: 12px 0 0; font-size: 12px; color: var(--text-h); }
.visited-legend { text-align: left; border-top: 1px solid var(--border); padding-top: 12px; font-size: 12px; }
.visited-legend summary { cursor: pointer; font-weight: 600; }
.legend-note { font-size: 11px; margin: 10px 0; }
.color-swatch { display: inline-block; width: 14px; height: 14px; flex-shrink: 0; border: 1px solid rgb(0 0 0 / 20%); border-radius: 4px; vertical-align: middle; }
.color-swatch.unknown { background: #c1c7b8; }
.color-list { list-style: none; margin: 0; padding: 0; max-height: 160px; overflow: auto; }
.color-list button { display: flex; gap: 8px; align-items: center; width: 100%; text-align: left; margin-top: 4px; }
.ward-selection { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 76px; padding: 12px; margin-bottom: 12px; border: 1px solid var(--border); background: var(--surface); text-align: left; }
.ward-selection > p { font-size: 12px; color: var(--text); }
.selection-info { min-width: 0; }
.selection-info strong { display: block; font-size: 13px; font-weight: 600; }
.selection-info span { display: block; font-size: 10px; color: var(--text); margin-top: 4px; }
.visit-toggle { flex-shrink: 0; font-size: 12px; min-height: 40px; background: var(--forest); color: var(--surface); border-color: var(--forest); }
.visit-toggle:hover { background: #293e2c; }
.visit-toggle.is-visited { background: var(--accent-bg); color: var(--forest); border-color: #a5b197; }
.visit-toggle.is-visited:hover { background: #dce3cf; }
.storage-warning { font-size: 11px; text-align: left; color: var(--accent); margin-bottom: 12px; }
@media (max-width: 700px) { .ward-selection { flex-wrap: wrap; } .visit-toggle { width: 100%; } }
</style>
