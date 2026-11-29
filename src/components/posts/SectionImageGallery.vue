<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { mediaFromUrl } from '@/services/mediaLinks'
import { sectionGalleryItems } from '@/services/sectionGallery'

const props = defineProps({ section: { type: Object, required: true } })
const items = computed(() => sectionGalleryItems(props.section))
const active = ref(0)
watch(() => props.section, () => { active.value = 0 })
watch(() => items.value.length, length => { if (active.value >= length) active.value = 0 })
const selected = computed(() => items.value[Math.min(active.value, items.value.length - 1)])
const media = computed(() => mediaFromUrl(selected.value?.url || ''))
const expanded = ref(false)
const viewer = ref(null)
watch(expanded, async open => {
  await nextTick()
  if (open && viewer.value && !viewer.value.open) viewer.value.showModal()
  else if (!open && viewer.value?.open) viewer.value.close()
})
const closeViewer = () => { expanded.value = false }
const onViewerKeydown = event => {
  if (items.value.length < 2) return
  if (event.key === 'ArrowLeft') previous()
  if (event.key === 'ArrowRight') next()
}
const imageRatio = ref(null)
const mainStyle = computed(() => {
  if (media.value.type !== 'image' || !imageRatio.value) return undefined
  return { aspectRatio: String(imageRatio.value) }
})
watch(() => selected.value?.url, () => { imageRatio.value = null })
const onImageLoad = event => {
  const { naturalWidth, naturalHeight } = event.target
  if (naturalWidth > 0 && naturalHeight > 0) imageRatio.value = naturalWidth / naturalHeight
}
const previous = () => { active.value = (active.value - 1 + items.value.length) % items.value.length }
const next = () => { active.value = (active.value + 1) % items.value.length }
let touchStart = null
const onTouchStart = event => { touchStart = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY } }
const onTouchEnd = event => {
  if (!touchStart || items.value.length < 2) return
  const dx = event.changedTouches[0].clientX - touchStart.x
  const dy = event.changedTouches[0].clientY - touchStart.y
  touchStart = null
  if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.3) return
  if (dx < 0) next()
  else previous()
}
const thumbnail = item => {
  const source = mediaFromUrl(item.url)
  return source.type === 'video' ? '' : source.thumbUrl || source.url
}
</script>

<template>
  <div v-if="selected" class="section-gallery" :class="{ multiple: items.length > 1 }">
    <div class="section-gallery-main" :class="{ 'is-video': media.type !== 'image' }" :style="mainStyle" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
      <img v-if="media.type === 'image'" class="section-gallery-backdrop" :src="media.url" alt="" aria-hidden="true" loading="lazy" />
      <iframe v-if="media.type === 'youtube'" :src="media.embedUrl" :title="section.title || 'Vídeo de la sección'" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
      <video v-else-if="media.type === 'video'" :src="media.url" controls playsinline></video>
      <img v-else :src="media.url" :alt="selected.alt || section.title || 'Imagen de la sección'" loading="lazy" decoding="async" @load="onImageLoad" />
      <button class="section-gallery-expand" type="button" aria-label="Ampliar imagen" title="Ampliar imagen" @click="expanded = true"><span aria-hidden="true">⛶</span></button>
    </div>
    <div v-if="items.length > 1" class="section-gallery-toolbar">
      <span>{{ selected.gameName || 'Imágenes de esta sección' }} <small>{{ active + 1 }} / {{ items.length }}</small></span>
      <div class="section-gallery-controls">
        <button type="button" aria-label="Imagen anterior" @click="previous">‹</button>
        <button type="button" aria-label="Imagen siguiente" @click="next">›</button>
      </div>
    </div>
    <div v-if="items.length > 1" class="section-gallery-rail" aria-label="Imágenes de esta sección" @keydown.left.prevent="previous" @keydown.right.prevent="next">
      <button v-for="(item, index) in items" :key="item.mediaSlotId || item.url" type="button" :class="{ active: active === index }" :aria-label="`Mostrar imagen ${index + 1}${item.gameName ? ` de ${item.gameName}` : ''}`" :aria-pressed="active === index" @click="active = index">
        <img v-if="thumbnail(item)" :src="thumbnail(item)" :alt="item.alt || ''" loading="lazy" />
        <span v-else class="section-gallery-video-thumb">▶ Vídeo</span>
        <span>{{ item.gameName || (index === 0 ? 'Principal' : `Imagen ${index + 1}`) }}</span>
      </button>
    </div>
    <Teleport to="body">
      <dialog ref="viewer" class="section-gallery-viewer" aria-label="Visor de imágenes" @click.self="closeViewer" @cancel.prevent="closeViewer" @keydown="onViewerKeydown">
        <button class="viewer-close" type="button" aria-label="Cerrar imagen ampliada" @click="closeViewer">×</button>
        <button v-if="items.length > 1" class="viewer-nav viewer-previous" type="button" aria-label="Imagen anterior" @click="previous">‹</button>
        <iframe v-if="media.type === 'youtube'" :src="media.embedUrl" :title="section.title || 'Vídeo de la sección'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
        <video v-else-if="media.type === 'video'" :src="media.url" controls autoplay playsinline></video>
        <img v-else :src="media.url" :alt="selected.alt || section.title || 'Imagen de la sección'" />
        <span v-if="items.length > 1" class="viewer-counter">{{ active + 1 }} / {{ items.length }}</span>
        <button v-if="items.length > 1" class="viewer-nav viewer-next" type="button" aria-label="Imagen siguiente" @click="next">›</button>
      </dialog>
    </Teleport>
  </div>
</template>

<style scoped>
.section-gallery{width:100%;min-width:0;margin:10px 0 18px;max-width:100%;display:grid;gap:8px}
.section-gallery-main{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:16/9;max-height:min(78vh,900px);overflow:hidden;border-radius:14px;background:#090d1d;isolation:isolate;transition:aspect-ratio .18s ease}
.section-gallery-main:not(.is-video){height:auto;min-height:180px}
.section-gallery-main.is-video{height:auto;aspect-ratio:16/9}
.section-gallery-main img:not(.section-gallery-backdrop),.section-gallery-main video,.section-gallery-main iframe{position:relative;z-index:1;width:100%;height:100%;display:block;border:0;object-fit:contain}
.section-gallery-main iframe{object-fit:cover}
.section-gallery-main .section-gallery-backdrop{position:absolute;inset:-24px;width:calc(100% + 48px);height:calc(100% + 48px);object-fit:cover;filter:blur(28px) brightness(.42);opacity:.8;z-index:0}
.section-gallery-main>img:not(.section-gallery-backdrop){max-height:min(78vh,900px)}
.section-gallery-expand{position:absolute;z-index:2;right:12px;top:12px;display:grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid #ffffff60;border-radius:12px;background:#080b18b8;color:white;font-size:23px;cursor:zoom-in;backdrop-filter:blur(8px)}
.section-gallery-expand:hover{background:#302154;border-color:#c084fc}.section-gallery-expand:focus-visible{outline:2px solid #c084fc;outline-offset:2px}
.section-gallery-viewer{position:fixed;inset:0;box-sizing:border-box;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:56px 72px;border:0;background:#03050cf5;color:white;overflow:hidden}
.section-gallery-viewer[open]{display:grid;place-items:center}.section-gallery-viewer::backdrop{background:#03050cf2;backdrop-filter:blur(12px)}
.section-gallery-viewer>img,.section-gallery-viewer>video,.section-gallery-viewer>iframe{width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;border:0;display:block}
.section-gallery-viewer>iframe{aspect-ratio:16/9;max-height:calc(100dvh - 112px);align-self:center}
.viewer-close,.viewer-nav{position:absolute;z-index:1;display:grid;place-items:center;padding:0;border:1px solid #ffffff45;border-radius:50%;background:#151a33d9;color:white;cursor:pointer}
.viewer-close{right:20px;top:16px;width:44px;height:44px;font-size:30px;line-height:1}.viewer-nav{top:50%;width:48px;height:48px;font-size:36px;line-height:1;transform:translateY(-50%)}.viewer-previous{left:16px}.viewer-next{right:16px}.viewer-counter{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);padding:7px 12px;border-radius:20px;background:#080b18b8;font-size:13px;font-weight:700}.viewer-close:hover,.viewer-nav:hover{background:#302154;border-color:#c084fc}.viewer-close:focus-visible,.viewer-nav:focus-visible{outline:2px solid #c084fc;outline-offset:3px}
.section-gallery-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:38px;color:inherit;font-size:13px;font-weight:700}
.section-gallery-toolbar>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.section-gallery-toolbar small{margin-left:8px;color:#c0c4d9;font-size:12px;font-weight:600;white-space:nowrap}
.section-gallery-controls{display:flex;flex:none;gap:6px}
.section-gallery-controls button{display:grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid #ffffff38;border-radius:10px;background:#151a33;color:#fff;font-size:26px;line-height:1;cursor:pointer}
.section-gallery-controls button:hover{background:#302154;border-color:#c084fc}
.section-gallery-rail{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:min(100%,580px);min-width:0}
.section-gallery-rail button{position:relative;min-width:0;aspect-ratio:16/9;padding:0;border:2px solid #ffffff38;border-radius:10px;overflow:hidden;background:#0b1025;cursor:pointer;transition:border-color .18s,transform .18s}
.section-gallery-rail button:hover{transform:translateY(-2px);border-color:#c084fc}
.section-gallery-rail button.active{border-color:#c084fc;box-shadow:inset 0 0 0 1px #c084fc}
.section-gallery-rail img{width:100%;height:100%;display:block;object-fit:cover}
.section-gallery-rail .section-gallery-video-thumb{top:0;display:grid;place-items:center;background:#1b2140;color:#fff}
.section-gallery-rail span{position:absolute;left:0;right:0;bottom:0;padding:8px 6px 5px;background:linear-gradient(transparent,#050816e8);color:#fff;font-size:11px;font-weight:700;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.section-gallery-controls button:focus-visible,.section-gallery-rail button:focus-visible{outline:2px solid #c084fc;outline-offset:2px}
@media(max-width:640px){.section-gallery-main{border-radius:10px;max-height:76vh}.section-gallery-main>img:not(.section-gallery-backdrop){max-height:76vh}.section-gallery-main:not(.is-video){min-height:140px}.section-gallery-rail{width:100%;gap:6px}.section-gallery-rail span{padding:12px 4px 3px;font-size:10px}.section-gallery-controls button{width:34px;height:34px}.section-gallery-expand{right:8px;top:8px;width:36px;height:36px}.section-gallery-viewer{padding:64px 12px}.section-gallery-viewer>iframe{max-height:calc(100dvh - 128px)}.viewer-close{right:12px;top:10px;width:40px;height:40px}.viewer-nav{width:40px;height:40px;background:#11172bd9}.viewer-previous{left:8px}.viewer-next{right:8px}}
@media(prefers-reduced-motion:reduce){.section-gallery-rail button{transition:none}}
</style>
