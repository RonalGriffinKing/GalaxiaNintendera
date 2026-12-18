import { h } from 'vue'

const AppsUnavailable = {
  inheritAttrs: false,
  render: () => h('main', { style: { padding: '2rem' } }, [
    h('h1', 'Galaxia Apps'),
    h('p', { role: 'status' }, 'No pudimos cargar Galaxia Apps.'),
    h('a', { href: '/' }, 'Volver a Galaxia Nintendera')
  ])
}

export function createAppsRoute(loadOutlet = () => import('./AppOutlet.vue')) {
  return {
    path: '/apps/:appId?/:appPath(.*)*',
    name: 'galaxia-app',
    sensitive: true,
    component: async () => {
      try {
        return await loadOutlet()
      } catch {
        return AppsUnavailable
      }
    },
    props: route => ({
      appId: route.params.appId || '',
      appPath: Array.isArray(route.params.appPath) ? route.params.appPath.join('/') : (route.params.appPath || '')
    })
  }
}

export const appsRoute = createAppsRoute()
