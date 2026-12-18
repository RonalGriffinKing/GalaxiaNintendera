import { readAvailability, resolveAccess } from './availability.js'

export const adminPreviewEnabled = import.meta.env.PROD && import.meta.env.VITE_GALAXIA_APPS_ADMIN_PREVIEW === 'true'

export const adminPreviewConfig = Object.freeze({
  contractVersion: 1,
  apps: Object.freeze({
    'petit-galaxy': Object.freeze({ state: 'enabled', audience: 'admin', visible: false, revision: 1 })
  })
})

export function getAdminPreviewLink(runtime, identity) {
  if (!runtime?.adminPreview) return null
  const manifest = runtime.registry.get('petit-galaxy')
  const config = readAvailability(runtime.registry, runtime.config.value).apps.get(manifest?.id)
  if (config?.audience !== 'admin' || resolveAccess(manifest, config, identity, runtime.core) !== 'ready') return null
  return { name: config.name, icon: config.icon, basePath: manifest.basePath }
}
