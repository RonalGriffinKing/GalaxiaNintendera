import { describe, expect, it, vi } from 'vitest'
import { listPublicApps, readAvailability, resolveAccess } from './availability.js'
import { validateEntry, validateManifest } from './contract.js'
import { createAppRegistry } from './registry.js'
import { petitGalaxy } from '../petit-galaxy/manifest.js'
import { configFor, enabled, fixtureManifest } from './fixtures/registryFixture.js'

const loader = vi.fn()
const first = fixtureManifest('first', loader)
const second = fixtureManifest('second', loader)
const core = { identity: 1 }
const anonymous = { status: 'anonymous' }
const signedIn = { status: 'signed-in', isBlocked: false, permissions: [], betaApps: [] }

describe('registro técnico', () => {
  it('admite dos entradas sin resolver el import y recupera solo ids instalados', () => {
    const registry = createAppRegistry([first, second])
    expect(registry.list.map(app => app.basePath)).toEqual(['/apps/first', '/apps/second'])
    expect(registry.get('first')).toMatchObject(first)
    expect(registry.get('toString')).toBeUndefined()
    expect(loader).not.toHaveBeenCalled()
  })

  it('descarta todas las definiciones que comparten id y ruta y mantiene el resto', () => {
    const registry = createAppRegistry([first, first, first, second])
    expect(registry.issues).toEqual([{ code: 'duplicate-id-and-route', id: 'first' }])
    expect(registry.list).toEqual([expect.objectContaining({ id: 'second' })])
  })

  it.each([
    { contractVersion: 2 },
    { basePath: '/apps/second' },
    { id: 'first/second' },
    { defaultState: 'enabled' },
    { version: 'latest' },
    { load: '/unknown.js' },
    { dependencies: { 'another-app': 'latest' } },
    { permissions: ['apps:admin', 'apps:admin'] }
  ])('aísla un manifiesto inválido: %j', patch => {
    expect(validateManifest({ ...first, ...patch })).toBeNull()
  })

  it('valida la entrada real de Petit Galaxy y las rutas internas', async () => {
    const entry = validateEntry(await petitGalaxy.load())
    expect(Object.keys(entry.views).filter(key => key !== 'galeria')).toEqual(['', 'estado', 'inicio', 'wiki', 'diario', 'social', 'perfil', 'ajustes', 'colecciones', 'vecinos', 'calendario', 'codigos', 'logros'])
    expect(() => validateEntry({ ...entry, views: { ...entry.views, '../admin': entry.views[''] } })).toThrow()
    expect(() => validateEntry({ ...entry, views: {} })).toThrow()
    expect(() => validateEntry({ ...entry, layout: {} })).toThrow()
  })
})

describe('configuración y acceso', () => {
  const registry = createAppRegistry([first, second])

  it('cierra con ausencia, esquema incompatible o configuración de origen desconocido', () => {
    for (const payload of [null, [], { contractVersion: 2, apps: {} }, { ...configFor({ first: enabled() }), url: 'https://example.test' }]) {
      const flags = readAvailability(registry, payload)
      expect(resolveAccess(first, flags.apps.get('first'), anonymous, core)).toBe('disabled')
      expect(listPublicApps(registry, flags, core)).toEqual([])
    }
  })

  it.each([
    { script: 'return true' },
    { url: 'https://example.test' },
    { icon: 'https://example.test' },
    { startsAt: '2026-12-18' },
    { startsAt: 20, endsAt: 10 }
  ])('ignora campos no reconocidos sin cerrar otras apps: %j', patch => {
    const flags = readAvailability(registry, configFor({ first: enabled(patch), second: enabled({ visible: true }) }))
    expect(flags.apps.has('first')).toBe(false)
    expect(listPublicApps(registry, flags, core).map(app => app.id)).toEqual(['second'])
  })

  it('separa navegación, ventana, mantenimiento y disponibilidad', () => {
    const flags = readAvailability(registry, configFor({
      first: enabled({ startsAt: 10, endsAt: 20, name: 'Otro nombre' }),
      second: enabled({ state: 'maintenance', visible: true }),
      unknown: enabled({ visible: true })
    }, { featuredAppId: 'unknown' }))

    expect(resolveAccess(first, flags.apps.get('first'), anonymous, core, 9)).toBe('disabled')
    expect(resolveAccess(first, flags.apps.get('first'), anonymous, core, 10)).toBe('ready')
    expect(resolveAccess(first, flags.apps.get('first'), anonymous, core, 20)).toBe('disabled')
    expect(resolveAccess(second, flags.apps.get('second'), anonymous, core, 15)).toBe('maintenance')
    expect(flags.apps.get('first').name).toBe('Otro nombre')
    expect(listPublicApps(registry, flags, core, 15)).toEqual([])
    expect(flags.featuredAppId).toBeNull()
  })

  it('comprueba sesión, audiencia, permisos y dependencias', () => {
    expect(resolveAccess(first, enabled(), anonymous, core)).toBe('ready')
    expect(resolveAccess({ ...first, authentication: 'required' }, enabled(), anonymous, core)).toBe('unauthorized')
    expect(resolveAccess(first, enabled({ audience: 'beta' }), { ...signedIn, betaApps: ['second'] }, core)).toBe('unauthorized')
    expect(resolveAccess(first, enabled({ audience: 'beta' }), { ...signedIn, betaApps: ['first'] }, core)).toBe('ready')
    expect(resolveAccess(first, enabled({ audience: 'admin' }), signedIn, core)).toBe('unauthorized')
    expect(resolveAccess(first, enabled({ audience: 'admin' }), { ...signedIn, permissions: ['apps:admin'] }, core)).toBe('ready')
    expect(resolveAccess({ ...first, permissions: ['apps:admin'] }, enabled(), signedIn, core)).toBe('unauthorized')
    expect(resolveAccess(first, enabled(), { ...signedIn, isBlocked: true }, core)).toBe('unauthorized')
    expect(resolveAccess(first, enabled(), { status: 'unavailable' }, core)).toBe('unavailable')
    expect(resolveAccess(first, enabled(), signedIn, {})).toBe('unavailable')
  })
})
