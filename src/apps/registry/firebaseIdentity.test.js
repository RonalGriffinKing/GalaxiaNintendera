import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  token: vi.fn(),
  profile: vi.fn(),
  stopAuth: vi.fn(),
  stopProfile: vi.fn()
}))
vi.mock('@/firebase', () => ({ auth: {}, db: {} }))
vi.mock('firebase/auth', () => ({ getIdTokenResult: mocks.token, onIdTokenChanged: mocks.auth }))
vi.mock('firebase/firestore', () => ({
  doc: (_, collection, uid) => collection + '/' + uid,
  onSnapshot: mocks.profile
}))

import { observeFirebaseAppIdentity } from './firebaseIdentity.js'

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.mockReturnValue(mocks.stopAuth)
  mocks.profile.mockReturnValue(mocks.stopProfile)
  mocks.token.mockResolvedValue({ claims: { galaxiaAppsBeta: ['petit-galaxy', 1] } })
})

const snapshot = (data, { fromCache = false, hasPendingWrites = false } = {}) => ({
  exists: () => Boolean(data),
  data: () => data,
  metadata: { fromCache, hasPendingWrites }
})

it('solo proyecta el rol y datos de identidad de un perfil confirmado por servidor', async () => {
  const publish = vi.fn()
  const stop = observeFirebaseAppIdentity(publish)
  const authChanged = mocks.auth.mock.calls[0][1]
  authChanged({ uid: 'actor', displayName: 'Actor' })
  const [,options,profileChanged] = mocks.profile.mock.calls[0]
  expect(options).toEqual({ includeMetadataChanges: true })
  profileChanged(snapshot({ role: 'admin' }, { fromCache: true }))
  await Promise.resolve()
  expect(publish).toHaveBeenLastCalledWith({ status: 'unavailable' })
  profileChanged(snapshot({ role: 'admin', name: 'Galaxia', email: 'private@example.test' }))
  expect(publish).toHaveBeenLastCalledWith({
    status: 'signed-in', uid: 'actor', displayName: 'Galaxia', permissions: ['apps:admin'],
    isBlocked: false, betaApps: ['petit-galaxy']
  })
  profileChanged(snapshot({ role: 'admin', name: 'Galaxia', isBlocked: true }))
  expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ isBlocked: true }))
  stop()
  expect(mocks.stopProfile).toHaveBeenCalledOnce()
  expect(mocks.stopAuth).toHaveBeenCalledOnce()
})

it('descarta permisos tardíos tras cerrar la sesión', async () => {
  let complete
  mocks.token.mockReturnValue(new Promise(resolve => { complete = resolve }))
  const publish = vi.fn()
  const stop = observeFirebaseAppIdentity(publish)
  const authChanged = mocks.auth.mock.calls[0][1]
  authChanged({ uid: 'actor' })
  const profileChanged = mocks.profile.mock.calls[0][2]
  profileChanged(snapshot({ role: 'admin' }))
  authChanged(null)
  complete({ claims: { galaxiaAppsBeta: [] } })
  await Promise.resolve()
  expect(publish).toHaveBeenLastCalledWith({ status: 'anonymous' })
  expect(mocks.stopProfile).toHaveBeenCalledOnce()
  stop()
})

it('cierra con credenciales sin verificar y en caso de error de perfil', async () => {
  const publish = vi.fn()
  const stop = observeFirebaseAppIdentity(publish)
  mocks.auth.mock.calls[0][1]({ uid: 'actor' })
  const [, ,profileChanged,profileError] = mocks.profile.mock.calls[0]
  profileChanged(snapshot({ role: 'admin' }, { hasPendingWrites: true }))
  await Promise.resolve()
  expect(publish).toHaveBeenLastCalledWith({ status: 'unavailable' })
  profileError(Error('profile unavailable'))
  expect(publish).toHaveBeenLastCalledWith({ status: 'unavailable' })
  stop()
})
