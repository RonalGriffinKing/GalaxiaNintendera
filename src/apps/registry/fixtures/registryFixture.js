import { h } from 'vue'
import { petitGalaxy } from '../../petit-galaxy/manifest.js'

const home = { render: () => h('h1', 'Portada de prueba') }
const detail = { render: () => h('h2', 'Ruta interna de prueba') }

export function fixtureManifest(id, load, properties = {}) {
  return {
    ...petitGalaxy,
    id,
    name: id,
    basePath: '/apps/' + id,
    icon: id,
    themeId: id,
    load,
    ...properties
  }
}

export function fixtureEntry(layout, overrides = {}) {
  return { layout, views: { '': home, detalles: detail }, ...overrides }
}

export function configFor(apps, extra = {}) {
  return { contractVersion: 1, apps, ...extra }
}

export function enabled(overrides = {}) {
  return { state: 'enabled', audience: 'public', visible: false, revision: 1, ...overrides }
}
