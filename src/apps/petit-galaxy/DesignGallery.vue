<script setup>
import { computed, inject, ref } from 'vue'
import { icons } from './design/icons.js'
import { petitThemeKey } from './design/theme.js'
import { demoAwards, demoPlayer } from './demo.js'
import demoAvatar from './design/avatar.svg'
import PetitIcon from './design/PetitIcon.vue'
import PetitButton from './design/PetitButton.vue'
import PetitProgress from './design/PetitProgress.vue'
import PetitDialog from './design/PetitDialog.vue'
import PlayerCard from './design/PlayerCard.vue'
import AchievementGallery from './design/AchievementGallery.vue'
defineProps({ app:Object, context:Object })
const theme = inject(petitThemeKey)
const selected = ref('componentes')
const search = ref('')
const modal = ref(false)
const filtered = computed(() => Object.keys(icons).filter(icon => icon.includes(search.value.trim().toLowerCase())))
const tabs = [{ id:'componentes', name:'Componentes' }, { id:'iconos', name:'Iconos' }]
function changeTab(event) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (selected.value === tabs[0].id ? 1 : 0)
  selected.value = tabs[index].id
  document.getElementById('petit-tab-' + selected.value)?.focus()
}
</script>
<template>
  <div class="petit-gallery">
    <header>
      <p class="petit-chip">{{ app?.adminPreview ? 'Vista previa de administración' : 'Desarrollo local' }}</p>
      <h1 class="petit-h1" data-journey-focus tabindex="-1">Galería de diseño</h1>
      <label>Tema
        <select class="petit-field" v-model="theme"><option value="default">Pradera</option><option value="forest">Bosque</option></select>
      </label>
    </header>
    <div role="tablist" aria-label="Muestras" class="petit-gallery-tabs" @keydown="changeTab">
      <button v-for="tab in tabs" :key="tab.id" :id="'petit-tab-' + tab.id" type="button" class="petit-action" role="tab"
        :aria-selected="selected === tab.id" :aria-controls="'petit-panel-' + tab.id" :tabindex="selected === tab.id ? 0 : -1"
        @click="selected = tab.id">{{ tab.name }}</button>
    </div>
    <div v-if="selected === 'componentes'" id="petit-panel-componentes" class="petit-gallery-panels" role="tabpanel" aria-labelledby="petit-tab-componentes" tabindex="0">
      <section class="petit-card petit-gallery-controls">
        <h2 class="petit-h2">Controles</h2>
        <div class="petit-gallery-actions">
          <PetitButton variant="primary">Principal</PetitButton>
          <PetitButton icon="leaf">Ilustrado</PetitButton>
          <PetitButton variant="circle" icon="add" aria-label="Añadir"/>
          <PetitButton disabled>Deshabilitado</PetitButton>
          <PetitButton busy>Cargando…</PetitButton>
          <PetitButton :aria-pressed="true">Seleccionado</PetitButton>
        </div>
        <label>Nueva búsqueda <input class="petit-field" type="search" placeholder="Buscar una ficha"></label>
        <label>Categoría <select class="petit-field"><option>Todas</option><option>Vecinos</option></select></label>
        <label class="petit-checkbox-label"><input class="petit-checkbox" type="checkbox"> Solo favoritos</label>
        <PetitButton @click="modal = true">Abrir panel</PetitButton>
      </section>
      <section class="petit-card petit-gallery-states">
        <h2 class="petit-h2">Estados</h2>
        <p class="petit-alert petit-alert--success" role="status">Cambios guardados en la demostración.</p>
        <p class="petit-alert petit-alert--warning">La ficha necesita revisión.</p>
        <p class="petit-alert">No se pudo cargar la ficha de ejemplo.</p>
        <hr class="petit-divider">
        <div class="petit-gallery-empty"><PetitIcon name="box" :size="45"/> Aún no hay colecciones.</div>
        <span class="petit-skeleton" style="width: 66%" role="img" aria-label="Ejemplo de carga"></span>
        <PetitProgress :value="62" label="Progreso lineal"/>
        <PetitProgress circle :value="38" label="Progreso circular"/>
        <div class="petit-avatar-group" aria-label="Grupo de avatares"><img v-for="index in 3" :key="index" :src="demoAvatar" width="40" height="40" alt=""></div>
      </section>
      <div class="petit-gallery-wide"><PlayerCard :player="demoPlayer" show-uid/></div>
      <div class="petit-gallery-wide"><AchievementGallery :items="demoAwards"/></div>
    </div>
    <section v-else id="petit-panel-iconos" role="tabpanel" aria-labelledby="petit-tab-iconos" tabindex="0" class="petit-card">
      <label>Buscar iconos <input v-model="search" class="petit-field" type="search" placeholder="Ej. book"></label>
      <div v-if="filtered.length" class="petit-icon-samples">
        <div v-for="icon in filtered" :key="icon"><PetitIcon :name="icon" :size="44"/><code>{{ icon }}</code></div>
      </div>
      <p v-else class="petit-muted">No se encontraron iconos.</p>
    </section>
    <PetitDialog :open="modal" :target="context.overlayTarget" title="Panel de muestra" sheet @close="modal = false">
      <p>En pantallas pequeñas, este diálogo se abre como panel inferior.</p>
    </PetitDialog>
  </div>
</template>
<style scoped>
.petit-gallery { display:grid; gap:1rem; }
.petit-gallery header label { display:grid; max-width:18rem; gap:.3rem; padding-top:.7rem; }
.petit-gallery-panels { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
.petit-gallery-wide { grid-column:1/-1; }
.petit-gallery-tabs,.petit-gallery-actions { display:flex; flex-wrap:wrap; gap:.5rem; }
.petit-gallery-controls,.petit-gallery-states { display:grid; align-content:start; justify-items:start; gap:.75rem; }
.petit-gallery-controls label:not(.petit-checkbox-label) { width:100%; }
.petit-gallery-states .petit-alert { margin:0; }
.petit-gallery-empty { display:flex; align-items:center; gap:.75rem; }
.petit-icon-samples { display:grid; grid-template-columns:repeat(auto-fit,minmax(90px,1fr)); gap:.65rem; margin-top:.8rem; }
.petit-icon-samples div { display:grid; place-items:center; gap:.4rem; border:1px solid var(--petit-border); border-radius:var(--petit-card-radius); background:var(--petit-sand); padding:.75rem .4rem; }
.petit-avatar-group { display:flex; padding-inline-start:.35rem; }
.petit-avatar-group img { margin-inline-start:-.35rem; border:2px solid var(--petit-paper); border-radius:50%; }
@media(max-width:740px) { .petit-gallery-panels { grid-template-columns:1fr; } }
</style>
