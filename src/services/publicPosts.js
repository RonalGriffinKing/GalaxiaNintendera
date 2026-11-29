import { collection, limit, orderBy, query, where } from 'firebase/firestore'

export const publicPostConstraints = (now = Date.now()) => [
  where('status', '==', 'approved'),
  where('visibility', '==', 'public'),
  where('releaseAt', '<=', now)
]

export const publicPostsQuery = (db, { now = Date.now(), maxResults = 100, sort = 'desc', slug } = {}) => {
  const constraints = publicPostConstraints(now)
  if (slug) constraints.push(where('slug', '==', slug))
  constraints.push(orderBy('releaseAt', sort), limit(maxResults))
  return query(collection(db, 'posts'), ...constraints)
}
