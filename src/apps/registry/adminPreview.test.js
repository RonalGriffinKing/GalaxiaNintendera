import { expect, it, vi } from 'vitest'
import { createAppsAccessHandler } from '../../../netlify/functions/galaxia-apps-access.js'
import { adminPreviewConfig, verifyAdminPreview } from './adminPreview.js'
import { listPublicApps, readAvailability, resolveAccess } from './availability.js'
import { createAppRegistry } from './registry.js'
import { petitGalaxy } from '../petit-galaxy/manifest.js'
import { backendRequest } from '@/services/backendClient.js'

vi.mock('@/services/backendClient.js', () => ({ backendRequest: vi.fn() }))

const request = { httpMethod: 'GET', headers: { authorization: 'Bearer test-token' } }

it('keeps the production preview out of public navigation and blocks anonymous and ordinary accounts', () => {
  const registry = createAppRegistry([petitGalaxy])
  const config = readAvailability(registry, adminPreviewConfig)
  const core = { identity: 1 }
  const access = account => resolveAccess(petitGalaxy, config.apps.get(petitGalaxy.id), account, core)
  expect(listPublicApps(registry, config, core)).toEqual([])
  expect(config.presentation.portal).toBe(false)
  expect(access({ status: 'anonymous' })).toBe('unauthorized')
  expect(access({ status: 'signed-in', permissions: [] })).toBe('unauthorized')
  expect(access({ status: 'signed-in', permissions: ['apps:admin'], isBlocked: true })).toBe('unauthorized')
  expect(access({ status: 'signed-in', permissions: ['apps:admin'], isBlocked: false })).toBe('ready')
})

it.each([
  [undefined, 403],
  [{ role: 'user' }, 403],
  [{ role: 'publisher' }, 403],
  [{ role: 'admin', isBlocked: true }, 403],
  [{ role: 'admin', isBlocked: 'false' }, 403],
  [{ role: 'admin', isBlocked: false }, 200],
  [{ role: 'admin' }, 200]
])('applies the existing authorized role on the server: %j', async (profile, status) => {
  const verify = vi.fn(async () => ({ uid: 'actor', email_verified: true }))
  const readProfile = vi.fn(async () => profile)
  const response = await createAppsAccessHandler({ verify, readProfile })(request)
  expect(verify).toHaveBeenCalledWith('test-token')
  expect(readProfile).toHaveBeenCalledWith('actor')
  expect(response.statusCode).toBe(status)
  expect(response.headers['Cache-Control']).toBe('private, no-store')
})

it('rejects missing and revoked credentials and unverified email before reading a role', async () => {
  const readProfile = vi.fn()
  const verify = vi.fn().mockRejectedValueOnce(Error('revoked')).mockResolvedValueOnce({ uid: 'actor', email_verified: false })
  const handler = createAppsAccessHandler({ verify, readProfile })
  expect((await handler({ httpMethod: 'POST' })).statusCode).toBe(405)
  expect((await handler({ httpMethod: 'GET' })).statusCode).toBe(401)
  expect((await handler(request)).statusCode).toBe(401)
  expect((await handler(request)).statusCode).toBe(403)
  expect(readProfile).not.toHaveBeenCalled()
})

it('fails closed if the profile lookup or response fails', async () => {
  const handler = createAppsAccessHandler({
    verify: async () => ({ uid: 'actor', email_verified: true }),
    readProfile: async () => { throw Error('unavailable') }
  })
  expect((await handler(request)).statusCode).toBe(503)
  const signal = new AbortController().signal
  vi.mocked(backendRequest).mockResolvedValueOnce({ allowed: 'true' }).mockResolvedValueOnce({ allowed: true })
  expect(await verifyAdminPreview(signal)).toBe(false)
  expect(await verifyAdminPreview(signal)).toBe(true)
  expect(backendRequest).toHaveBeenCalledWith('galaxia-apps-access', { authenticated: true, signal })
})
