<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
const props = defineProps({ open: Boolean, target: Object, title: { type: String, required: true }, sheet: Boolean })
const emit = defineEmits(['close'])
const dialog = ref(null)
let origin
function close() {
  origin?.focus?.({preventScroll:true})
  emit('close')
}
watch([() => props.open, dialog], async ([open, element]) => {
  if (!element) return
  await nextTick()
  if (props.open && open && !element.open) {
    origin = document.activeElement
    element.showModal()
  } else if (!props.open && element.open) element.close()
})
onBeforeUnmount(() => { if (dialog.value?.open) dialog.value.close() })
</script>
<template>
  <Teleport v-if="target" :to="target">
    <dialog ref="dialog" class="petit-dialog petit-card" :class="{ 'petit-dialog--sheet': sheet }" :aria-label="title" @close="close">
      <h2 class="petit-h2">{{ title }}</h2>
      <slot />
      <form method="dialog"><button class="petit-action" autofocus>Cerrar</button></form>
    </dialog>
  </Teleport>
</template>
<style scoped>
.petit-dialog { width:min(calc(100% - 2rem), 32rem); margin:auto; color:var(--petit-cacao); font-family:var(--petit-body-font); max-height:calc(100dvh - 2rem); }
.petit-dialog::backdrop { background:var(--petit-dim); }
@media (max-width: 640px) {
  .petit-dialog--sheet { width:100%; max-width:none; margin:auto 0 0; inset:auto 0 0; padding-bottom:max(1.5rem, env(safe-area-inset-bottom)); border-radius:24px 24px 0 0; }
}
</style>
