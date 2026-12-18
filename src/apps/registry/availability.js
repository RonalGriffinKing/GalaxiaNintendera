import { APP_AUDIENCES, APP_CONTRACT_VERSION, APP_STATES, isLabel, isRecord } from './contract.js'

const DEFAULT_PRESENTATION = Object.freeze({ portal: false, navigation: 'classic', motion: false })
const FALLBACK_ICON = 'galaxia-default'
const CONFIG_FIELDS = new Set(['state', 'audience', 'visible', 'revision', 'startsAt', 'endsAt', 'name', 'icon', 'theme'])
const validTime = value => value === undefined || (Number.isSafeInteger(value) && value >= 0)
const owns = (record, key) => Object.hasOwn(record, key)

export function validateAppConfig(manifest, input) {
  if (!isRecord(input) || !Object.keys(input).every(key => CONFIG_FIELDS.has(key))
    || !APP_STATES.includes(input.state) || !APP_AUDIENCES.includes(input.audience)
    || typeof input.visible !== 'boolean' || !Number.isSafeInteger(input.revision) || input.revision < 1
    || !validTime(input.startsAt) || !validTime(input.endsAt)
    || (input.startsAt !== undefined && input.endsAt !== undefined && input.startsAt >= input.endsAt)
    || (input.theme !== undefined && !['default', 'forest'].includes(input.theme))
    || (input.name !== undefined && !isLabel(input.name, 80))
    || (input.icon !== undefined && input.icon !== manifest.icon && input.icon !== FALLBACK_ICON)) return null
  return {
    ...input,
    name: input.name?.trim() ?? manifest.name,
    icon: input.icon ?? manifest.icon
  }
}

// Only installed IDs and icons are recognized. Corrupt app records close independently.
export function readAvailability(registry, input) {
  const apps = new Map()
  if (!isRecord(input) || input.contractVersion !== APP_CONTRACT_VERSION || !isRecord(input.apps)
    || !Object.keys(input).every(key => ['contractVersion', 'apps', 'featuredAppId', 'presentation'].includes(key))) return { apps, featuredAppId: null, presentation: DEFAULT_PRESENTATION }

  for (const manifest of registry.list) {
    const config = owns(input.apps, manifest.id) ? validateAppConfig(manifest, input.apps[manifest.id]) : null
    if (config) apps.set(manifest.id, config)
  }
  const featuredAppId = apps.has(input.featuredAppId) ? input.featuredAppId : null
  const value = input.presentation
  const valid = isRecord(value) && Object.keys(value).every(key => ['portal', 'navigation', 'motion'].includes(key))
    && typeof value.portal === 'boolean' && typeof value.motion === 'boolean' && ['classic', 'portal'].includes(value.navigation)
  return { apps, featuredAppId, presentation: valid ? { ...value } : DEFAULT_PRESENTATION }
}

export function isWithinWindow(config, now) {
  return now >= (config.startsAt ?? 0) && now < (config.endsAt ?? Infinity)
}

export function resolveAccess(manifest, config, identity, core, now = Date.now()) {
  if (!manifest || config?.state === 'retired') return 'unknown'
  if (!config || !isWithinWindow(config, now) || config.state === 'disabled') return 'disabled'
  if (config.state === 'maintenance') return 'maintenance'
  if (!Object.entries(manifest.dependencies).every(([key, version]) => core[key] === version)) return 'unavailable'
  if (identity.status === 'pending') return 'checking'
  if (identity.status === 'unavailable') return 'unavailable'
  if (identity.status === 'anonymous') {
    return config.audience === 'public' && manifest.authentication === 'optional'
      && manifest.permissions.length === 0 ? 'ready' : 'unauthorized'
  }
  if (identity.status !== 'signed-in' || identity.isBlocked) return 'unauthorized'
  if (config.audience === 'admin' && !identity.permissions.includes('apps:admin')) return 'unauthorized'
  if (config.audience === 'beta' && !identity.betaApps.includes(manifest.id)) return 'unauthorized'
  return manifest.permissions.every(permission => identity.permissions.includes(permission)) ? 'ready' : 'unauthorized'
}

export function listPublicApps(registry, availability, core, now = Date.now()) {
  return registry.list.flatMap(manifest => {
    const config = availability.apps.get(manifest.id)
    if (!config?.visible || config.audience !== 'public'
      || resolveAccess(manifest, config, { status: 'anonymous' }, core, now) !== 'ready') return []
    return [{ id: manifest.id, name: config.name, icon: config.icon, basePath: manifest.basePath }]
  })
}
