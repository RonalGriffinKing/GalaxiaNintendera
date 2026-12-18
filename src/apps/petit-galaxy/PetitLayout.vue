<script setup>
import { provide, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { returnToGalaxia } from '@/apps/portal/journey'
import orbitalMark from './design/brand/p-orbital.png'
import PetitIcon from './design/PetitIcon.vue'
import './design/tokens.css'
import { petitThemeKey } from './design/theme.js'

const props = defineProps({ app: { type: Object, required: true }, context: { type: Object, required: true } })
const router = useRouter()
const theme = ref(props.app.appearance ?? 'default')
provide(petitThemeKey, theme)
watch(() => props.app.appearance, value => { theme.value = value })
const development = import.meta.env.DEV
const navigation = [
  { title: 'Inicio', route: 'inicio', icon: 'home' },
  { title: 'Wiki', route: 'wiki', icon: 'book' },
  { title: 'Mi diario', route: 'diario', icon: 'diary' },
  { title: 'Social', route: 'social', icon: 'social' },
  { title: 'Perfil', route: 'perfil', icon: 'profile' }
]
</script>
<template>
  <div class="petit-layout" :data-petit-theme="theme">
    <a class="petit-skip petit-action" href="#petit-content">Saltar al contenido</a>
    <aside class="petit-rail">
      <RouterLink :to="context.href()" class="petit-brand">
        <img :src="orbitalMark" width="44" height="44" alt="">
        <span>{{ app.name }}</span>
      </RouterLink>
      <nav class="petit-navigation" aria-label="Navegación Petit Galaxy">
        <RouterLink v-for="item in navigation" :key="item.route" :to="context.href(item.route)">
          <PetitIcon :name="item.icon" :size="24"/><span>{{ item.title }}</span>
        </RouterLink>
      </nav>
      <div class="petit-secondary">
        <RouterLink v-if="development || app.adminPreview" :to="context.href('galeria')"><PetitIcon name="star"/> Galería de diseño</RouterLink>
        <RouterLink :to="context.href('ajustes')"><PetitIcon name="settings"/> Ajustes</RouterLink>
      </div>
      <a :href="context.homeHref" class="petit-return" @click.exact.prevent="returnToGalaxia(router)">
        <PetitIcon name="portal"/><span>Volver a Galaxia</span>
      </a>
    </aside>
    <main id="petit-content" class="petit-content" tabindex="-1">
      <slot />
    </main>
  </div>
</template>
<style scoped>
.petit-layout { display:grid; grid-template-columns: minmax(11.25rem, 13rem) minmax(0, 1fr); min-height:100dvh; }
.petit-rail { position:sticky; top:0; align-self:start; height:100dvh; display:flex; flex-direction:column; gap:1.15rem; padding:1.45rem .85rem 1.1rem; border-inline-end:1px solid var(--petit-border); background:var(--petit-paper); }
.petit-brand { display:flex; align-items:center; gap:.6rem; padding:.25rem; text-decoration:none; color:var(--petit-cacao); font:900 1.23rem/1.1 var(--petit-heading-font); }
.petit-brand img { flex:none; object-fit:contain; } .petit-navigation,.petit-secondary { display:grid; gap:.28rem; }
.petit-navigation a,.petit-secondary a,.petit-return { display:flex; gap:.65rem; align-items:center; min-height:44px; padding:.35rem .7rem; border-radius:var(--petit-button-radius); text-decoration:none; font-weight:800; color:var(--petit-cacao); }
.petit-navigation a:hover,.petit-secondary a:hover,.petit-return:hover { background:var(--petit-sand); }
.petit-navigation .router-link-exact-active,.petit-secondary .router-link-exact-active { background:var(--petit-selection); box-shadow:inset 0 0 0 1px var(--petit-selected-border); }
.petit-secondary { margin-top:auto; }
.petit-return { border:1px solid var(--petit-border); }
.petit-content { width:100%; min-width:0; max-width:76rem; margin-inline:auto; padding:clamp(.95rem, 2.4vw, 2.15rem); }
.petit-skip { position:fixed; z-index:12; left:.75rem; top:.75rem; transform:translateY(-200%); }
.petit-skip:focus { transform:none; }
@media (max-width:767px) {
  .petit-layout { display:block; }
  .petit-rail { height:auto; z-index:var(--petit-navigation-layer); min-height:56px; padding:max(.35rem, env(safe-area-inset-top)) 1rem .35rem; border-inline-end:0; border-block-end:1px solid var(--petit-border); display:flex; flex-direction:row; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.25rem; }
  .petit-brand img { width:38px; height:38px; }
  .petit-brand { min-width:0; overflow-wrap:anywhere; font-size:clamp(.95rem, 4vw, 1.2rem); }
  .petit-secondary { display:none; }
  .petit-return { min-width:0; max-width:100%; overflow-wrap:anywhere; font-size:.8rem; gap:.28rem; padding-inline:.4rem; }
  .petit-return svg { width:20px; }
  .petit-content { overflow-wrap:anywhere; padding:.75rem .85rem calc(86px + env(safe-area-inset-bottom)); }
  .petit-navigation { position:fixed; inset:auto 0 0; display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:.2rem; padding:.3rem min(.42rem, 3vw) max(.33rem, env(safe-area-inset-bottom)); box-shadow:var(--petit-dock-shadow); border-block-start:1px solid var(--petit-border); background:var(--petit-paper); z-index:var(--petit-navigation-layer); overflow:visible; }
  .petit-navigation a { padding:.28rem .12rem; display:grid; place-items:center; align-content:center; gap:.08rem; font-size:.69rem; text-align:center; min-width:0; overflow-wrap:normal; min-height:52px; }
}
</style>
