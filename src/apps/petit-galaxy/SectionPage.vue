<script setup>
import * as examples from './demo.js'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PetitIcon from './design/PetitIcon.vue'
import PlayerCard from './design/PlayerCard.vue'
import AchievementGallery from './design/AchievementGallery.vue'
import { usePetitCollection } from './catalog/progress.js'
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
const { marks, error, canSave } = usePetitCollection(() => props.context.identity)
const collection = computed(() => Object.entries(marks.value))
const obtainedCount = computed(() => collection.value.filter(([, mark]) => mark?.obtained).length)
const creatureDonationCount = computed(() => collection.value.filter(([id, mark]) => id.startsWith('petit-db/criaturas/') && mark?.donated).length)
const favoriteCount = computed(() => collection.value.filter(([, mark]) => mark?.favorite).length)
</script>
<template>
  <section class="petit-placeholder">
    <header><h1 class="petit-h1" data-journey-focus tabindex="-1">{{ section[0] }}</h1></header>
    <template v-if="key === 'perfil'">
      <section class="petit-card profile-collection">
        <h2 class="petit-h2">Colección de {{ context.identity?.displayName || 'Petit Galaxy' }}</h2>
        <dl v-if="canSave">
          <div><dt>Obtenidos</dt><dd class="petit-number">{{ obtainedCount }}</dd></div>
          <div><dt>Criaturas donadas</dt><dd class="petit-number">{{ creatureDonationCount }}</dd></div>
          <div><dt>Favoritos</dt><dd class="petit-number">{{ favoriteCount }}</dd></div>
        </dl>
        <p v-if="error" class="petit-alert" role="alert">{{ error }}</p>
        <p v-else class="petit-muted">{{ canSave ? 'Guardado para tu cuenta en este navegador.' : 'Inicia sesión en Galaxia para guardar tu progreso.' }}</p>
        <RouterLink class="petit-action" :to="context.href('colecciones')">Ver mi colección</RouterLink>
      </section>
      <template v-if="demo">
        <p class="petit-chip">Tarjeta de demostración</p>
        <PlayerCard :player="demo.demoPlayer" show-uid/>
      </template>
    </template>
    <template v-else-if="key === 'logros' && demo">
      <p class="petit-chip">Logros de demostración</p>
      <AchievementGallery :items="demo.demoAwards"/>
    </template>
    <template v-else-if="key === 'diario'">
      <div class="petit-card diary-intro">
        <span class="diary-icon"><PetitIcon name="diary" :size="30"/></span>
        <div>
          <h2 class="petit-h2">Cuaderno de aventuras</h2>
          <p>Las anotaciones personales aún están en preparación. Mientras tanto, puedes consultar el calendario o explorar la enciclopedia.</p>
        </div>
      </div>
      <section v-if="demo" class="petit-card diary-tasks" aria-labelledby="diary-example">
        <div class="diary-heading">
          <h2 id="diary-example" class="petit-h2">Lista de hoy</h2>
          <span class="petit-chip">Ejemplo</span>
        </div>
        <ul>
          <li v-for="task in demo.demoTasks" :key="task.title">
            <strong>{{ task.title }}</strong>
            <span class="diary-task-state" :class="{ 'diary-task-done': task.done }">{{ task.done ? 'Hecho' : 'Pendiente' }}</span>
          </li>
        </ul>
      </section>
      <div class="diary-links">
        <RouterLink class="petit-action" :to="context.href('calendario')"><PetitIcon name="calendar" :size="22"/> Ver calendario</RouterLink>
        <RouterLink class="petit-action" :to="context.href('wiki')"><PetitIcon name="book" :size="22"/> Abrir enciclopedia</RouterLink>
      </div>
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
.diary-intro { display: flex; align-items: start; gap: .85rem; background: var(--petit-wash-sage); }
.diary-icon { flex: none; display: grid; place-items: center; width: 48px; height: 48px; border-radius: 16px; background: var(--petit-paper); }
.diary-intro p { margin: .4rem 0 0; }
.diary-heading, .diary-tasks li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.diary-tasks ul { margin: .6rem 0 0; padding: 0; list-style: none; }
.diary-tasks li { min-height: 44px; padding: .45rem 0; border-top: 1px solid var(--petit-border); }
.diary-task-state { font-size: .82rem; padding: .16rem .55rem; background: var(--petit-sand); border-radius: 999px; }
.diary-task-done { background: var(--petit-wash-sage); }
.diary-links { display: flex; flex-wrap: wrap; gap: .5rem; }
.profile-collection dl { display: flex; flex-wrap: wrap; gap: .6rem 1.4rem; margin-block: .65rem; }
.profile-collection dd { margin: 0; font-size: 1.45rem; }
</style>
