import { listPublicApps, readAvailability } from '../registry/availability.js'

export function selectPortal(runtime, config, now = Date.now()) {
  const availability = readAvailability(runtime.registry, config)
  if (!availability.presentation.portal) return null
  const app = listPublicApps(runtime.registry, availability, runtime.core, now)
    .find(item => item.id === availability.featuredAppId)
  return app ? { ...app, ...availability.presentation } : null
}
