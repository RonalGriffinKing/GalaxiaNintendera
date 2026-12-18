<script setup>
import { onBeforeUnmount, onErrorCaptured, onMounted, shallowRef } from 'vue'

const props = defineProps({
  app: { type: Object, required: true },
  entry: { type: Object, required: true },
  view: { type: [Object, Function], required: true },
  identity: { type: Object, default: null }
})
const emit = defineEmits(['failure'])
const controller = new AbortController()
const overlayTarget = shallowRef(null)
const initialized = shallowRef(false)
const context = Object.freeze({
  get identity() { return props.identity },
  get overlayTarget() { return overlayTarget.value },
  signal: controller.signal,
  homeHref: '/',
  href(view = '') {
    if (!Object.hasOwn(props.entry.views, view)) {
      throw new Error('Unknown application page')
    }
    return view ? props.app.basePath + '/' + view : props.app.basePath
  }
})

onMounted(async () => {
  try {
    await props.entry.initialize?.(context)
    if (!controller.signal.aborted) initialized.value = true
  } catch {
    if (!controller.signal.aborted) emit('failure')
  }
})
onBeforeUnmount(() => controller.abort())
onErrorCaptured(() => {
  controller.abort()
  emit('failure')
  return false
})
</script>

<template>
  <section class="app-scope" :data-galaxia-app="app.id" :data-app-theme="app.themeId">
    <component
      :is="entry.layout"
      v-if="initialized"
      :app="app"
      :context="context"
    >
      <component :is="view" :app="app" :context="context" />
    </component>
    <p v-else role="status">Preparando aplicación…</p>
    <div ref="overlayTarget" data-app-overlays></div>
  </section>
</template>

<style scoped>
.app-scope {
  position: relative;
  min-height: 100dvh;
  isolation: isolate;
}
</style>
