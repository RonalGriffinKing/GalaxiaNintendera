<script setup>
import { computed, inject, shallowRef, watch } from 'vue'
import { isWithinWindow, readAvailability, resolveAccess } from './availability.js'
import { validateEntry } from './contract.js'
import { appRuntime, appRuntimeKey } from './runtime.js'
import AppScope from './AppScope.vue'
import { portalIcons } from '../portal/portalIcons.js'

const props = defineProps({
  appId: { type: String, default: '' },
  appPath: { type: String, default: '' }
})

const runtime = inject(appRuntimeKey, appRuntime)
const isPetit = computed(() => props.appId === 'petit-galaxy')
const manifest = computed(() => runtime.registry.get(props.appId))
const availability = computed(() => readAvailability(runtime.registry, runtime.config.value))
const config = computed(() => availability.value.apps.get(props.appId))
const now = shallowRef(Date.now())
const identity = shallowRef({ status: 'pending' })
const entry = shallowRef(null)
const failed = shallowRef(false)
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

watch([needsIdentity, retry], ([observe], _, onCleanup) => {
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
  if (status !== 'ready') return
  let active = true
  onCleanup(() => { active = false })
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
  adminPreview: Boolean(runtime.adminPreview && config.value?.audience === 'admin' && status.value === 'ready'),
  basePath: manifest.value?.basePath
}))
</script>

<template>
  <div class="apps-route" :data-petit-route="isPetit ? '' : undefined">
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
      <div class="apps-status-content">
        <img v-if="isPetit" :src="portalIcons['petit-planet']" width="72" height="72" alt="">
        <h1>{{ isPetit ? 'Petit Galaxy' : 'Galaxia Apps' }}</h1>
        <p role="status">{{ statuses[status] }}</p>
        <progress v-if="isPetit && (status === 'checking' || status === 'loading')" aria-label="Cargando Petit Galaxy"></progress>
        <div class="apps-status-actions">
          <button v-if="status === 'failed' || (isPetit && status === 'unavailable')" type="button" @click="retry++">Reintentar</button>
          <RouterLink v-if="status === 'unauthorized' && identity.status === 'anonymous'" :to="{ path: '/login', query: { redirect: metadata.basePath } }">Iniciar sesión</RouterLink>
          <RouterLink to="/">Volver a Galaxia Nintendera</RouterLink>
        </div>
      </div>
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
.apps-status-content { display: grid; justify-items: start; gap: .85rem; }
.apps-status-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .65rem; }
.apps-status a { text-decoration: underline; }
[data-petit-route] .apps-status {
  background: #faf7ed;
  color: #514638;
  grid-template-columns: minmax(0, 27rem);
  justify-items: stretch;
  padding: clamp(1rem, 5vw, 2rem);
}
[data-petit-route] .apps-status-content {
  width: 100%;
  padding: clamp(1.25rem, 6vw, 2rem);
  border: 1px solid #dcd3bf;
  border-radius: 26px;
  background: #fffcf5;
  box-shadow: 0 12px 30px #51463812;
}
[data-petit-route] .apps-status h1 { margin: 0; font: 800 2rem/1.1 system-ui, sans-serif; }
[data-petit-route] .apps-status p { margin: 0; }
[data-petit-route] .apps-status progress { width: 100%; height: .6rem; accent-color: #57754a; }
[data-petit-route] .apps-status-actions > * {
  display: inline-flex; align-items: center; min-height: 44px; padding: .45rem .8rem;
  border: 1px solid #a7987e; border-radius: 14px; color: inherit; background: #f0ead8;
  text-decoration: none; font-weight: 700;
}
</style>
