<script setup>
import PetitIcon from './design/PetitIcon.vue'
import PetitButton from './design/PetitButton.vue'
defineProps({ app: Object, context: Object })
const development = import.meta.env.DEV
</script>

<template>
  <section class="petit-welcome">
    <div class="petit-welcome-copy">
      <h1 data-journey-focus tabindex="-1" class="petit-h1">Un planeta por descubrir</h1>
      <p>Explora {{ app.name }}, cuida tu pequeño planeta y guarda en el diario lo que encuentres por el camino.</p>
      <div class="petit-welcome-actions">
        <PetitButton :to="context.href('inicio')" variant="primary">Explorar <span aria-hidden="true">→</span></PetitButton>
        <PetitButton :to="context.href('perfil')">Ver tarjeta de jugador</PetitButton>
      </div>
    </div>
    <div class="petit-welcome-motif" aria-hidden="true">
      <span class="petit-welcome-orbit"></span>
      <PetitIcon class="petit-welcome-leaf" name="leaf" :size="76" />
      <PetitIcon class="petit-welcome-star petit-welcome-star--near" name="star" :size="34" />
      <PetitIcon class="petit-welcome-star petit-welcome-star--far" name="star" :size="21" />
    </div>
  </section>
  <nav class="petit-welcome-next" aria-label="Accesos rápidos">
    <RouterLink :to="context.href('diario')" class="petit-card">
      <PetitIcon name="diary" :size="26" /><span><strong>Mi diario</strong><small>Objetivos y hallazgos</small></span>
    </RouterLink>
    <RouterLink :to="context.href('wiki')" class="petit-card">
      <PetitIcon name="book" :size="26" /><span><strong>Enciclopedia</strong><small>Los habitantes y objetos del planeta</small></span>
    </RouterLink>
    <RouterLink v-if="development || app.adminPreview" :to="context.href('galeria')" class="petit-card">
      <PetitIcon name="star" :size="26" /><span><strong>Galería de diseño</strong><small>Componentes e iconos en desarrollo</small></span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.petit-welcome { display:grid; grid-template-columns:minmax(0,1.45fr) minmax(8rem,.55fr); align-items:center; gap:var(--petit-space-6); padding:clamp(1.05rem,3vw,2.4rem); background:var(--petit-page-wash); border:1px solid var(--petit-border); border-radius:32px 22px 32px 22px; box-shadow:var(--petit-shadow); overflow:hidden; }
.petit-welcome-copy { min-width:0; }
.petit-welcome-copy p { margin:.7rem 0 0; max-width:42ch; }
.petit-welcome-actions { display:flex; flex-wrap:wrap; gap:.5rem; margin-top:1rem; }
.petit-welcome-motif { position:relative; isolation:isolate; justify-self:center; display:grid; place-items:center; width:min(100%,11.5rem); aspect-ratio:1; border-radius:50%; background:var(--petit-wash-sage); }
.petit-welcome-orbit { position:absolute; inset:24% -5%; transform:rotate(-27deg); border:1px solid var(--petit-control-border); border-radius:50%; }
.petit-welcome-leaf { transform:rotate(-12deg); }
.petit-welcome-star { position:absolute; }
.petit-welcome-star--near { top:0; right:6%; }
.petit-welcome-star--far { bottom:7%; left:6%; }
.petit-welcome-next { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr)); gap:.65rem; margin-top:.85rem; }
.petit-welcome-next a { min-height:62px; padding:.7rem .8rem; text-decoration:none; color:var(--petit-cacao); display:flex; align-items:center; gap:.6rem; }
.petit-welcome-next a:hover { background:var(--petit-sand); }
.petit-welcome-next small { display:block; color:var(--petit-muted); }
@media (max-width:767px) {
  .petit-welcome { grid-template-columns:minmax(0,1fr); }
  .petit-welcome-motif { display:none; }
  .petit-welcome-next { grid-template-columns:minmax(0,1fr); gap:.45rem; }
}
</style>
