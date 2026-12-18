import { defineAsyncComponent } from 'vue'
export { default as layout } from './PetitLayout.vue'
import PreviewPage from './PreviewPage.vue'
import StatusPage from './StatusPage.vue'

const HomePage = defineAsyncComponent(() => import('./HomePage.vue'))
const SectionPage = defineAsyncComponent(() => import('./SectionPage.vue'))
const CatalogPage = defineAsyncComponent(() => import('./CatalogPage.vue'))

export const views = Object.freeze({
  '': PreviewPage,
  estado: StatusPage,
  inicio: HomePage,
  wiki: CatalogPage,
  diario: SectionPage,
  social: SectionPage,
  perfil: SectionPage,
  ajustes: SectionPage,
  colecciones: CatalogPage,
  vecinos: CatalogPage,
  calendario: SectionPage,
  codigos: CatalogPage,
  logros: SectionPage,
  ...((import.meta.env.DEV || import.meta.env.VITE_GALAXIA_APPS_ADMIN_PREVIEW === 'true') ? { galeria: defineAsyncComponent(() => import('./DesignGallery.vue')) } : {})
})
