import { defineAsyncComponent } from 'vue'
export { default as layout } from './PetitLayout.vue'
import PreviewPage from './PreviewPage.vue'
import StatusPage from './StatusPage.vue'

const HomePage = defineAsyncComponent(() => import('./HomePage.vue'))
const SectionPage = defineAsyncComponent(() => import('./SectionPage.vue'))

export const views = Object.freeze({
  '': PreviewPage,
  estado: StatusPage,
  inicio: HomePage,
  wiki: SectionPage,
  diario: SectionPage,
  social: SectionPage,
  perfil: SectionPage,
  ajustes: SectionPage,
  colecciones: SectionPage,
  vecinos: SectionPage,
  calendario: SectionPage,
  codigos: SectionPage,
  logros: SectionPage,
  ...((import.meta.env.DEV || import.meta.env.VITE_GALAXIA_APPS_ADMIN_PREVIEW === 'true') ? { galeria: defineAsyncComponent(() => import('./DesignGallery.vue')) } : {})
})
