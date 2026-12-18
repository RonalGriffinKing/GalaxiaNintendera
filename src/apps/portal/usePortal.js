import { inject, onMounted, onScopeDispose, shallowRef, watch } from 'vue'
import { appRuntimeKey } from '../registry/runtimeKey.js'

export function usePortal() {
  const injected = inject(appRuntimeKey, null)
  const featured = shallowRef(null)
  let active = true
  let stop

  onMounted(async () => {
    try {
      const runtime = injected ?? (import.meta.env.DEV ? (await import('../registry/runtime.js')).appRuntime : null)
      if (!active || !runtime) return
      const { selectPortal } = await import('./selection.js')
      if (!active) return
      stop = watch(runtime.config, (config, _, onCleanup) => {
        let timer
        function refresh() {
          const now = Date.now()
          featured.value = selectPortal(runtime, config, now)
          const item = config?.apps?.[config.featuredAppId]
          const next = [item?.startsAt, item?.endsAt].find(time => Number.isSafeInteger(time) && time > now)
          if (next !== undefined) timer = setTimeout(refresh, Math.min(next - now, 2_147_483_647))
        }
        refresh()
        onCleanup(() => clearTimeout(timer))
      }, { immediate: true })
    } catch {
      featured.value = null
    }
  })

  onScopeDispose(() => { active = false; stop?.() })
  return featured
}
