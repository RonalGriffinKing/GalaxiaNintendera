<script setup>
import { computed, inject, shallowRef, watch } from 'vue'
import { isWithinWindow, readAvailability, resolveAccess } from './availability.js'
import { validateEntry } from './contract.js'
import { appRuntime, appRuntimeKey } from './runtime.js'
import AppScope from './AppScope.vue'

const props = defineProps({
  appId: { type: String, default: '' },
  appPath: { type: String, default: '' }
})

const runtime = inject(appRuntimeKey, appRuntime)
const manifest = computed(() => runtime.registry.get(props.appId))
const availability = computed(() => readAvailability(runtime.registry, runtime.config.value))
const config = computed(() => availability.value.apps.get(props.appId))
const now = shallowRef(Date.now())
const identity = shallowRef({ status: 'pending' })
const entry = shallowRef(null)
const failed = shallowRef(false)
const previewError = shallowRef('')
const retry = shallowRef(0)

watch(config, (value, _, onCleanup) => {
  let timer
  function updateTime() {
    now.value = Date.now()
    const next = [value?.startsAt, value?.endsAt].find(time => time > now.value)
    if (next !== undefined) timer = setTimeout(updateTime, Math.min(next - now.value, 2_147_483_647))
  }
  updateTime()
  onCleanup(() => clearTimeout(timer))
}, { immediate: true })

const needsIdentity = computed(() => config.value?.state === 'enabled' && isWithinWindow(config.value, now.value)
  && manifest.value && Object.entries(manifest.value.dependencies).every(([key, version]) => runtime.core[key] === version))

watch(needsIdentity, (observe, _, onCleanup) => {
  identity.value = { status: 'pending' }
  if (!observe) return
  let active = true
  const setIdentity = value => { if (active) identity.value = value }
  let timeout = setTimeout(() => setIdentity({ status: 'unavailable' }), 8000)
  let stop

  onCleanup(() => {
    active = false
    clearTimeout(timeout)
    stop?.()
  })

  try {
    stop = runtime.observeIdentity(value => {
      clearTimeout(timeout)
      if (value.status === 'pending') timeout = setTimeout(() => setIdentity({ status: 'unavailable' }), 8000)
      setIdentity(value)
    })
  } catch {
    clearTimeout(timeout)
    setIdentity({ status: 'unavailable' })
  }
}, { immediate: true })

const access = computed(() => resolveAccess(manifest.value, config.value, identity.value, runtime.core, now.value))
const userIdentity = computed(() => identity.value.status === 'signed-in'
  ? Object.freeze({ uid: identity.value.uid, displayName: identity.value.displayName }) : null)
const userId = computed(() => userIdentity.value?.uid)

watch([manifest, access, userId, retry], async ([installed, status], _, onCleanup) => {
  entry.value = null
  failed.value = false
  previewError.value = ''
  if (status !== 'ready') return
  let active = true
  const controller = new AbortController()
  onCleanup(() => { active = false; controller.abort() })
  if (runtime.authorizeAdminPreview && config.value?.audience === 'admin') {
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      const allowed = await runtime.authorizeAdminPreview(controller.signal)
      if (!active) return
      if (!allowed) { previewError.value = 'unauthorized'; return }
    } catch (error) {
      if (active) previewError.value = error?.message === 'forbidden' ? 'unauthorized' : 'unavailable'
      return
    } finally {
      clearTimeout(timeout)
    }
  }
  try {
    const loaded = validateEntry(await installed.load())
    if (active) entry.value = loaded
  } catch {
    if (active) failed.value = true
  }
}, { immediate: true })

const view = computed(() => {
  const views = entry.value?.views
  return views && Object.hasOwn(views, props.appPath) ? views[props.appPath] : null
})

const statuses = {
  unknown: 'No encontramos esta aplicación.',
  disabled: 'Esta aplicación no está disponible.',
  maintenance: 'La aplicación está en mantenimiento.',
  unauthorized: 'Tu sesión no tiene acceso a esta aplicación.',
  checking: 'Comprobando el acceso…',
  unavailable: 'No pudimos comprobar la disponibilidad de la aplicación.',
  loading: 'Cargando aplicación…',
  'missing-page': 'No encontramos esta página de la aplicación.',
  failed: 'No pudimos abrir la aplicación.'
}

const status = computed(() => {
  if (access.value !== 'ready') return access.value
  if (previewError.value) return previewError.value
  if (failed.value) return 'failed'
  if (!entry.value) return 'loading'
  return view.value ? 'ready' : 'missing-page'
})

const metadata = computed(() => Object.freeze({
  id: manifest.value?.id,
  name: config.value?.name,
  icon: config.value?.icon,
  version: manifest.value?.version,
  themeId: manifest.value?.themeId,
  appearance: config.value?.theme ?? 'default',
  adminPreview: Boolean(runtime.authorizeAdminPreview && config.value?.audience === 'admin' && status.value === 'ready'),
  basePath: manifest.value?.basePath
}))
</script>

<template>
  <div class="apps-route">
    <AppScope
      v-if="status === 'ready'"
      :key="metadata.id"
      :entry="entry"
      :view="view"
      :app="metadata"
      :identity="userIdentity"
      @failure="failed = true"
    />
    <main v-else class="apps-status" :data-app-status="status">
      <h1>Galaxia Apps</h1>
      <p role="status">{{ statuses[status] }}</p>
      <button v-if="status === 'failed' || previewError === 'unavailable'" type="button" @click="retry++">Reintentar</button>
      <RouterLink v-if="status === 'unauthorized' && identity.status === 'anonymous'" :to="{ path: '/login', query: { redirect: metadata.basePath } }">Iniciar sesión</RouterLink>
      <RouterLink to="/">Volver a Galaxia Nintendera</RouterLink>
    </main>
  </div>
</template>

<style scoped>
.apps-status {
  min-height: 100dvh;
  display: grid;
  place-content: center;
  justify-items: start;
  gap: 1rem;
  padding: 2rem;
  color: #ece9fa;
}
.apps-status a {
  text-decoration: underline;
}
</style>
