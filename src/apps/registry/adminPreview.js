import { backendRequest } from '@/services/backendClient.js'

export const adminPreviewConfig = Object.freeze({
  contractVersion: 1,
  apps: Object.freeze({
    'petit-galaxy': Object.freeze({ state: 'enabled', audience: 'admin', visible: false, revision: 1 })
  })
})

export async function verifyAdminPreview(signal) {
  const response = await backendRequest('galaxia-apps-access', { authenticated: true, signal })
  return response.allowed === true
}
