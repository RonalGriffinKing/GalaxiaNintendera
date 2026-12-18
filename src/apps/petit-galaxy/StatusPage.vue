<script setup>
import { ref } from 'vue'
import PetitDialog from './design/PetitDialog.vue'
defineProps({ app:Object, context:Object })
const open = ref(false)
</script>
<template>
  <section class="petit-card">
    <h1 class="petit-h2" data-journey-focus tabindex="-1">Estado del módulo</h1>
    <p>Versión {{ app.version }}</p>
    <button class="petit-action" type="button" @click="open = true">Ver detalles</button>
    <PetitDialog :open="open" :target="context.overlayTarget" title="Detalles de Petit Galaxy" @close="open = false">
      <p>Este módulo reúne la identidad visual y las vistas de demostración de Petit Galaxy.</p>
    </PetitDialog>
  </section>
</template>
