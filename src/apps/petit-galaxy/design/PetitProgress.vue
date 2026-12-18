<script setup>
import { computed } from 'vue'
const props = defineProps({ value: Number, max: { type: Number, default: 100 }, label: { type: String, required: true }, circle: Boolean })
const fraction = computed(() => Math.max(0, Math.min(1, (props.value || 0) / Math.max(1, props.max))))
</script>
<template>
  <div v-if="circle" class="petit-ring" role="progressbar" :aria-label="label" :aria-valuenow="Math.round(fraction * 100)">
    <svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="34" r="28" fill="none" stroke="var(--petit-sand)" stroke-width="7"/><circle cx="34" cy="34" r="28" pathLength="100" fill="none" stroke="var(--petit-progress)" stroke-width="7" stroke-linecap="round" :stroke-dasharray="fraction * 100 + ' 100'" transform="rotate(-90 34 34)"/></svg>
    <span aria-hidden="true">{{ Math.round(fraction * 100) }}%</span>
  </div>
  <progress v-else class="petit-progress" :aria-label="label" :value="fraction" max="1"></progress>
</template>
<style scoped>
.petit-ring { display:grid; place-items:center; width:68px; aspect-ratio:1; font-weight:850; }
.petit-ring>* { grid-area:1/1; }
.petit-ring svg { width:100%; }
.petit-progress { display:block; width:100%; height:.65rem; border:0; border-radius:999px; overflow:hidden; appearance:none; color:var(--petit-progress); background:var(--petit-sand); }
.petit-progress::-webkit-progress-bar { background:var(--petit-sand); }
.petit-progress::-webkit-progress-value, .petit-progress::-moz-progress-bar { background:var(--petit-progress); }
.petit-progress::-webkit-progress-value { background:var(--petit-progress); }
</style>
