/** @type {import('../registry/contract.js').AppManifest} */
export const petitGalaxy = {
  id: 'petit-galaxy',
  name: 'Petit Galaxy',
  description: 'Identidad visual y demostración de Petit Galaxy.',
  version: '0.2.0',
  basePath: '/apps/petit-galaxy',
  icon: 'petit-planet',
  defaultState: 'disabled',
  authentication: 'optional',
  permissions: [],
  capabilities: [],
  dependencies: { identity: 1 },
  themeId: 'petit-galaxy',
  contractVersion: 1,
  load: () => import('./entry.js')
}
