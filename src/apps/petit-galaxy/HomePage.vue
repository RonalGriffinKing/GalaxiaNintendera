<script setup>
import { computed, ref } from 'vue'
import * as examples from './demo.js'
import PetitDialog from './design/PetitDialog.vue'
import PetitIcon from './design/PetitIcon.vue'
import PetitProgress from './design/PetitProgress.vue'
import PlayerCard from './design/PlayerCard.vue'

const props = defineProps({ app: Object, context: Object })
const demo = computed(() => import.meta.env.DEV || props.app?.adminPreview ? examples : null)
const notices = ref(false)
const visitorName = computed(() => (props.context?.identity?.displayName || demo.value?.demoPlayer.name || '').trim().split(/\s+/)[0])
const completed = computed(() => demo.value?.demoTasks.filter(task => task.done).length ?? 0)
const categories = [
  { title: 'Enciclopedia', to: 'wiki', icon: 'book', tone: 'sky' },
  { title: 'Colecciones', to: 'colecciones', icon: 'box', tone: 'sage' },
  { title: 'Vecinos', to: 'vecinos', icon: 'social', tone: 'rose' },
  { title: 'Calendario', to: 'calendario', icon: 'calendar', tone: 'lilac' },
  { title: 'Códigos', to: 'codigos', icon: 'gift', tone: 'peach' },
  { title: 'Logros', to: 'logros', icon: 'trophy', tone: 'honey' }
]
</script>

<template>
  <div class="petit-home">
    <header class="petit-home-header">
      <div>
        <p v-if="demo" class="petit-home-note"><PetitIcon name="star" :size="15" /> {{ app?.adminPreview ? 'Vista previa · Datos de ejemplo' : 'Demostración local' }}</p>
        <h1 data-journey-focus tabindex="-1" class="petit-h1">{{ visitorName ? 'Hola, ' + visitorName : 'Mi aventura' }}</h1>
      </div>
      <div class="petit-home-tools">
        <button class="petit-action petit-action--circle" type="button" aria-label="Notificaciones de Petit Galaxy" @click="notices = true">
          <PetitIcon name="bell" :size="22" />
        </button>
        <RouterLink class="petit-action petit-action--circle" :to="context.href('perfil')" aria-label="Mi perfil">
          <PetitIcon name="profile" :size="22" />
        </RouterLink>
      </div>
    </header>

    <div class="petit-home-grid">
      <section class="petit-home-planet" aria-label="Mi planeta">
        <PlayerCard v-if="demo" :player="demo.demoPlayer" compact />
        <div v-else class="petit-card">
          <h2 class="petit-h2">Mi planeta</h2>
          <p class="petit-muted">Aún no tienes un planeta vinculado.</p>
        </div>
      </section>

      <section class="petit-card petit-home-journal" aria-labelledby="petit-journal-title">
        <div class="petit-panel-heading">
          <h2 id="petit-journal-title" class="petit-h2">Diario y objetivos</h2>
          <RouterLink :to="context.href('diario')" aria-label="Abrir mi diario" class="petit-link-icon"><PetitIcon name="arrow" :size="22" /></RouterLink>
        </div>
        <template v-if="demo">
          <p class="petit-journal-progress"><span>Objetivos de hoy</span> <strong>{{ completed }} de {{ demo.demoTasks.length }}</strong></p>
          <PetitProgress :value="completed" :max="demo.demoTasks.length" label="Objetivos de hoy" />
          <ul class="petit-task-list">
            <li v-for="task in demo.demoTasks" :key="task.title">
              <PetitIcon :name="task.done ? 'check' : 'target'" :size="19" />
              <span>{{ task.title }}</span>
              <small>{{ task.done ? 'Hecho' : 'Pendiente' }}</small>
            </li>
          </ul>
        </template>
        <p v-else class="petit-muted">Todavía no hay objetivos en tu diario.</p>
      </section>

      <section class="petit-card petit-home-explore">
        <h2 class="petit-h2">Explorar</h2>
        <ul class="petit-categories">
          <li v-for="item in categories" :key="item.to">
            <RouterLink :to="context.href(item.to)" class="petit-category" :data-tone="item.tone">
              <span class="petit-category-icon"><PetitIcon :name="item.icon" :size="26" /></span>
              <strong>{{ item.title }}</strong>
            </RouterLink>
          </li>
        </ul>
      </section>

      <section class="petit-card petit-home-calendar">
        <div class="petit-panel-heading">
          <h2 class="petit-h2">Calendario</h2>
          <RouterLink :to="context.href('calendario')" aria-label="Abrir calendario de Petit" class="petit-link-icon"><PetitIcon name="arrow" :size="22" /></RouterLink>
        </div>
        <p class="petit-muted">Todavía no hay actividades de Petit en el calendario.</p>
        <RouterLink to="/eventos" class="petit-text-link">Eventos de Galaxia</RouterLink>
      </section>

      <section class="petit-card petit-home-news">
        <h2 class="petit-h2">Novedades</h2>
        <p class="petit-muted">Aún no hay novedades de Petit Galaxy.</p>
        <RouterLink :to="context.href('social')" class="petit-text-link">Comunidad de Petit</RouterLink>
      </section>
    </div>

    <PetitDialog :open="notices" :target="context.overlayTarget" title="Notificaciones" sheet @close="notices = false">
      <p class="petit-muted">No hay notificaciones de Petit Galaxy.</p>
    </PetitDialog>
  </div>
</template>

<style scoped>
.petit-home,.petit-home-grid { display:grid; gap:var(--petit-space-4); }
.petit-home-header { display:flex; align-items:center; justify-content:space-between; gap:.625rem; }
.petit-home-note { display:flex; align-items:center; gap:.35rem; margin:0 0 .2rem; color:var(--petit-muted); font-weight:750; font-size:.8rem; }
.petit-home-tools { display:flex; gap:.35rem; flex-shrink:0; }
.petit-home-tools .petit-action { padding:0; background:var(--petit-paper); }
.petit-home-grid { grid-template-columns:minmax(0,1.52fr) minmax(0,1fr); grid-template-areas:"planet journal" "explore calendar" "news ."; align-items:start; }
.petit-home-planet { grid-area:planet; min-width:0; }
.petit-home-journal { grid-area:journal; }
.petit-home-explore { grid-area:explore; }
.petit-home-calendar { grid-area:calendar; }
.petit-home-news { grid-area:news; }
.petit-home .petit-card { padding:clamp(.8rem,2vw,1.25rem); }
.petit-panel-heading { display:flex; align-items:center; justify-content:space-between; gap:.45rem; }
.petit-link-icon { display:grid; place-items:center; min-width:44px; min-height:44px; margin:-.45rem -.35rem -.45rem 0; border-radius:var(--petit-button-radius); }
.petit-link-icon:hover { background:var(--petit-sand); }
.petit-text-link { display:inline-flex; align-items:center; min-height:44px; color:var(--petit-accent); font-weight:850; text-underline-offset:.2em; }
.petit-journal-progress { display:flex; flex-wrap:wrap; justify-content:space-between; gap:.25rem; margin:.6rem 0 .3rem; font-size:.9rem; }
.petit-task-list { list-style:none; padding:0; margin:.6rem 0 0; }
.petit-task-list li { display:grid; grid-template-columns:auto minmax(0,1fr) auto; align-items:center; gap:.45rem; padding:.38rem 0; border-block-end:1px solid var(--petit-border); }
.petit-task-list li:last-child { border-block-end:0; padding-block-end:0; }
.petit-task-list small { color:var(--petit-muted); }
.petit-categories { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.45rem; list-style:none; margin:.65rem 0 0; padding:0; }
.petit-category { display:flex; align-items:center; gap:.42rem; padding:.38rem; min-height:52px; border:1px solid var(--petit-border); border-radius:var(--petit-button-radius); background:var(--petit-paper); color:var(--petit-cacao); text-decoration:none; font-size:.87rem; line-height:1.16; }
.petit-category:hover { background:var(--petit-category-wash); border-color:var(--petit-control-border); }
.petit-category-icon { display:grid; place-items:center; width:36px; height:36px; flex:none; border-radius:12px 10px 12px 10px; background:var(--petit-category-wash); }
.petit-category-icon :deep(.petit-icon path:first-child) { fill:var(--petit-icon-fill); }
.petit-home-calendar p,.petit-home-news p { margin:.4rem 0 0; }
@media (max-width:1050px) { .petit-categories { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media (max-width:767px) {
  .petit-home,.petit-home-grid { gap:.7rem; }
  .petit-home-header { min-height:48px; }
  .petit-home-grid { grid-template-columns:minmax(0,1fr); grid-template-areas:"planet" "journal" "explore" "calendar" "news"; }
}
@media (max-width:380px) { .petit-task-list li { grid-template-columns:auto minmax(0,1fr); } .petit-task-list small { grid-column:2; } }
</style>
