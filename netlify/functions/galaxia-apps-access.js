import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const respond = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
  body: JSON.stringify(body)
})

export function createAppsAccessHandler({ verify, readProfile }) {
  return async event => {
    if (event.httpMethod !== 'GET') return respond(405, { error: 'method-not-allowed' })
    const token = (event.headers?.authorization || event.headers?.Authorization || '').match(/^Bearer (\S+)$/)?.[1]
    if (!token || token.length > 8192) return respond(401, { error: 'authentication-required' })
    let account
    try {
      account = await verify(token)
    } catch {
      return respond(401, { error: 'invalid-token' })
    }
    if (!account?.uid || account.email_verified !== true) return respond(403, { error: 'forbidden' })

    try {
      const profile = await readProfile(account.uid)
      if (profile?.role !== 'admin' || (profile.isBlocked !== undefined && profile.isBlocked !== false)) {
        return respond(403, { error: 'forbidden' })
      }
      return respond(200, { allowed: true })
    } catch {
      return respond(503, { error: 'app-access-unavailable' })
    }
  }
}

function adminApp() {
  const name = 'galaxia-apps-access'
  const existing = getApps().find(app => app.name === name)
  if (existing) return existing
  const serviceAccount = process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT
  return initializeApp({
    projectId: process.env.FIREBASE_PROJECT_ID,
    credential: serviceAccount ? cert(JSON.parse(serviceAccount)) : applicationDefault()
  }, name)
}

export const handler = createAppsAccessHandler({
  verify: token => getAuth(adminApp()).verifyIdToken(token, true),
  readProfile: async uid => (await getFirestore(adminApp()).collection('users').doc(uid).get()).data()
})
