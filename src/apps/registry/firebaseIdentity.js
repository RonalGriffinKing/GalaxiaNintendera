import { getIdTokenResult, onIdTokenChanged } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db } from '@/firebase'

export function observeFirebaseAppIdentity(publish) {
  let generation = 0
  let stopProfile
  const unavailable = () => publish({ status: 'unavailable' })

  const stopAuth = onIdTokenChanged(auth, user => {
    const current = ++generation
    stopProfile?.()
    stopProfile = undefined
    if (!user) {
      publish({ status: 'anonymous' })
      return
    }

    publish({ status: 'pending' })
    let token
    let profile
    let profileVerified = false
    const emit = () => {
      if (current !== generation || !token || !profileVerified) return
      publish({
        status: 'signed-in',
        uid: user.uid,
        displayName: typeof profile.name === 'string' ? profile.name : (user.displayName || ''),
        isBlocked: profile.isBlocked === true,
        permissions: profile.role === 'admin' ? ['apps:admin'] : [],
        betaApps: Array.isArray(token.claims.galaxiaAppsBeta)
          ? token.claims.galaxiaAppsBeta.filter(id => typeof id === 'string') : []
      })
    }

    getIdTokenResult(user).then(result => {
      token = result
      emit()
    }, () => { if (current === generation) unavailable() })

    stopProfile = onSnapshot(doc(db, 'users', user.uid), { includeMetadataChanges: true }, snapshot => {
      if (current !== generation) return
      profileVerified = !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites && snapshot.exists()
      if (!profileVerified) {
        unavailable()
        return
      }
      profile = snapshot.data()
      emit()
    }, () => {
      if (current !== generation) return
      profileVerified = false
      unavailable()
    })
  }, () => {
    generation++
    stopProfile?.()
    unavailable()
  })

  return () => {
    generation++
    stopProfile?.()
    stopAuth()
  }
}
