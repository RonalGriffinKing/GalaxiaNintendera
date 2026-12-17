// Firestore rejects public queries whose release cutoff is ahead of request.time.
export function createPublicPostClock({ fetchImpl = globalThis.fetch, monotonic = () => performance.now(), localNow = () => Date.now() } = {}) {
  let serverTime, observedAt
  return {
    now() { return serverTime === undefined ? localNow() - 60000 : serverTime + Math.max(0, monotonic() - observedAt) },
    async sync() {
      try {
        const response = await fetchImpl('/', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(3000) })
        const value = Date.parse(response.headers.get('date'))
        if (!response.ok || !Number.isFinite(value)) return false
        serverTime = value - 1000 // HTTP dates have second precision; retain a safety margin.
        observedAt = monotonic()
        return true
      } catch { return false }
    }
  }
}
const clock = createPublicPostClock()
export const publicPostNow = () => clock.now()
export const syncPublicPostClock = () => clock.sync()
