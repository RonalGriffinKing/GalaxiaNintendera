<script setup>
import { defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import { journey } from '@/apps/portal/journey'
const OrbitJourney = defineAsyncComponent(() => import('@/apps/portal/OrbitJourney.vue'))
import { useRouter } from 'vue-router'
import GalaxyLoader from '@/components/shared/GalaxyLoader.vue'
import { publicRouteLoading } from '@/composables/usePublicChromeLoading'

const router = useRouter()
const isRouteLoading = publicRouteLoading
const ROUTE_LOADER_DELAY_MS = 250
const MIN_LOADER_TIME_MS = 420
let loadingStartedAt = Date.now()
let showTimer = null
let hideTimer = null
let removeBeforeGuard = null
let removeAfterGuard = null
let removeErrorGuard = null

const clearHideTimer = () => {
  if (!hideTimer) return
  clearTimeout(hideTimer)
  hideTimer = null
}

const clearShowTimer = () => {
  if (!showTimer) return
  clearTimeout(showTimer)
  showTimer = null
}

const showLoader = () => {
  clearShowTimer()
  clearHideTimer()
  showTimer = setTimeout(() => {
    loadingStartedAt = Date.now()
    isRouteLoading.value = true
    showTimer = null
  }, ROUTE_LOADER_DELAY_MS)
}

const hideLoader = () => {
  clearShowTimer()
  clearHideTimer()
  if (!isRouteLoading.value) return
  const elapsed = Date.now() - loadingStartedAt
  const wait = Math.max(0, MIN_LOADER_TIME_MS - elapsed)
  hideTimer = setTimeout(() => {
    isRouteLoading.value = false
  }, wait)
}

onMounted(() => {
  removeBeforeGuard = router.beforeEach((to, from) => {
    const isQueryOnlyNavigation = to.path === from.path
    const opensPetit = to.name === 'galaxia-app' && to.params.appId === 'petit-galaxy'
    const canUseFullScreenLoader = !opensPetit && to.fullPath !== from.fullPath && !isQueryOnlyNavigation
    if (canUseFullScreenLoader) showLoader()
    return true
  })

  removeAfterGuard = router.afterEach(() => {
    hideLoader()
  })

  removeErrorGuard = router.onError(() => {
    hideLoader()
  })

  router.isReady().then(() => {
    hideLoader()
  })
})

onUnmounted(() => {
  clearShowTimer()
  clearHideTimer()
  removeBeforeGuard?.()
  removeAfterGuard?.()
  removeErrorGuard?.()
})
</script>

<template>
  <router-view v-slot="{ Component, route }">
    <Transition name="route-page" mode="out-in">
      <component :is="Component" :key="route.matched[0]?.path || route.path" class="route-page-shell" />
    </Transition>
  </router-view>

  <Transition name="global-loader">
    <section v-if="isRouteLoading && !journey" class="global-loader-screen">
      <GalaxyLoader
        quiet
      />
    </section>
  </Transition>
  <OrbitJourney v-if="journey" :direction="journey.direction" />
</template>

<style scoped>
.global-loader-screen {
  inset: 0;
  position: fixed;
  z-index: 9999;
}

.global-loader-screen :deep(.galaxy-loader) {
  border: 0;
  border-radius: 0;
  min-height: 100dvh;
}

.global-loader-enter-active,
.global-loader-leave-active {
  transition:
    opacity 0.58s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.58s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.58s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity, filter, transform;
}

.global-loader-enter-from,
.global-loader-leave-to {
  filter: blur(18px) saturate(1.08);
  opacity: 0;
  transform: scale(1.03);
}

.route-page-shell {
  min-height: 100dvh;
}

.route-page-enter-active {
  transition:
    opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}

.route-page-leave-active {
  transition:
    opacity 0.2s ease,
    filter 0.2s ease,
    transform 0.2s ease;
}

.route-page-enter-from {
  filter: blur(10px);
  opacity: 0;
  transform: translateY(14px);
}

.route-page-leave-to {
  filter: blur(6px);
  opacity: 0;
  transform: translateY(-6px);
}

[data-petit-route].route-page-enter-active,
[data-petit-route].route-page-leave-active {
  transition: none;
}

[data-petit-route].route-page-enter-from,
[data-petit-route].route-page-leave-to {
  opacity: 1;
  filter: none;
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .global-loader-enter-active,
  .global-loader-leave-active,
  .route-page-enter-active,
  .route-page-leave-active {
    transition: opacity 0.01ms linear;
  }

  .global-loader-enter-from,
  .global-loader-leave-to,
  .route-page-enter-from,
  .route-page-leave-to {
    filter: none;
    transform: none;
  }
}
</style>
