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
  const verify = vi.fn().mockRejectedValueOnce(Object.assign(Error('revoked'), { code: 'auth/id-token-revoked' })).mockResolvedValueOnce({ uid: 'actor', email_verified: false })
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

it('renews an expired session once and repeats the server check', async () => {
  const request = vi.mocked(backendRequest)
  request.mockClear()
  request.mockRejectedValueOnce(Error('session-expired')).mockResolvedValueOnce({ allowed: true })
  const signal = new AbortController().signal
  await expect(verifyAdminPreview(signal)).resolves.toBe(true)
  expect(request).toHaveBeenNthCalledWith(1, 'galaxia-apps-access', { authenticated: true, signal })
  expect(request).toHaveBeenNthCalledWith(2, 'galaxia-apps-access', { authenticated: true, signal, forceRefresh: true })
})

it('does not retry or accept a role denial', async () => {
  const request = vi.mocked(backendRequest)
  request.mockClear()
  request.mockRejectedValueOnce(Error('forbidden'))
  await expect(verifyAdminPreview(new AbortController().signal)).rejects.toThrow('forbidden')
  expect(request).toHaveBeenCalledOnce()
})

it('distinguishes an expired session from failures in Firebase', async () => {
  const onFailure = vi.fn()
  const readProfile = vi.fn()
  const verify = vi.fn()
    .mockRejectedValueOnce(Object.assign(Error('expired'), { code: 'auth/id-token-expired' }))
    .mockRejectedValueOnce(Object.assign(Error('unavailable'), { code: 'auth/internal-error' }))
  const handler = createAppsAccessHandler({ verify, readProfile, onFailure })
  expect(JSON.parse((await handler(request)).body).error).toBe('session-expired')
  expect((await handler(request)).statusCode).toBe(503)
  expect(onFailure).toHaveBeenCalledExactlyOnceWith('verify-token', expect.objectContaining({ code: 'auth/internal-error' }))
  expect(readProfile).not.toHaveBeenCalled()
})
