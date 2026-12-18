<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePetitCollection } from './catalog/progress.js'

const props = defineProps({ context: { type: Object, required: true } })
const route = useRoute()
const banks = {
  criaturas: { label: 'Criaturas', load: () => import('./catalog/critters.json') },
  cocina: { label: 'Recetas', load: () => import('./catalog/recipes.json') },
  flores: { label: 'Cruces de flores', load: () => import('./catalog/flower-breeding.json') },
  cultivos: { label: 'Cultivos', load: () => import('./catalog/crop-mutations.json') },
  vecinos: { label: 'Vecinos', load: () => import('./catalog/neighbors.json') },
  codigos: { label: 'Códigos promocionales', load: () => import('./catalog/codes.json') }
}
const creatureTypes = { fish: 'Peces', bug: 'Insectos', shore: 'Costeras' }
const titles = { wiki: 'Omnipedia', colecciones: 'Mi colección', vecinos: 'Vecinos', codigos: 'Códigos promocionales' }
const view = computed(() => String(route.params.appPath))
const isCollection = computed(() => view.value === 'colecciones')
const category = ref('criaturas')
const search = ref('')
const type = ref('')
const filter = ref('')
const shown = ref(24)
const retry = ref(0)
const loading = ref(false)
const failed = ref(false)
const bank = shallowRef(null)
const { marks, error, canSave, toggle } = usePetitCollection(() => props.context.identity)
const key = computed(() => view.value === 'vecinos' || view.value === 'codigos' ? view.value : category.value)
const recordKey = record => `petit-db/${key.value}/${JSON.stringify(record.sourceKey ?? [record.sourceId])}`
const normalized = text => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

watch([view, key], () => {
  type.value = ''
  search.value = ''
  filter.value = ''
  shown.value = 24
})

watch([key, retry], async ([value], _, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  bank.value = null
  loading.value = true
  failed.value = false
  try {
    const { default: data } = await banks[value].load()
    if (active) bank.value = data
  } catch {
    if (active) failed.value = true
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })

const results = computed(() => (bank.value?.records ?? []).filter(record => {
  const state = marks.value[recordKey(record)]
  if (type.value && record.details?.category !== type.value) return false
  if (filter.value === 'pending' && state?.obtained) return false
  if (filter.value && filter.value !== 'pending' && !state?.[filter.value]) return false
  if (isCollection.value && !Object.values(state ?? {}).some(Boolean)) return false
  return normalized([record.name, record.ingredientsRaw, ...Object.values(record.details ?? {})].join(' ')).includes(normalized(search.value))
}))
watch([type, filter, search], () => { shown.value = 24 })

function facts(record) {
  const d = record.details ?? {}
  const fields = {
    criaturas: [['Zona', d.region_zone], ['Aparición', d.spawn_window], ['Rareza y venta', d.rarity_and_sell]],
    cocina: [['Ingredientes', record.ingredientsRaw || 'Por verificar'], ['Preparación', record.stationCategory], ['Efecto', record.effectRaw]],
    flores: [['Especie', d.species], ['Cruce', [d.parent_1, d.parent_2].filter(Boolean).join(' + ')], ['Etapa', d.stage]],
    cultivos: [['Semillas', d.seed_source], ['Ciclos', d.growth_rounds], ['Variante', d.top_rare_crown]],
    vecinos: [['Cumpleaños', d.birthday], ['Galaxia', d.galaxy_wave], ['Regalos', d.loved_gifts_and_notes]],
    codigos: [['Servidor', d.server], ['Recompensas', d.rewards], ['Vigencia publicada', d.expires_utc8]]
  }
  return fields[key.value].filter(([, value]) => value != null && value !== '')
}
</script>

<template>
  <section class="catalog">
    <header class="catalog-head">
      <div>
        <h1 class="petit-h1">{{ titles[view] }}</h1>
        <p v-if="key === 'codigos'">Vigencia por comprobar en los anuncios oficiales.</p>
        <p v-else-if="canSave">Tu progreso se guarda para tu cuenta en este navegador.</p>
        <p v-else>Inicia sesión en Galaxia para llevar tu colección en este navegador.</p>
      </div>
      <RouterLink class="petit-action" :to="context.href(isCollection ? 'wiki' : 'colecciones')">{{ isCollection ? 'Explorar Omnipedia' : 'Mi colección' }}</RouterLink>
    </header>
    <nav v-if="view === 'wiki' || isCollection" class="catalog-tabs" aria-label="Categorías de Omnipedia">
      <button v-for="(item, id) in banks" :key="id" class="petit-action" type="button" :aria-pressed="category === id" @click="category = id">{{ item.label }}</button>
    </nav>
    <div class="catalog-filters">
      <label>Buscar<input v-model="search" class="petit-field" type="search" :placeholder="'En ' + banks[key].label.toLowerCase()"></label>
      <label v-if="key === 'criaturas'">Tipo<select v-model="type" class="petit-field"><option value="">Todos</option><option v-for="(label, value) in creatureTypes" :key="value" :value="value">{{ label }}</option></select></label>
      <label v-if="canSave && key !== 'codigos'">Progreso<select v-model="filter" class="petit-field"><option value="">Todos</option><option value="obtained">Obtenidos</option><option v-if="!isCollection" value="pending">Pendientes</option><option v-if="key === 'criaturas'" value="donated">Donados</option><option value="favorite">Favoritos</option></select></label>
    </div>
    <p v-if="error" class="petit-alert" role="alert">{{ error }}</p>
    <p v-if="loading" role="status">Cargando catálogo…</p>
    <div v-else-if="failed" class="petit-card" role="status">No se pudo cargar el catálogo. <button class="petit-action" type="button" @click="retry++">Reintentar</button></div>
    <template v-else>
      <p class="petit-muted" role="status">{{ results.length }} fichas · Nombres de la fuente en inglés.</p>
      <div v-if="!results.length" class="petit-card">{{ isCollection ? 'Aquí aparecerán las fichas que marques en Omnipedia.' : 'No encontramos fichas con esos filtros.' }}</div>
      <div v-else class="catalog-grid">
        <article v-for="record in results.slice(0, shown)" :key="recordKey(record)" class="petit-card catalog-record">
          <div class="catalog-title">
            <h2 class="petit-h2">{{ record.name }}</h2>
            <span v-if="key === 'criaturas'" class="petit-chip">{{ creatureTypes[record.details.category] || 'Criatura' }}</span>
          </div>
          <dl><div v-for="[label, value] in facts(record)" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div></dl>
          <div v-if="canSave && key !== 'codigos'" class="catalog-actions" :aria-label="'Progreso de ' + record.name" role="group">
            <button type="button" class="petit-action" :aria-pressed="Boolean(marks[recordKey(record)]?.obtained)" @click="toggle(recordKey(record), 'obtained')">Obtenido</button>
            <button v-if="key === 'criaturas'" type="button" class="petit-action" :aria-pressed="Boolean(marks[recordKey(record)]?.donated)" @click="toggle(recordKey(record), 'donated')">Donado</button>
            <button type="button" class="petit-action" :aria-pressed="Boolean(marks[recordKey(record)]?.favorite)" @click="toggle(recordKey(record), 'favorite')">Favorito</button>
          </div>
        </article>
      </div>
      <button v-if="results.length > shown" class="petit-action" type="button" @click="shown += 24">Mostrar 24 más</button>
      <footer v-if="bank" class="petit-muted">Datos adaptados de <a :href="bank.attribution.source">Petit Planet DB</a> · <a :href="bank.attribution.license">CC BY 4.0</a>. Categorías, filtros y estado personal añadidos por Petit Galaxy.</footer>
    </template>
  </section>
</template>

<style scoped>
.catalog { display: grid; gap: .9rem; }
.catalog-head, .catalog-tabs, .catalog-title, .catalog-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; }
.catalog-head, .catalog-title { justify-content: space-between; }
.catalog-head p { margin: .35rem 0 0; }
.catalog-filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: .5rem; }
.catalog-filters label { font-weight: 750; }
.catalog-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: .7rem; }
.catalog-record { display: grid; gap: .6rem; padding: 1rem; }
.catalog-record dl { display: grid; gap: .3rem; margin: 0; }
.catalog-record dt { font-weight: 800; }
.catalog-record dd { margin: 0; color: var(--petit-muted); overflow-wrap: anywhere; }
.catalog-actions { align-self: end; }
.catalog-actions .petit-action { padding-inline: .65rem; }
.catalog footer { font-size: .85rem; }
.catalog footer a { text-decoration: underline; }
</style>
