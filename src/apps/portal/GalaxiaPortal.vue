<script setup>
import { portalIcons } from './portalIcons.js'
defineProps({ app: { type: Object, required: true }, busy: Boolean })
defineEmits(['travel'])
</script>

<template>
  <a class="galaxia-portal" :href="app.basePath" :aria-label="'Entrar en ' + app.name" :aria-busy="busy || undefined"
    @click.exact.prevent="$emit('travel', app)">
    <img v-if="portalIcons[app.icon]" :src="portalIcons[app.icon]" alt="" width="44" height="44">
    <svg v-else viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
      <circle cx="20" cy="20" r="10" fill="#bfa8fb"/>
      <ellipse cx="20" cy="20" rx="17" ry="6" transform="rotate(-25 20 20)" fill="none" stroke="#fff" stroke-width="2"/>
    </svg>
  </a>
</template>

<style scoped>
.galaxia-portal { position: fixed; right: max(18px, env(safe-area-inset-right)); bottom: var(--public-floating-bottom, 34px); z-index: 900; box-sizing: border-box; display: grid; place-items: center; width: 60px; height: 60px; border: 1px solid #c5a5ff; border-radius: 50%; background: #281750; box-shadow: 0 0 0 4px #b19cf137, 0 0 22px #9d68ea58; transition: transform 160ms ease; }
.galaxia-portal:hover { transform: translateY(-2px); }
.galaxia-portal:active { transform: scale(.91); }
.galaxia-portal:focus-visible { outline: 3px solid #fff9db; outline-offset: 4px; }
.galaxia-portal[aria-busy="true"] { cursor: progress; }
@media (prefers-reduced-motion: reduce) { .galaxia-portal { transition: none; } }
</style>
