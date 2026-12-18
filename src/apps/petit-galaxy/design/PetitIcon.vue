<script setup>
import { icons } from './icons.js'
defineProps({ name: { type: String, required: true }, size: { type: Number, default: 24 } })
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 32 32" aria-hidden="true" focusable="false" class="petit-icon">
    <path :d="icons[name]?.[0] || icons.star[0]" :fill="icons[name]?.[1] || 'var(--petit-icon-fill)'" stroke="currentColor"
      stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path v-if="icons[name]?.[2]" :d="icons[name][2]" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
</template>
