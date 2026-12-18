import { readFileSync } from 'node:fs'
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import AppOutlet from './AppOutlet.vue'
import FixtureLayout from './fixtures/FixtureLayout.vue'
import { configFor, enabled, fixtureEntry, fixtureManifest } from './fixtures/registryFixture.js'
import { createAppRegistry } from './registry.js'
import { appsRoute, createAppsRoute } from './route.js'
import { appRuntimeKey } from './runtime.js'

vi.mock('./firebaseIdentity.js', () => ({ observeFirebaseAppIdentity: vi.fn() }))
vi.mock('./AppScope.vue', async importOriginal => ({
  default: asClient((await importOriginal()).default, './AppScope.vue')
}))

const { createRenderer, h, nextTick, shallowRef, ssrContextKey } = Vue

// The Main suite uses Vue's Node transform. Compile its actual templates to mount them in a test renderer.
function asClient(component, path) {
  const { descriptor } = parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
  const id = 'galaxia-apps-spec'
  const bindings = descriptor.scriptSetup ? compileScript(descriptor, { id }).bindings : {}
  const { code, errors } = compileTemplate({
    id, source: descriptor.template.content, compilerOptions: { mode: 'function', bindingMetadata: bindings }
  })
  if (errors.length) throw Error(errors.join('\n'))
  return { ...component, render: new Function('Vue', code)(Vue) }
}

const node = tag => ({ tag, text: '', props: {}, children: [], parent: null })
const remove = child => {
  if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1)
  child.parent = null
}
const renderer = createRenderer({
  createElement: node,
  createText: text => ({ ...node('text'), text }),
  createComment: () => node('comment'),
  insert(child, parent, anchor) {
    remove(child)
    child.parent = parent
    parent.children.splice(anchor ? parent.children.indexOf(anchor) : parent.children.length, 0, child)
  },
  remove,
  setText(target, text) { target.text = text },
  setElementText(target, text) { target.text = text; target.children = [] },
  parentNode: target => target.parent,
  nextSibling: target => target.parent?.children[target.parent.children.indexOf(target) + 1] ?? null,
  patchProp(target, key, _, value) { target.props[key] = value }
})
const nodes = root => [root, ...root.children.flatMap(nodes)]
const clientOutlet = asClient(AppOutlet, './AppOutlet.vue')
const fixtureLayout = asClient(FixtureLayout, './fixtures/FixtureLayout.vue')
const mainRoutes = [
  { path: '/', component: { render: () => h('h1', 'Galaxia Nintendera') } },
  { path: '/noticias', component: { render: () => h('h1', 'Noticias') } }
]

let mounted
afterEach(() => {
  mounted?.unmount()
  mounted = null
  vi.useRealTimers()
})

async function flush() {
  for (let i = 0; i < 6; i++) await nextTick()
}

async function start({ manifests, apps, initial = '/', actor = { status: 'anonymous' }, authorizeAdminPreview, route = { ...appsRoute, component: clientOutlet } }) {
  const config = shallowRef(configFor(apps))
  const stop = vi.fn()
  let report
  const observeIdentity = vi.fn(publish => {
    report = publish
    publish(actor)
    return stop
  })
  const runtime = { registry: createAppRegistry(manifests), config, core: { identity: 1 }, observeIdentity, authorizeAdminPreview }
  const router = createRouter({ routes: [...mainRoutes, route], history: createMemoryHistory() })
  const root = node('root')
  mounted = renderer.createApp({ render: () => h(RouterView) })
  mounted.provide(appRuntimeKey, runtime)
  mounted.provide(ssrContextKey, { modules: new Set() })
  mounted.use(router)
  await router.push(initial)
  await router.isReady()
  mounted.mount(root)
  await flush()

  return {
    router, config, stop, observeIdentity, root,
    report: value => report?.(value),
    async go(path) { await router.push(path); await flush() },
    status: () => nodes(root).find(item => item.props['data-app-status'])?.props['data-app-status'],
    scope: () => nodes(root).find(item => item.props['data-galaxia-app']),
    text: () => nodes(root).map(item => item.text).join(' ')
  }
}

const demoModule = fixtureEntry(fixtureLayout)

it('deja Main y una URL cerrada sin identidad ni import de la app y admite historial', async () => {
  const load = vi.fn(async () => demoModule)
  const host = await start({ manifests: [fixtureManifest('petit-galaxy', load)], apps: {} })
  expect(host.text()).toContain('Galaxia Nintendera')
  await host.go('/noticias')
  await host.go('/apps/petit-galaxy')
  expect(host.status()).toBe('disabled')
  expect(host.observeIdentity).not.toHaveBeenCalled()
  expect(load).not.toHaveBeenCalled()
  await new Promise(resolve => {
    const removeGuard = host.router.afterEach(() => {
      removeGuard()
      resolve()
    })
    host.router.back()
  })
  await flush()
  expect(host.text()).toContain('Noticias')
  await host.go('/apps/no-instalada')
  expect(host.status()).toBe('unknown')
})

it('monta dos apps aisladas, desmonta al desactivar y conserva la otra y Main', async () => {
  const resourceStopped = vi.fn()
  const loadFirst = vi.fn(async () => fixtureEntry(fixtureLayout, {
    initialize: ({ signal }) => signal.addEventListener('abort', resourceStopped, { once: true })
  }))
  const loadSecond = vi.fn(async () => demoModule)
  const first = fixtureManifest('petit-galaxy', loadFirst)
  const second = fixtureManifest('second', loadSecond)
  const host = await start({
    manifests: [first, second], apps: { [first.id]: enabled(), second: enabled() },
    initial: '/apps/petit-galaxy/detalles'
  })
  expect(host.scope().props['data-app-theme']).toBe(first.themeId)
  expect(host.text()).toContain('Ruta interna de prueba')
  expect(nodes(host.root).some(item => item.props.class === 'fixture-layout')).toBe(true)
  expect(loadSecond).not.toHaveBeenCalled()
  host.config.value = configFor({ [first.id]: enabled({ state: 'disabled' }), second: enabled() })
  await flush()
  expect(host.status()).toBe('disabled')
  expect(host.scope()).toBeUndefined()
  expect(resourceStopped).toHaveBeenCalledTimes(1)
  expect(host.stop).toHaveBeenCalledTimes(1)
  await host.go('/apps/second')
  expect(host.scope().props['data-app-theme']).toBe(second.themeId)
  expect(host.text()).toContain('Portada de prueba')
  await host.go('/apps/second/no-existe')
  expect(host.status()).toBe('missing-page')
  await host.go('/')
  expect(host.text()).toContain('Galaxia Nintendera')
  expect(host.scope()).toBeUndefined()
  expect(host.stop).toHaveBeenCalledTimes(2)
})

it('retira una app por manifiesto sin alterar los flags persistidos ni rutas existentes', async () => {
  const load = vi.fn(async () => demoModule)
  const flags = { 'petit-galaxy': enabled(), second: enabled() }
  const host = await start({ manifests: [fixtureManifest('second', load)], apps: flags, initial: '/apps/petit-galaxy' })
  expect(host.status()).toBe('unknown')
  expect(host.config.value.apps).toEqual(flags)
  expect(load).not.toHaveBeenCalled()
  await host.go('/apps/second/detalles')
  expect(host.text()).toContain('Ruta interna de prueba')
  expect(nodes(host.root).some(item => item.props.class === 'fixture-layout')).toBe(true)
  await host.go('/noticias')
  expect(host.text()).toContain('Noticias')
})

it('ignora una carga tardía si se revoca el acceso antes de que termine', async () => {
  let complete
  const pending = new Promise(resolve => { complete = resolve })
  const initialize = vi.fn()
  const app = fixtureManifest('second', () => pending)
  const host = await start({ manifests: [app], apps: { second: enabled() }, initial: app.basePath })
  expect(host.status()).toBe('loading')
  host.config.value = null
  await flush()
  complete({ ...demoModule, initialize })
  await flush()
  expect(host.scope()).toBeUndefined()
  expect(host.status()).toBe('disabled')
  expect(initialize).not.toHaveBeenCalled()
})

it('abre con rol confirmado, bloquea sin rol y vuelve a cerrar si falla el servicio', async () => {
  const load = vi.fn(async () => demoModule)
  const app = fixtureManifest('second', load)
  const host = await start({
    manifests: [app], apps: { second: enabled({ audience: 'admin' }) }, initial: app.basePath
  })
  expect(host.status()).toBe('unauthorized')
  expect(load).not.toHaveBeenCalled()
  host.report({ status: 'signed-in', uid: 'actor', displayName: 'Demo', permissions: ['apps:admin'], betaApps: [] })
  await flush()
  expect(host.scope()).toBeDefined()
  host.report({ status: 'unavailable' })
  await flush()
  expect(host.status()).toBe('unavailable')
  expect(host.scope()).toBeUndefined()
})

it('comprueba ventanas de activación en una sesión ya abierta', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(1000)
  const load = vi.fn(async () => demoModule)
  const app = fixtureManifest('second', load)
  const host = await start({ manifests: [app], apps: { second: enabled({ startsAt: 1100, endsAt: 1200 }) }, initial: app.basePath })
  expect(host.status()).toBe('disabled')
  await vi.advanceTimersByTimeAsync(100)
  await flush()
  expect(host.scope()).toBeDefined()
  await vi.advanceTimersByTimeAsync(100)
  await flush()
  expect(host.status()).toBe('disabled')
  expect(host.stop).toHaveBeenCalledTimes(1)
})

it.each([
  async () => { throw Error('chunk unavailable') },
  async () => ({ ...demoModule, initialize: () => { throw Error('init failed') } }),
  async () => ({ ...demoModule, layout: { render() { throw Error('render failed') } } })
])('contiene errores de una app y permite volver a Main', async load => {
  const app = fixtureManifest('second', load)
  const host = await start({ manifests: [app], apps: { second: enabled() }, initial: app.basePath })
  expect(host.status()).toBe('failed')
  expect(host.text()).toContain('Reintentar')
  await host.go('/')
  expect(host.text()).toContain('Galaxia Nintendera')
})

it('retira una app en ejecución sin reconstrucción y permite recuperar la revisión anterior', async () => {
  const cleaned = vi.fn()
  const loadFirst = vi.fn(async () => ({
    ...demoModule,
    initialize: ({ signal }) => signal.addEventListener('abort', cleaned, { once: true })
  }))
  const first = fixtureManifest('petit-galaxy', loadFirst)
  const second = fixtureManifest('second', vi.fn(async () => demoModule))
  const previous = configFor({ [first.id]: enabled(), second: enabled() })
  const host = await start({ manifests: [first, second], apps: previous.apps, initial: first.basePath })
  expect(host.scope().props['data-galaxia-app']).toBe(first.id)
  host.config.value = configFor({ ...previous.apps, [first.id]: enabled({ state: 'retired', revision: 2 }) })
  await flush()
  expect(host.status()).toBe('unknown')
  expect(cleaned).toHaveBeenCalledOnce()
  expect(host.stop).toHaveBeenCalledOnce()
  await host.go('/apps/second')
  expect(host.scope().props['data-galaxia-app']).toBe(second.id)
  await host.go(first.basePath)
  expect(host.status()).toBe('unknown')
  expect(loadFirst).toHaveBeenCalledOnce()
  host.config.value = previous
  await flush()
  expect(host.scope().props['data-galaxia-app']).toBe(first.id)
})

it('mantiene un enlace a Main si falla el propio chunk del outlet', async () => {
  const route = createAppsRoute(async () => { throw Error('outlet unavailable') })
  const host = await start({ manifests: [], apps: {}, route, initial: '/apps/petit-galaxy' })
  expect(host.text()).toContain('No pudimos cargar Galaxia Apps.')
  expect(nodes(host.root).find(item => item.tag === 'a')?.props.href).toBe('/')
  await host.go('/noticias')
  expect(host.text()).toContain('Noticias')
})

it('waits for server authorization before importing an admin preview, even if the client says admin', async () => {
  const authorizeAdminPreview = vi.fn().mockResolvedValue(false)
  const load = vi.fn(async () => demoModule)
  const host = await start({
    manifests: [fixtureManifest('petit-galaxy', load)],
    apps: { 'petit-galaxy': enabled({ audience: 'admin' }) },
    initial: '/apps/petit-galaxy', authorizeAdminPreview,
    actor: { status: 'signed-in', uid: 'actor', permissions: ['apps:admin'] }
  })
  expect(authorizeAdminPreview).toHaveBeenCalledOnce()
  expect(host.status()).toBe('unauthorized')
  expect(load).not.toHaveBeenCalled()
})

it('mounts the preview after a successful server authorization and unmounts on logout', async () => {
  const authorizeAdminPreview = vi.fn().mockResolvedValue(true)
  const load = vi.fn(async () => demoModule)
  const host = await start({
    manifests: [fixtureManifest('petit-galaxy', load)],
    apps: { 'petit-galaxy': enabled({ audience: 'admin' }) },
    initial: '/apps/petit-galaxy', authorizeAdminPreview,
    actor: { status: 'signed-in', uid: 'actor', permissions: ['apps:admin'] }
  })
  expect(load).toHaveBeenCalledOnce()
  expect(host.scope()).toBeTruthy()
  host.report({ status: 'anonymous' })
  await flush()
  expect(host.status()).toBe('unauthorized')
  expect(host.scope()).toBeUndefined()
})
