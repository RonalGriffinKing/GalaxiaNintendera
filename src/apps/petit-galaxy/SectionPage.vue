<script setup>
import * as examples from './demo.js'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PetitIcon from './design/PetitIcon.vue'
import PlayerCard from './design/PlayerCard.vue'
import AchievementGallery from './design/AchievementGallery.vue'
const props = defineProps({ app: Object, context: Object })
const route = useRoute()
const demo = computed(() => import.meta.env.DEV || props.app?.adminPreview ? examples : null)
const sections = {
  wiki: ['Enciclopedia', 'Las fichas aparecerán cuando esté disponible el catálogo.', 'book'],
  diario: ['Mi diario', 'Aquí podrás anotar tareas, hallazgos y metas.', 'diary'],
  social: ['Comunidad', 'La comunidad de Petit Galaxy está en preparación.', 'social'],
  perfil: ['Mi perfil', 'La activación de perfiles aún no está disponible.', 'profile'],
  colecciones: ['Colecciones', 'Aún no hay colecciones disponibles.', 'box'],
  vecinos: ['Vecinos', 'El catálogo de vecinos está en preparación.', 'social'],
  calendario: ['Calendario', 'Aún no hay actividades para este calendario.', 'calendar'],
  codigos: ['Códigos', 'Aún no hay códigos disponibles.', 'gift'],
  logros: ['Logros', 'Los logros de Petit Galaxy todavía no están disponibles.', 'trophy'],
  ajustes: ['Ajustes', 'Las preferencias personales llegarán en una fase posterior.', 'settings']
}
const key = computed(() => [].concat(route.params.appPath).join('/'))
const section = computed(() => sections[key.value] || sections.ajustes)
</script>
<template>
  <section class="petit-placeholder">
    <header><h1 class="petit-h1" data-journey-focus tabindex="-1">{{ section[0] }}</h1></header>
    <template v-if="key === 'perfil' && demo">
      <p class="petit-chip">Tarjeta de demostración</p>
      <PlayerCard :player="demo.demoPlayer" show-uid/>
      <p class="petit-muted">{{ section[1] }}</p>
    </template>
    <template v-else-if="key === 'logros' && demo">
      <p class="petit-chip">Logros de demostración</p>
      <AchievementGallery :items="demo.demoAwards"/>
    </template>
    <div v-else class="petit-card petit-placeholder-empty">
      <PetitIcon :name="section[2]" :size="52"/><p>{{ section[1] }}</p>
      <RouterLink class="petit-action" v-if="key === 'social'" to="/comunidades">Comunidades de Galaxia</RouterLink>
      <RouterLink class="petit-action" v-else :to="context.href('inicio')">Volver a Inicio</RouterLink>
    </div>
  </section>
</template>
<style scoped>
.petit-placeholder { display:grid; gap:1rem; max-width:55rem; }
.petit-placeholder-empty { min-height:240px; display:grid; justify-items:center; align-content:center; text-align:center; }
.petit-placeholder>.petit-chip { justify-self:start; margin:0; }
</style>
