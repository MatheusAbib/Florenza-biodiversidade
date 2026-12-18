<script setup lang="ts">
import { Leaf, ChevronDown } from '@lucide/vue'
defineProps<{ disabled: boolean }>()
const observation = defineModel<{ organ: string; shape: string; symptoms: string }>('observation', { required: true })
</script>
<template>
  <section class="notebook">
    <details><summary><span class="section-symbol"><Leaf :size="21" :stroke-width="1.5" /></span><span class="section-title">Morfologia e observações</span><ChevronDown class="section-chevron" :size="18" /></summary><label>Estrutura observada<select v-model="observation.organ" :disabled="disabled"><option value="">Não informada</option><option>Folha</option><option>Flor</option><option>Fruto</option><option>Caule</option><option>Planta inteira</option></select></label><label>Características visíveis<textarea v-model="observation.shape" :disabled="disabled" placeholder="Formato, margem, nervuras, cor e textura" /></label></details>
  </section>
</template>
<style scoped>
.notebook {
  display: grid;
  gap: 12px;
  margin: 24px 0;
  width: 100%;
}

details {
  min-width: 0;
  padding: 0 20px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

summary {
  display: flex;
  align-items: center;
  gap: 13px;
  min-height: 76px;
  cursor: pointer;
  list-style: none;
}

summary::-webkit-details-marker {
  display: none;
}

.section-symbol {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  background: var(--color-mineral);
  border: 1px solid var(--color-line);
}

.section-title {
  flex: 1;
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}

.section-chevron {
  flex-shrink: 0;
  color: var(--color-muted);
  transition: transform .2s ease;
}

details[open] {
  padding-bottom: 20px;
}

details[open] summary {
  margin-bottom: 16px;
  border-bottom: 1px solid var(--color-line);
}

details[open] .section-chevron {
  transform: rotate(180deg);
}

details[open] .section-symbol {
  background: var(--color-primary);
  border-color: var(--color-ink);
}

p {
  margin: 10px 0 16px;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

small {
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.6;
}

label {
  display: grid;
  gap: 8px;
  margin: 16px 0;
  font-size: 12px;
  font-weight: 600;
}

input, select, textarea, button {
  box-sizing: border-box;
  max-width: 100%;
  font: inherit;
  color: var(--color-ink);
  border: 1px solid var(--color-line);
  background: var(--color-canvas);
}

input, select, textarea {
  width: 100%;
  min-height: 46px;
  padding: 12px;
  font-size: 13px;
  font-weight: 400;
}

textarea {
  min-height: 110px;
  resize: vertical;
}

input:focus, select:focus, textarea:focus {
  outline: 1px solid var(--color-ink);
  border-color: var(--color-ink);
}

button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 10px 16px;
  margin: 8px 0;
  background: var(--color-primary);
  border-color: var(--color-ink);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

button:disabled {
  opacity: .45;
  cursor: default;
}

@media (max-width: 600px) {
  details {
    padding-inline: 12px;
  }

  summary {
    min-height: 68px;
    gap: 10px;
  }

  .section-symbol {
    width: 36px;
    height: 36px;
  }

  .section-title {
    font-size: 14px;
  }

}
</style>
