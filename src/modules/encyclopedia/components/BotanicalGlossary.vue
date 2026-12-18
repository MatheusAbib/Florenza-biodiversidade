<script setup lang="ts">
import { computed, ref } from 'vue'
import { Search, X, BookOpen } from '@lucide/vue'
import { glossary } from '../data/glossary'
import HighlightedText from '../../../shared/components/HighlightedText.vue'

const query = ref('')
const category = ref('')
const letter = ref('')

function normalize(value: string) {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const categories = [...new Set(
  glossary.map(item => item.category)
)].sort((a, b) => a.localeCompare(b, 'pt-BR'))

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

const filtered = computed(() => {
  const term = normalize(query.value)

  return glossary
    .filter(item =>
      (!category.value || item.category === category.value) &&
      (!letter.value || normalize(item.term).startsWith(letter.value.toLowerCase())) &&
      normalize(`${item.term} ${item.definition}`).includes(term)
    )
    .sort((a, b) => a.term.localeCompare(b.term, 'pt-BR'))
})

function clear() {
  query.value = ''
  category.value = ''
  letter.value = ''
}
</script>

<template>
  <section class="glossary">
    <header class="glossary-header">
      <BookOpen :size="28" :stroke-width="1.4" />

      <div>
        <h2>Dicionário botânico</h2>
        <p>{{ glossary.length }} termos organizados por área de conhecimento.</p>
      </div>
    </header>

    <div class="glossary-controls">
      <div class="glossary-search">
        <Search :size="20" />

        <input
          v-model="query"
          type="search"
          placeholder="Pesquisar termo ou definição..."
          aria-label="Pesquisar termo ou definição"
        />

        <button
          v-if="query"
          type="button"
          aria-label="Limpar pesquisa"
          @click="query = ''"
        >
          <X :size="18" />
        </button>
      </div>

      <select v-model="category" aria-label="Categoria">
        <option value="">Todas as categorias</option>

        <option
          v-for="item in categories"
          :key="item"
          :value="item"
        >
          {{ item }}
        </option>
      </select>
    </div>

    <nav class="alphabet" aria-label="Índice alfabético">
      <button
        type="button"
        :class="{ active: !letter }"
        @click="letter = ''"
      >
        Todos
      </button>

      <button
        v-for="item in alphabet"
        :key="item"
        type="button"
        :class="{ active: letter === item }"
        :disabled="!glossary.some(entry => normalize(entry.term).startsWith(item.toLowerCase()))"
        @click="letter = letter === item ? '' : item"
      >
        {{ item }}
      </button>
    </nav>

    <div class="glossary-count">
      <span aria-live="polite">{{ filtered.length }} termos encontrados</span>
      <button type="button" @click="clear">Limpar filtros</button>
    </div>

    <div class="glossary-grid">
      <article
        v-for="item in filtered"
        :key="item.term"
        class="glossary-card"
      >
        <span class="technical-label">{{ item.category }}</span>

        <h3>
          <HighlightedText :text="item.term" :query="query" />
        </h3>

        <p>
          <HighlightedText :text="item.definition" :query="query" />
        </p>
      </article>
    </div>

    <div v-if="!filtered.length" class="empty-state">
      <Search :size="30" />
      <h3>Nenhum termo encontrado</h3>
      <button type="button" @click="clear">Limpar filtros</button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.glossary {
  display: grid;
  gap: 20px;
  min-width: 0;
}

.glossary-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  svg {
    flex-shrink: 0;
  }

  h2 {
    font-family: var(--font-display);
    font-size: clamp(23px, 3vw, 32px);
  }

  p {
    margin-top: 6px;
    color: var(--color-muted);
    font-size: 12px;
    line-height: 1.6;
  }
}

.glossary-controls {
  display: grid;
  gap: 10px;

  select {
    min-width: 0;
    min-height: 50px;
    padding: 10px;
    border: 1px solid var(--color-line);
    background: var(--color-surface);
    color: var(--color-ink);
    font-size: 13px;
  }
}

.glossary-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  input {
    flex: 1;
    min-width: 0;
    height: 50px;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 16px;
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  button {
    display: grid;
    place-items: center;
    padding: 4px;
    border: 0;
    background: transparent;
  }
}

.alphabet {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;

  button {
    min-width: 34px;
    min-height: 36px;
    padding: 6px 10px;
    border: 1px solid var(--color-line);
    background: var(--color-surface);
    color: var(--color-ink);
    font-family: var(--font-mono);
    font-size: 12px;

    &.active {
      background: var(--color-primary);
      border-color: var(--color-ink);
    }
  }
}

.glossary-count {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--color-muted);

  button {
    padding: 8px;
    border: 0;
    background: transparent;
    color: var(--color-ink);
    text-decoration: underline;
  }
}

.glossary-grid {
  display: grid;
  gap: 12px;
}

.glossary-card {
  display: grid;
  align-content: start;
  gap: 12px;
  min-width: 0;
  padding: 24px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  h3 {
    font-family: var(--font-display);
    font-size: 25px;
    letter-spacing: -.035em;
  }

  p {
    font-size: 14px;
    line-height: 1.8;
  }
}

.empty-state {
  display: grid;
  justify-items: center;
  gap: 16px;
  padding: 32px;
  border: 1px solid var(--color-line);

  button {
    padding: 12px;
    border: 1px solid var(--color-ink);
    background: var(--color-primary);
  }
}

@media (min-width: 700px) {
  .glossary-controls {
    grid-template-columns: minmax(0, 1fr) 240px;
  }

  .glossary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1250px) {
  .glossary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (hover: hover) {
  .alphabet button:not(.active):not(:disabled):hover {
    background: var(--color-mineral);
  }
}
</style>