import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const respond = (statusCode, data) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(data)
})

const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/

export function normalizeShiftPlan(plan) {
  if (!Array.isArray(plan?.contracts) || plan.contracts.length !== 3 ||
      plan.contracts.some(hours => !Number.isFinite(hours) || hours < 0 || hours > 168) ||
      !plan.weeks || Array.isArray(plan.weeks) || typeof plan.weeks !== 'object') return null

  const weeks = {}
  for (const [week, shifts] of Object.entries(plan.weeks)) {
    const monday = new Date(week + 'T12:00:00Z')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || monday.getUTCDay() !== 1 ||
        monday.toISOString().slice(0, 10) !== week || !Array.isArray(shifts) || shifts.length > 200) return null
    const entries = []
    for (const shift of shifts) {
      if (!shift || !Number.isInteger(shift.person) || shift.person < 0 || shift.person > 2 ||
          !/^[1-6]-[01]$/.test(shift.slot) || !clock.test(shift.start) || !clock.test(shift.end)) return null
      const [day, period] = shift.slot.split('-').map(Number)
      const first = period === 0 ? '10:30' : day < 4 ? '16:00' : '15:00'
      const last = period === 1 ? '20:45' : day < 4 ? '14:00' : '15:00'
      if (shift.start < first || shift.end > last || shift.start >= shift.end ||
          entries.some(entry => entry.slot === shift.slot && entry.person === shift.person &&
            entry.start < shift.end && shift.start < entry.end)) return null
      entries.push({ person: shift.person, slot: shift.slot, start: shift.start, end: shift.end })
    }
    weeks[week] = entries
  }
  return { contracts: plan.contracts, weeks, contractsCorrected: true, closingShiftCorrected: true }
}

function adminApp() {
  return getApps().find(app => app.name === 'ruzafa-shifts') || initializeApp({
    projectId: process.env.FIREBASE_PROJECT_ID,
    credential: process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT
      ? cert(JSON.parse(process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT))
      : applicationDefault()
  }, 'ruzafa-shifts')
}

export function createShiftHandler({ verify, firestore }) {
  return async event => {
    if (!['GET', 'PUT'].includes(event.httpMethod)) return respond(405, { error: 'method-not-allowed' })
    if ((event.body || '').length > 500000) return respond(413, { error: 'plan-too-large' })
    const token = (event.headers?.authorization || event.headers?.Authorization || '').match(/^Bearer (\S+)$/)?.[1]
    if (!token) return respond(401, { error: 'authentication-required' })
    let identity
    try { identity = await verify(token) } catch { return respond(401, { error: 'invalid-token' }) }
    if (!identity?.uid) return respond(401, { error: 'invalid-token' })

    try {
      const db = firestore()
      const user = (await db.doc('users/' + identity.uid).get()).data()
      if (user?.role !== 'admin' || user.isBlocked) return respond(403, { error: 'forbidden' })
      const ref = db.doc('ruzafaShiftPlans/russafa')
      if (event.httpMethod === 'GET') {
        return respond(200, (await ref.get()).data() || { revision: 0, plan: null })
      }

      let body
      try { body = JSON.parse(event.body || '') } catch { return respond(400, { error: 'invalid-plan' }) }
      const plan = normalizeShiftPlan(body?.plan)
      if (!plan || !Number.isSafeInteger(body.revision) || body.revision < 0) return respond(400, { error: 'invalid-plan' })
      const revision = await db.runTransaction(async transaction => {
        const previous = (await transaction.get(ref)).data()?.revision || 0
        if (previous !== body.revision) return null
        transaction.set(ref, { revision: previous + 1, plan })
        return previous + 1
      })
      return revision === null ? respond(409, { error: 'plan-changed' }) : respond(200, { revision })
    } catch (error) {
      console.error('Ruzafa shifts request failed', error.code || error.name)
      return respond(503, { error: 'shifts-unavailable' })
    }
  }
}

export const handler = createShiftHandler({
  verify: token => getAuth(adminApp()).verifyIdToken(token, true),
  firestore: () => getFirestore(adminApp())
})
