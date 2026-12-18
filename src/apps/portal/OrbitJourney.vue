<script setup>
defineProps({ direction: { type: String, required: true } })
</script>

<template>
  <div class="orbit-journey" :class="'orbit-journey--' + direction" aria-hidden="true">
    <div class="orbit-journey__wash"></div>
    <svg class="orbit-journey__ring" viewBox="0 0 360 360" fill="none">
      <circle cx="180" cy="180" r="151" stroke="#fff9e6" stroke-width="2"/>
      <ellipse cx="180" cy="180" rx="173" ry="58" transform="rotate(-27 180 180)" stroke="#d7ccf5" stroke-width="2"/>
      <path d="M66 74v30m-15-15h30m207 142v24m-12-12h24M275 52v32m-16-16h32" stroke="#fff9e6" stroke-width="3" stroke-linecap="round"/>
      <path d="M96 266c-23-9-27-27-27-38 24 6 36 20 27 38Zm188-101c20-13 22-33 18-44-21 10-29 28-18 44Z" fill="#b8cdb0"/>
    </svg>
  </div>
</template>

<style scoped>
.orbit-journey { position: fixed; inset: 0; z-index: 10020; display: grid; place-items: center; overflow: hidden; pointer-events: none; }
.orbit-journey__wash { position: absolute; inset: 0; background: radial-gradient(ellipse at 68% 30%, #a7c9d9, transparent 56%), linear-gradient(145deg, #1d103f, #a896cc 47%, #faf7ed 80%); animation: galaxia-orbit-wash 1080ms both; }
.orbit-journey__ring { position: absolute; width: min(76vw, 52rem); transform-origin: center; animation: galaxia-orbit-ring 1080ms both; }
.orbit-journey--return .orbit-journey__wash { animation-direction: reverse; }
.orbit-journey--return .orbit-journey__ring { animation-direction: reverse; }
@keyframes galaxia-orbit-wash {
  0% { opacity: 0; transform: scale(1.09); }
  27%, 63% { opacity: 1; }
  100% { opacity: 0; transform: scale(1); }
}
@keyframes galaxia-orbit-ring {
  0% { opacity: 0; transform: scale(.13) rotate(-23deg); }
  24% { opacity: 1; }
  70% { opacity: .7; }
  100% { opacity: 0; transform: scale(2.4) rotate(18deg); }
}
@media (prefers-reduced-motion: reduce) { .orbit-journey { display: none; } }
</style>
