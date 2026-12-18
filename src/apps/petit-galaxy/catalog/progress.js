import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

export function usePetitCollection(identity) {
  const marks = ref({})
  const error = ref('')
  const key = computed(() => identity()?.uid ? `petit-galaxy:collection:v1:${identity().uid}` : '')

  function read() {
    marks.value = {}
    error.value = ''
    if (!key.value) return
    try {
      const saved = JSON.parse(localStorage.getItem(key.value) ?? '{}')
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw Error()
      marks.value = saved
    } catch {
      error.value = 'No se pudo leer tu colección en este navegador.'
    }
  }

  function onStorage(event) {
    if (event.key === key.value || event.key === null) read()
  }

  onMounted(() => {
    read()
    window.addEventListener('storage', onStorage)
  })
  onUnmounted(() => window.removeEventListener('storage', onStorage))
  watch(key, read, { flush: 'sync' })

  function toggle(id, flag) {
    if (!key.value) return
    try {
      const saved = JSON.parse(localStorage.getItem(key.value) ?? '{}')
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw Error()
      const current = saved[id] ?? {}
      const next = { ...current, [flag]: current[flag] !== true }
      if (Object.values(next).some(Boolean)) saved[id] = next
      else delete saved[id]
      localStorage.setItem(key.value, JSON.stringify(saved))
      marks.value = saved
      error.value = ''
    } catch {
      error.value = 'No se pudo guardar el cambio. Tu colección anterior se conserva.'
    }
  }

  return { marks, error, canSave: computed(() => Boolean(key.value)), toggle }
}
