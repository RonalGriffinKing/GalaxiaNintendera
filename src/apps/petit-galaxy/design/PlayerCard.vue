<script setup>
import { computed } from 'vue'
import PetitIcon from './PetitIcon.vue'
import PetitProgress from './PetitProgress.vue'

const props = defineProps({ player: { type: Object, required: true }, compact: Boolean, showUid: Boolean })
const initials = computed(() => (props.player.name || '').trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('') || 'P')
</script>

<template>
  <article class="petit-card player-card" :class="{ 'player-card--compact': compact }" :data-card-theme="player.theme === 'forest' ? 'forest' : 'meadow'">
    <div class="player-card__identity">
      <div v-if="!compact || $slots.avatar" class="player-card__portrait">
        <slot name="avatar">
          <img v-if="player.avatar" :src="player.avatar" alt="" width="80" height="80">
          <span v-else aria-hidden="true">{{ initials }}</span>
        </slot>
      </div>
      <div class="player-card__title">
        <p v-if="compact" class="player-card__eyebrow"><PetitIcon name="leaf" :size="17" /> Mi planeta</p>
        <h2 class="petit-h2">{{ compact ? player.planet : player.name }}</h2>
        <p>{{ compact ? player.galaxy : player.planet + ' · ' + player.galaxy }}</p>
        <p v-if="showUid" class="petit-muted">UID {{ player.uid }}</p>
      </div>
      <div class="player-card__progress">
        <PetitProgress circle label="Progreso de Omnipedia" :value="player.omnipedia" />
        <small aria-hidden="true">Omnipedia</small>
      </div>
    </div>

    <dl class="player-card__stats">
      <div><dt>{{ compact ? 'En el planeta' : 'Días en el planeta' }}</dt><dd class="petit-number">{{ player.days }}<small v-if="compact"> días</small></dd></div>
      <div><dt>Árbol Luca</dt><dd class="petit-number">{{ player.tree }}</dd></div>
      <div><dt>Vivienda</dt><dd class="petit-number">{{ player.housing }}</dd></div>
    </dl>

    <div v-if="!compact" class="player-card__collections">
      <section>
        <h3 class="petit-h3">Vecinos residentes</h3>
        <ul><li v-for="name in player.residents" :key="name" class="petit-chip"><PetitIcon name="profile" :size="18" />{{ name }}</li></ul>
      </section>
      <section>
        <h3 class="petit-h3">Logros</h3>
        <ul><li v-for="award in player.achievements" :key="award" class="petit-chip"><PetitIcon name="medal" :size="18" />{{ award }}</li></ul>
      </section>
    </div>
  </article>
</template>

<style scoped>
.player-card { position:relative; isolation:isolate; overflow:hidden; border-radius:28px 20px 28px 20px; background:var(--petit-planet-wash); overflow-wrap:anywhere; }
.player-card[data-card-theme="forest"] { background:var(--petit-page-wash); }
.player-card::before,.player-card::after { content:""; position:absolute; z-index:-1; pointer-events:none; border:1px solid var(--petit-orbit-line); border-radius:50%; transform:rotate(-25deg); }
.player-card::before { width:13rem; height:7rem; right:-3rem; top:-1.6rem; }
.player-card::after { width:16rem; height:8rem; right:-4rem; top:-2.1rem; }
.player-card__identity { display:flex; align-items:center; flex-wrap:wrap; gap:.75rem; }
.player-card__title { flex:1 1 11rem; min-width:0; }
.player-card__title p { margin:.18rem 0 0; }
.player-card__portrait { display:grid; place-items:center; width:clamp(3.2rem,7vw,5rem); flex:none; aspect-ratio:1; border-radius:50%; background:var(--petit-wash-lilac); border:2px solid var(--petit-paper); color:var(--petit-cacao); font:900 1.3rem/1 var(--petit-heading-font); }
.player-card__portrait img { display:block; width:100%; height:100%; border-radius:inherit; object-fit:cover; }
.player-card__progress { display:grid; justify-items:center; flex:none; }
.player-card__progress small { color:var(--petit-cacao); font-size:.72rem; font-weight:850; }
.player-card__stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.45rem; margin:.75rem 0 0; }
.player-card__stats div { background:var(--petit-paper); border:1px solid var(--petit-border); border-radius:var(--petit-button-radius); padding:.48rem .58rem; }
.player-card__stats dt { font-size:.78rem; font-weight:800; }
.player-card__stats dd { margin:.18rem 0 0; font-size:clamp(1.25rem,3vw,1.8rem); font-variant-numeric:tabular-nums; }
.player-card__stats dd small { font-size:.65em; }
.player-card__collections { margin-top:.85rem; display:flex; flex-wrap:wrap; gap:.8rem 1.5rem; }
.player-card ul { margin:.45rem 0 0; padding:0; list-style:none; display:flex; gap:.35rem; flex-wrap:wrap; }
.player-card--compact .player-card__title { flex:1 1 8rem; }
.player-card--compact .player-card__eyebrow { display:flex; gap:.25rem; align-items:center; margin:0 0 .25rem; font-size:.82rem; font-weight:850; }
.player-card--compact :deep(.petit-ring) { width:max(54px,2rem); font-size:.79rem; }
.player-card--compact :deep(.petit-ring span) { white-space:nowrap; }
</style>
