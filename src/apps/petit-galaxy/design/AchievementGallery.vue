<script setup>
import { computed, ref } from 'vue'
import PetitIcon from './PetitIcon.vue'
import PetitProgress from './PetitProgress.vue'
const props = defineProps({ items:{type:Array, required:true} })
const filter = ref('')
const sources = computed(() => [...new Set(props.items.map(item => item.origin))])
const shown = computed(() => props.items.filter(item => !filter.value || item.origin === filter.value))
const count = computed(() => props.items.filter(item => item.progress >= 100).length)
</script>
<template>
  <section class="petit-card petit-awards">
    <header><h2 class="petit-h2">Insignias</h2><p>{{ count }} de {{ items.length }} completadas</p></header>
    <label>Procedencia <select class="petit-field" v-model="filter"><option value="">Todas las aplicaciones</option><option v-for="source in sources" :key="source">{{ source }}</option></select></label>
    <ul class="petit-awards-list">
      <li v-for="item in shown" :key="item.name" class="petit-card">
        <PetitIcon :name="item.progress > 0 ? item.icon : 'lock'" :size="36"/>
        <h3 class="petit-h3">{{ item.name }}</h3><span class="petit-chip">{{ item.origin }}</span>
        <p>{{ item.progress >= 100 ? 'Completado' : item.progress > 0 ? item.progress + '% del objetivo' : 'Bloqueado' }}</p>
        <PetitProgress :value="item.progress" :label="'Progreso de ' + item.name"/>
      </li>
    </ul>
  </section>
</template>
<style scoped>
.petit-awards-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 12rem),1fr)); gap:.65rem; list-style:none; padding:0; }
.petit-awards-list li { display:grid; align-content:start; justify-items:start; gap:.4rem; }
.petit-awards-list li p { margin:.25rem 0; }
.petit-awards .petit-field { display:block; max-width:22rem; }
</style>
