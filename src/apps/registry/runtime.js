import { shallowRef } from 'vue'
import { petitGalaxy } from '../petit-galaxy/manifest.js'
import { observeFirebaseAppIdentity } from './firebaseIdentity.js'
import { createAppRegistry } from './registry.js'
import { adminPreviewConfig, adminPreviewEnabled } from './adminPreview.js'

export { appRuntimeKey } from './runtimeKey.js'

function localConfig() {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname)) return null
  try {
    return JSON.parse(import.meta.env.VITE_GALAXIA_APPS_LOCAL_CONFIG ?? 'null')
  } catch {
    return null
  }
}

export const appRuntime = Object.freeze({
  registry: createAppRegistry([petitGalaxy]),
  config: shallowRef(adminPreviewEnabled ? adminPreviewConfig : localConfig()),
  adminPreview: adminPreviewEnabled,
  core: Object.freeze({ identity: 1 }),
  observeIdentity: observeFirebaseAppIdentity
})
