import { nextTick, shallowRef } from 'vue'
import { isNavigationFailure } from 'vue-router'

export const journey = shallowRef(null)
let returningWithMotion = false
let traveling = false

export async function travel(router, target, { motion = false, direction = 'outbound' } = {}) {
  if (traveling) return
  const destination = router.resolve(target).fullPath
  if (destination === router.currentRoute.value.fullPath) return
  traveling = true
  const animate = motion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let stop
  let timer
  let abort
  const complete = new Promise(resolve => { abort = resolve })
  const cancel = () => {
    clearTimeout(timer)
    stop?.()
    window.removeEventListener('keydown', onEscape)
    if (journey.value?.cancel === cancel) journey.value = null
    abort()
  }
  const onEscape = event => { if (event.key === 'Escape') cancel() }
  if (animate) {
    journey.value = { direction, cancel }
    timer = setTimeout(cancel, 1080)
    window.addEventListener('keydown', onEscape)
    stop = router.afterEach(to => { if (to.fullPath !== destination) cancel() })
  }
  try {
    const failure = await router.push(target)
    if (isNavigationFailure(failure)) { cancel(); return }
    returningWithMotion = direction === 'outbound' && motion
    if (animate) await complete
    if (router.currentRoute.value.fullPath === destination) {
      await nextTick()
      focusDestination(destination, router)
    }
  } catch {
    cancel()
    return false
  } finally {
    traveling = false
  }
  return true
}

function focusDestination(destination, router, attempts = 30) {
  if (router.currentRoute.value.fullPath !== destination || !attempts) return
  const target = document.querySelector(destination.startsWith('/apps/')
    ? '[data-journey-focus], .apps-status h1' : '.public-nav .public-brand')
  if (target) {
    if (!target.matches('a,button,[tabindex]')) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
    return
  }
  requestAnimationFrame(() => focusDestination(destination, router, attempts - 1))
}

export const returnToGalaxia = router => travel(router, '/', { motion: returningWithMotion, direction: 'return' })
