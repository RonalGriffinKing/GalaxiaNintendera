import { afterEach, expect, it, vi } from 'vitest'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createAppRegistry } from '../registry/registry.js'
import { enabled, fixtureManifest } from '../registry/fixtures/registryFixture.js'
import { selectPortal } from './selection.js'
import { journey, returnToGalaxia, travel } from './journey.js'

const load = vi.fn()
const first = fixtureManifest('first', load)
const second = fixtureManifest('second', load)
const runtime = { registry: createAppRegistry([first, second]), core: { identity: 1 } }
const config = {
  contractVersion: 1, featuredAppId: 'first',
  apps: { first: enabled({ visible: true }), second: enabled({ visible: true }) },
  presentation: { portal: true, navigation: 'portal', motion: true }
}

afterEach(() => {
  journey.value?.cancel()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('projects only an available, public featured module and never loads it', () => {
  expect(selectPortal(runtime, config)).toMatchObject({ id:'first', basePath:'/apps/first', navigation:'portal', motion:true })
  expect(selectPortal(runtime, { ...config, featuredAppId:'second' })?.id).toBe('second')
  expect(selectPortal(runtime, { ...config, featuredAppId:'gone' })).toBeNull()
  expect(selectPortal(runtime, { ...config, presentation:{ ...config.presentation, portal:false } })).toBeNull()
  expect(selectPortal(runtime, { ...config, presentation:{ ...config.presentation, script:'bad' } })).toBeNull()
  expect(load).not.toHaveBeenCalled()
})

it.each([
  { state:'disabled' }, { state:'retired' }, { state:'maintenance' },
  { audience:'beta' }, { audience:'admin' }, { visible:false }, { startsAt:200 }, { endsAt:100 }
])('restores legacy navigation when the configured app fails the gate: %j', patch => {
  expect(selectPortal(runtime, { ...config, apps:{ ...config.apps, first:{ ...config.apps.first, ...patch } } }, 100)).toBeNull()
})

async function travelFixture(reduced = false) {
  const component = { render() { return null } }
  const router = createRouter({ history: createMemoryHistory(), routes: ['/', '/apps/first', '/noticias'].map(path => ({ path, component })) })
  await router.push('/')
  const listeners = new Map()
  const focus = vi.fn()
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: reduced }),
    addEventListener: (key, handler) => listeners.set(key, handler),
    removeEventListener: (key, handler) => { if (listeners.get(key) === handler) listeners.delete(key) }
  })
  vi.stubGlobal('document', { querySelector: () => ({ focus, matches: () => true }) })
  return { router, listeners, focus }
}

it('skips the orbital effect under reduced motion and focuses the successful destination', async () => {
  const { router, listeners, focus } = await travelFixture(true)
  expect(await travel(router, '/apps/first', { motion:true })).toBe(true)
  expect(router.currentRoute.value.path).toBe('/apps/first')
  expect(journey.value).toBeNull()
  expect(listeners.size).toBe(0)
  expect(focus).toHaveBeenCalledOnce()
  await returnToGalaxia(router)
})

it('cleans the animation on duplicate intent, competing navigation and return', async () => {
  vi.useFakeTimers()
  const { router, listeners } = await travelFixture()
  const firstTrip = travel(router, '/apps/first', { motion:true })
  expect(journey.value.direction).toBe('outbound')
  await travel(router, '/noticias', { motion:true })
  await vi.advanceTimersByTimeAsync(1080)
  expect(await firstTrip).toBe(true)
  expect(router.currentRoute.value.path).toBe('/apps/first')
  const returnTrip = returnToGalaxia(router)
  expect(journey.value.direction).toBe('return')
  await router.push('/noticias')
  await returnTrip
  expect(journey.value).toBeNull()
  expect(listeners.size).toBe(0)
})
