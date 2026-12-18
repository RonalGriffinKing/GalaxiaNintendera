import { backendRequest } from '@/services/backendClient.js'

export const adminPreviewConfig = Object.freeze({
  contractVersion: 1,
  apps: Object.freeze({
    'petit-galaxy': Object.freeze({ state: 'enabled', audience: 'admin', visible: false, revision: 1 })
  })
})

export async function verifyAdminPreview(signal) {
  const request = options => backendRequest('galaxia-apps-access', { authenticated: true, signal, ...options })
  try {
    return (await request()).allowed === true
  } catch (error) {
    if (signal?.aborted || !['session-expired', 'invalid-token'].includes(error?.message)) throw error
    return (await request({ forceRefresh: true })).allowed === true
  }
}
