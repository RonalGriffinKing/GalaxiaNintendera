import { expect, it } from 'vitest'
import { adminPreviewConfig, getAdminPreviewLink } from './adminPreview.js'
import { listPublicApps, readAvailability, resolveAccess } from './availability.js'
import { createAppRegistry } from './registry.js'
import { petitGalaxy } from '../petit-galaxy/manifest.js'

it('keeps the production preview out of public navigation and blocks anonymous and ordinary accounts', () => {
  const registry = createAppRegistry([petitGalaxy])
  const config = readAvailability(registry, adminPreviewConfig)
  const runtime = { registry, config: { value: adminPreviewConfig }, core: { identity: 1 }, adminPreview: true }
  const admin = { status: 'signed-in', permissions: ['apps:admin'], isBlocked: false }
  expect(getAdminPreviewLink(runtime, admin)?.basePath).toBe('/apps/petit-galaxy')
  expect(getAdminPreviewLink({ ...runtime, adminPreview: false }, admin)).toBeNull()
  expect(getAdminPreviewLink({ ...runtime, config: { value: null } }, admin)).toBeNull()
  for (const identity of [{ status: 'pending' }, { status: 'anonymous' }, { status: 'unavailable' },
    { status: 'signed-in', permissions: [] }, { ...admin, isBlocked: true }]) {
    expect(getAdminPreviewLink(runtime, identity)).toBeNull()
  }
  const core = { identity: 1 }
  const access = account => resolveAccess(petitGalaxy, config.apps.get(petitGalaxy.id), account, core)
  expect(listPublicApps(registry, config, core)).toEqual([])
  expect(config.presentation.portal).toBe(false)
  expect(access({ status: 'anonymous' })).toBe('unauthorized')
  expect(access({ status: 'signed-in', permissions: [] })).toBe('unauthorized')
  expect(access({ status: 'signed-in', permissions: ['apps:admin'], isBlocked: true })).toBe('unauthorized')
  expect(access({ status: 'signed-in', permissions: ['apps:admin'], isBlocked: false })).toBe('ready')
})
