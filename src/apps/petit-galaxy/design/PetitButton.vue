<script setup>
import PetitIcon from './PetitIcon.vue'
defineProps({ to: String, icon: String, variant: { type: String, default: 'secondary' }, disabled: Boolean, busy: Boolean })
</script>
<template>
  <RouterLink v-if="to && !disabled && !busy" :to="to" class="petit-action" :class="'petit-action--' + variant">
    <PetitIcon v-if="icon" :name="icon" /> <slot />
  </RouterLink>
  <button v-else type="button" class="petit-action" :class="'petit-action--' + variant" :disabled="disabled || busy" :aria-busy="busy || undefined">
    <PetitIcon v-if="icon" :name="icon" /> <slot />
  </button>
</template>
