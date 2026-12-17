import { publicPostNow } from '@/services/publicPostClock'
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore'

const publicPostDiagnostic = (data = {}) => {
  const releaseAt = data.releaseAt
  return {
    status: data.status ?? null,
    visibility: data.visibility ?? null,
    releaseAtType: releaseAt?.constructor?.name || typeof releaseAt,
    releaseAtMillis: typeof releaseAt?.toMillis === 'function'
      ? releaseAt.toMillis()
      : (typeof releaseAt === 'number' ? releaseAt : null)
  }
}

export async function getPublicPostsSnapshot(postsQuery, { source, now = publicPostNow() } = {}) {
  const queryInfo = {
    source: source || 'unknown',
    filters: { status: 'approved', visibility: 'public', releaseAtLte: now }
  }

  console.info('[PublicPosts] consulta iniciada', queryInfo)
  try {
    const snapshot = await getDocs(postsQuery)
    console.info('[PublicPosts] consulta completada', {
      ...queryInfo,
      count: snapshot.size,
      empty: snapshot.empty,
      sample: snapshot.docs.slice(0, 5).map(item => ({
        id: item.id,
        ...publicPostDiagnostic(item.data())
      }))
    })
    return snapshot
  } catch (error) {
    console.error('[PublicPosts] consulta fallida', {
      ...queryInfo,
      error: {
        name: error?.name || null,
        code: error?.code || null,
        message: error?.message || String(error)
      }
    })
    throw error
  }
}

export const publicPostConstraints = (now = publicPostNow()) => [
  where('status', '==', 'approved'),
  where('visibility', '==', 'public'),
  where('releaseAt', '<=', now)
]

export const publicPostsQuery = (db, { now = publicPostNow(), maxResults = 100, sort = 'desc', slug } = {}) => {
  const constraints = publicPostConstraints(now)
  if (slug) constraints.push(where('slug', '==', slug))
  constraints.push(orderBy('releaseAt', sort), limit(maxResults))
  return query(collection(db, 'posts'), ...constraints)
}
