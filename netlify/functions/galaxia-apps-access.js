import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { initializeFirestore } from 'firebase-admin/firestore'

const respond = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
  body: JSON.stringify(body)
})

const invalidSession = new Set(['auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired', 'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found'])

function logFailure(stage, error) {
  const code = error?.code
  console.warn('galaxia-apps-access', {
    stage,
    code: typeof code === 'number' || (typeof code === 'string' && /^[a-z0-9/_-]{1,60}$/i.test(code)) ? code : 'unspecified'
  })
}

export function createAppsAccessHandler({ verify, readProfile, onFailure = () => {} }) {
  return async event => {
    if (event.httpMethod !== 'GET') return respond(405, { error: 'method-not-allowed' })
    const token = (event.headers?.authorization || event.headers?.Authorization || '').match(/^Bearer (\S+)$/)?.[1]
    if (!token || token.length > 8192) return respond(401, { error: 'authentication-required' })
    let account
    try {
      account = await verify(token)
    } catch (error) {
      if (invalidSession.has(error?.code)) {
        return respond(401, { error: error.code === 'auth/id-token-expired' ? 'session-expired' : 'invalid-token' })
      }
      onFailure('verify-token', error)
      return respond(503, { error: 'app-access-unavailable' })
    }
    if (!account?.uid || account.email_verified !== true) return respond(403, { error: 'forbidden' })

    try {
      const profile = await readProfile(account.uid)
      if (profile?.role !== 'admin' || (profile.isBlocked !== undefined && profile.isBlocked !== false)) {
        return respond(403, { error: 'forbidden' })
      }
      return respond(200, { allowed: true })
    } catch (error) {
      onFailure('read-profile', error)
      return respond(503, { error: 'app-access-unavailable' })
    }
  }
}

function adminApp() {
  const name = 'galaxia-apps-access'
  const existing = getApps().find(app => app.name === name)
  if (existing) return existing
  const serviceAccount = process.env.GALAXIA_APPS_FIREBASE_ADMIN_SERVICE_ACCOUNT || process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT
  return initializeApp({
    projectId: process.env.FIREBASE_PROJECT_ID,
    credential: serviceAccount ? cert(JSON.parse(serviceAccount)) : applicationDefault()
  }, name)
}

export const handler = createAppsAccessHandler({
  verify: token => getAuth(adminApp()).verifyIdToken(token, true),
  readProfile: async uid => (await initializeFirestore(adminApp(), { preferRest: true }).collection('users').doc(uid).get()).data(),
  onFailure: logFailure
})
