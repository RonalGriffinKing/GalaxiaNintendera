/** @typedef {'disabled'|'enabled'|'maintenance'|'retired'} AppState */
/** @typedef {'public'|'beta'|'admin'} AppAudience */
/** @typedef {{id:string, name:string, description:string, version:string, basePath:string, icon:string, defaultState:AppState, authentication:'optional'|'required', permissions:readonly string[], capabilities:readonly string[], dependencies:Readonly<Record<string, number>>, themeId:string, contractVersion:number, load:() => Promise<AppEntry>}} AppManifest */
/** @typedef {{layout:import('vue').Component, views:Record<string, import('vue').Component>, initialize?:(context:AppContext) => void | Promise<void>}} AppEntry */
/** @typedef {{identity:Readonly<{uid:string, displayName:string}>|null, signal:AbortSignal, homeHref:string, href:(view?:string) => string}} AppContext */

export const APP_CONTRACT_VERSION = 1
export const APP_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const NAME = /^[a-z][a-z0-9]*(?:[:.-][a-z0-9]+)*$/
export const APP_STATES = Object.freeze(['disabled', 'enabled', 'maintenance', 'retired'])
export const APP_AUDIENCES = Object.freeze(['public', 'beta', 'admin'])

export const isRecord = value => Boolean(value) && Object.getPrototypeOf(value) === Object.prototype
export const isLabel = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= limit

function uniqueNames(values) {
  return Array.isArray(values) && values.every(value => typeof value === 'string' && NAME.test(value))
    && new Set(values).size === values.length
}

/** @returns {Readonly<AppManifest>|null} */
export function validateManifest(input) {
  if (!isRecord(input) || input.contractVersion !== APP_CONTRACT_VERSION) return null
  const { id, name, description, version, basePath, icon, defaultState, authentication, permissions, capabilities, dependencies, themeId, load } = input
  if (typeof id !== 'string' || id.length > 64 || !APP_ID.test(id) || basePath !== '/apps/' + id
    || !isLabel(name, 80) || !isLabel(description, 240) || typeof version !== 'string' || !VERSION.test(version)
    || typeof icon !== 'string' || !APP_ID.test(icon) || typeof themeId !== 'string' || !APP_ID.test(themeId)
    || defaultState !== 'disabled' || !['optional', 'required'].includes(authentication) || typeof load !== 'function'
    || !uniqueNames(permissions) || !uniqueNames(capabilities) || !isRecord(dependencies)
    || !Object.entries(dependencies).every(([key, value]) => APP_ID.test(key) && Number.isSafeInteger(value) && value > 0)) return null

  return Object.freeze({
    id, name: name.trim(), description: description.trim(), version, basePath, icon,
    defaultState, authentication, permissions: Object.freeze([...permissions]), capabilities: Object.freeze([...capabilities]),
    dependencies: Object.freeze({ ...dependencies }), themeId, contractVersion: APP_CONTRACT_VERSION, load
  })
}

const isComponent = value => typeof value === 'function' || (isRecord(value)
  && ['setup', 'render'].some(key => typeof value[key] === 'function'))

/** @returns {AppEntry} */
export function validateEntry(entry) {
  if (!entry || !isComponent(entry.layout) || !isRecord(entry.views) || !Object.hasOwn(entry.views, '')
    || !Object.entries(entry.views).every(([path, view]) => (!path || path.split('/').every(part => APP_ID.test(part))) && isComponent(view))
    || (entry.initialize !== undefined && typeof entry.initialize !== 'function')) {
    throw new Error('Invalid Galaxia Apps entry')
  }
  return entry
}
