<script setup>
import { communityPath, resolveCommunityRoute } from '@/services/communityRoutes'
import { computed, defineAsyncComponent, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '@/firebase'
import DirectChatBubble from '@/components/widgets/chat/DirectChatBubble.vue'
import GalaxiaHub from '@/components/shared/GalaxiaHub.vue'
import PublicNavbar from '@/components/nav/PublicNavbar.vue'
import SiteFooter from '@/components/sitePages/SiteFooter.vue'
import MobileNavigationHint from '@/components/shared/MobileNavigationHint.vue'
import { defaultLogoUrl } from '@/constants/assets'
import { publicChromeLoading, publicNavigationOverlayOpen, publicReadingControlsHidden, publicReadingHeaderHidden } from '@/composables/usePublicChromeLoading'

import { adminPreviewEnabled, getAdminPreviewLink } from '@/apps/registry/adminPreview.js'
import { usePortal } from '@/apps/portal/usePortal'
import { journey, travel } from '@/apps/portal/journey'

const GalaxiaPortal = defineAsyncComponent(() => import('@/apps/portal/GalaxiaPortal.vue'))
const OFFICIAL_COMMUNITY_ID = 'galaxia-oficial'
const COMMUNITY_FAVORITES_KEY = 'galaxia-community-favorites'

const route = useRoute()
const router = useRouter()
const featuredApp = usePortal()
const previewRuntime = shallowRef(null)
const previewIdentity = shallowRef({ status: 'pending' })
const previewApp = computed(() => getAdminPreviewLink(previewRuntime.value, previewIdentity.value))
const hub = ref(null)
const portalError = ref(false)
const portalNavigation = computed(() => Boolean(featuredApp.value && !isWorkspace.value))
const openHub = () => hub.value?.openHub('communities')
async function openFeatured(app) {
  if (app.id !== featuredApp.value?.id) return
  portalError.value = false
  if (await travel(router, app.basePath, { motion: app.motion }) === false) portalError.value = true
}
const communities = ref([])
const favoriteCommunityIds = ref([])
const isWorkspace = computed(() => Boolean(route.meta.workspace))
const isCreationRoute = computed(() => Boolean(route.query.create || route.query.mode === 'register'))
const showSiteFooter = computed(() => !isWorkspace.value && !route.path.startsWith('/admin') && !route.path.startsWith('/login'))
const showCommunityAccess = computed(() => {
  if (isWorkspace.value || isCreationRoute.value) return false
  if (route.path.startsWith('/admin') || route.path.startsWith('/login')) return false
  return true
})
const layoutStyle = computed(() => ({
  '--public-nav-offset': 'calc(72px + var(--safe-top, 0px))',
  '--public-page-top': 'calc(88px + var(--safe-top, 0px))',
  '--public-page-top-mobile': 'calc(76px + var(--safe-top, 0px))',
  '--public-page-bottom-mobile': 'calc(92px + var(--safe-bottom, 0px))',
  '--public-page-gutter': '18px'
}))

const officialCommunity = computed(() => communities.value.find(community => community.id === OFFICIAL_COMMUNITY_ID || community.isOfficial) || null)
const favoriteCommunities = computed(() => {
  const ids = new Set(favoriteCommunityIds.value)
  return communities.value.filter(community => community.id !== OFFICIAL_COMMUNITY_ID && ids.has(community.id))
})
const suggestedCommunities = computed(() => communities.value
  .filter(community => community.id !== OFFICIAL_COMMUNITY_ID && !favoriteCommunityIds.value.includes(community.id))
)
const activeCommunityId = computed(() => String(resolveCommunityRoute(communities.value,{slug:route.params.slug,id:route.query.id})?.id || OFFICIAL_COMMUNITY_ID))

const loadFavoriteCommunities = () => {
  if (typeof window === 'undefined') return
  try {
    const saved = JSON.parse(localStorage.getItem(COMMUNITY_FAVORITES_KEY) || '[]')
    favoriteCommunityIds.value = Array.isArray(saved)
      ? saved.filter(id => id && id !== OFFICIAL_COMMUNITY_ID).slice(0, 5)
      : []
  } catch (error) {
    favoriteCommunityIds.value = []
  }
}

const saveFavoriteCommunities = () => {
  if (typeof window === 'undefined') return
  localStorage.setItem(COMMUNITY_FAVORITES_KEY, JSON.stringify(favoriteCommunityIds.value.slice(0, 5)))
}

const toggleFavoriteCommunity = (community) => {
  if (!community?.id || community.id === OFFICIAL_COMMUNITY_ID) return
  const current = favoriteCommunityIds.value.filter(id => id !== OFFICIAL_COMMUNITY_ID)

  if (current.includes(community.id)) {
    favoriteCommunityIds.value = current.filter(id => id !== community.id)
  } else if (current.length < 5) {
    favoriteCommunityIds.value = [...current, community.id]
  } else {
    favoriteCommunityIds.value = [...current.slice(1), community.id]
  }

  saveFavoriteCommunities()
}

const loadCommunities = async () => {
  const snap = await getDocs(collection(db, 'communities')).catch(() => ({ docs: [] }))
  const savedCommunities = snap.docs.map(item => ({ id: item.id, membersCount: 0, ...item.data() }))
  const savedOfficial = savedCommunities.find(item => item.id === OFFICIAL_COMMUNITY_ID)
  communities.value = [
    {
      id: undefined,
      name: 'Galaxia Nintendera Oficial',
      iconUrl: defaultLogoUrl,
      isOfficial: true,
      membersCount: 0,
      ...savedOfficial
    },
    ...savedCommunities.filter(item => item.id !== OFFICIAL_COMMUNITY_ID)
  ]
}

const openCommunity = (community) => {
  if (!community?.id) return
  router.push(communityPath(community,communities.value))
}

const openExplore = () => {
  router.push('/comunidades')
}

const ensureOfficialCommunityRoute = () => {
  if (route.path !== '/comunidad' || route.query.id) return
  router.replace({path:communityPath(officialCommunity.value || {id:OFFICIAL_COMMUNITY_ID,name:'Galaxia Nintendera'},communities.value),query:{...route.query,id:undefined}})
}

onMounted(() => {
  loadFavoriteCommunities()
  loadCommunities()
  ensureOfficialCommunityRoute()
})

watch(() => adminPreviewEnabled && !isWorkspace.value && !portalNavigation.value, async (enabled, _, onCleanup) => {
  if (!enabled) return
  let active = true
  let stop
  onCleanup(() => {
    active = false
    stop?.()
    previewRuntime.value = null
    previewIdentity.value = { status: 'pending' }
  })
  try {
    const { appRuntime } = await import('@/apps/registry/runtime.js')
    if (!active) return
    stop = appRuntime.observeIdentity(identity => {
      if (active) previewIdentity.value = identity
    })
    previewRuntime.value = appRuntime
  } catch {
    if (active) previewRuntime.value = null
  }
}, { immediate: true })
watch(() => [route.path, route.query.id], ensureOfficialCommunityRoute)
</script>

<template>
  <div
    class="public-layout-shell"
    :class="{ 'workspace-layout': isWorkspace, 'reading-controls-hidden': publicReadingHeaderHidden }"
    :style="layoutStyle"
  >
    <PublicNavbar :portal-enabled="portalNavigation" :hub-navigation="portalNavigation && featuredApp?.navigation === 'portal'" :hub-open="hub?.open" @open-hub="openHub" />
    <MobileNavigationHint />
    <router-view v-slot="{ Component, route: viewRoute }">
      <Transition name="page-soft" mode="out-in">
          <component :is="Component" :key="viewRoute.name || viewRoute.path" />
      </Transition>
    </router-view>
    <SiteFooter v-if="showSiteFooter" />
    <div class="public-floating-controls" :class="{ suppressed: publicReadingControlsHidden }" v-show="!publicChromeLoading && !publicNavigationOverlayOpen" :inert="publicChromeLoading || publicNavigationOverlayOpen || publicReadingControlsHidden || undefined"><GalaxiaHub
      ref="hub"
      :hide-orb="portalNavigation"
      :preview-app="previewApp"
      :official-community="officialCommunity"
      :favorite-communities="favoriteCommunities"
      :suggested-communities="suggestedCommunities"
      :all-communities="communities"
      :active-community-id="activeCommunityId"
      :show-community-access="showCommunityAccess"
      @open-community="openCommunity"
      @toggle-favorite="toggleFavoriteCommunity"
      @open-explore="openExplore"
    />
    <GalaxiaPortal v-if="portalNavigation" :app="featuredApp" :busy="Boolean(journey)" @travel="openFeatured" />
    <p v-if="portalError" class="portal-load-error" role="status">No se pudo abrir la aplicación. Inténtalo de nuevo.</p>
    <DirectChatBubble /></div>
  </div>
</template>

<style scoped>
:global(body) {
  --galaxy-dock-bottom: 22px;
  --galaxy-dock-chat-right: 22px;
  --galaxy-dock-community-right: 146px;
  --galaxy-dock-panel-bottom: 88px;
}

:global(body.direct-chat-available) {
  --galaxy-dock-community-right: 146px;
}

:global(.direct-chat-fab) {
  display: none !important;
}

@media (max-width: 859px) {
  :global(body) {
    --galaxy-dock-bottom: calc(94px + var(--safe-bottom, 0px));
    --galaxy-dock-chat-right: max(18px, var(--safe-right, 0px));
    --galaxy-dock-community-right: calc(max(18px, var(--safe-right, 0px)) + 136px);
    --galaxy-dock-panel-bottom: calc(164px + var(--safe-bottom, 0px));
  }

  :global(body.direct-chat-available) {
    --galaxy-dock-community-right: calc(max(18px, var(--safe-right, 0px)) + 136px);
  }
}

@media (max-width: 390px) {
  :global(body) {
    --galaxy-dock-bottom: calc(98px + var(--safe-bottom, 0px));
    --galaxy-dock-chat-right: max(14px, var(--safe-right, 0px));
    --galaxy-dock-community-right: calc(max(14px, var(--safe-right, 0px)) + 124px);
  }
}

.public-layout-shell {
  --public-floating-bottom: calc(34px + env(safe-area-inset-bottom, 0px));
  background: var(--app-bg, #050816);
  min-height: 100vh;
  min-height: 100dvh;
}

.public-layout-shell.workspace-layout {
  background: #f8fafc;
}

.page-soft-enter-active,
.page-soft-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1),
    filter 0.22s ease;
}

.page-soft-enter-from {
  filter: blur(4px);
  opacity: 0;
  transform: translateY(8px);
}

.page-soft-leave-to {
  filter: blur(2px);
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 859px) {
  .public-layout-shell { --public-floating-bottom: calc(84px + env(safe-area-inset-bottom, 0px)); }
}



@media (max-width: 680px) {
  .public-layout-shell {
    --public-nav-offset: calc(64px + var(--safe-top, 0px));
  }
}

@media (prefers-reduced-motion: reduce) {
  .page-soft-enter-active,
  .page-soft-leave-active {
    transition: none;
  }
}
</style>

<style scoped>
.portal-load-error { position: fixed; right: 16px; bottom: calc(var(--public-floating-bottom) + 70px); z-index: 910; background: #281750; color: white; padding: 10px 14px; border-radius: 12px; }
.public-floating-controls { transition: opacity .22s ease, visibility .22s; }
.public-floating-controls.suppressed { opacity: 0; visibility: hidden; pointer-events: none; }
.reading-controls-hidden :deep(.article-section-rail) { top: calc(12px + env(safe-area-inset-top, 0px)); }
@media (prefers-reduced-motion: reduce) { .public-floating-controls { transition: none; } }
</style>
