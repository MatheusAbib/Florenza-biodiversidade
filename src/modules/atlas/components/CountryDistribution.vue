<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Globe,
  Search,
  LocateFixed,
  ArrowDownWideNarrow,
  X
} from '@lucide/vue'
import type { AtlasCountry } from '../../../core/types/atlas'
import { normalizePlantName } from '../../../core/botanical/plantNames'
import HighlightedText from '../../../shared/components/HighlightedText.vue'

const props = defineProps<{
  countries: AtlasCountry[]
  selected: string | null
  total: number
}>()

const emit = defineEmits<{
  select: [country: AtlasCountry]
  reset: []
}>()

const query = ref('')
const alphabetical = ref(false)

const formatter = new Intl.NumberFormat('pt-BR')

const maximum = computed(() =>
  Math.max(1, ...props.countries.map(item => item.occurrences))
)

const filtered = computed(() => {
  const term = normalizePlantName(query.value)

  const items = props.countries.filter(item =>
    normalizePlantName(item.name).includes(term) ||
    item.code.toLowerCase().includes(term)
  )

  return [...items].sort((a, b) =>
    alphabetical.value
      ? a.name.localeCompare(b.name, 'pt-BR')
      : b.occurrences - a.occurrences ||
        a.name.localeCompare(b.name, 'pt-BR')
  )
})

const associatedOccurrences = computed(() =>
  props.countries.reduce(
    (total, item) => total + item.occurrences,
    0
  )
)

function percentage(count: number) {
  if (!props.total) return '0%'

  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    maximumFractionDigits: 1
  }).format(count / props.total)
}

watch(() => props.countries, () => {
  query.value = ''
  alphabetical.value = false
})
</script>

<template>
  <section class="country-distribution">
    <header class="distribution-header">
      <div class="distribution-heading">
        <span class="technical-label">Distribuição geográfica</span>

        <h2>
          <Globe :size="23" :stroke-width="1.5" />
          Países e territórios
        </h2>

        <p>
          Selecione um país para localizar seus registros no mapa.
        </p>
      </div>

      <div class="country-total">
        <strong>{{ formatter.format(countries.length) }}</strong>
        <span>Com registros</span>
      </div>
    </header>

    <div v-if="countries.length" class="distribution-body">
      <div class="distribution-toolbar">
        <div class="country-search">
          <Search :size="19" :stroke-width="1.5" />

          <input
            v-model="query"
            type="search"
            placeholder="Buscar país..."
            aria-label="Buscar país"
            autocomplete="off"
          />

          <button
            v-if="query"
            type="button"
            aria-label="Limpar pesquisa"
            @click="query = ''"
          >
            <X :size="17" />
          </button>
        </div>

        <button
          type="button"
          class="sort-button"
          :aria-pressed="alphabetical"
          @click="alphabetical = !alphabetical"
        >
          <ArrowDownWideNarrow :size="18" />
          {{ alphabetical ? 'Nome' : 'Ocorrências' }}
        </button>
      </div>

      <div class="country-list">
        <button
          v-for="country in filtered"
          :key="country.code"
          type="button"
          class="country-row"
          :class="{ active: selected === country.code }"
          :aria-pressed="selected === country.code"
          @click="emit('select', country)"
        >
          <span class="country-code">{{ country.code }}</span>

          <div class="country-information">
            <div class="country-name">
              <HighlightedText
                :text="country.name"
                :query="query"
              />
            </div>

            <div class="country-track">
              <span
                :style="{
                  width: `${country.occurrences / maximum * 100}%`
                }"
              />
            </div>
          </div>

          <div class="country-count">
            <strong>
              {{ formatter.format(country.occurrences) }}
            </strong>

            <small>{{ percentage(country.occurrences) }}</small>
          </div>

          <LocateFixed :size="19" :stroke-width="1.5" />
        </button>

        <p v-if="!filtered.length" class="empty-state">
          Nenhum país encontrado.
        </p>
      </div>

      <footer class="distribution-footer">
        <span>
          {{ filtered.length }} de {{ countries.length }} países
          e territórios
        </span>

        <button
          type="button"
          @click="emit('reset')"
        >
          <Globe :size="17" />
          Visão mundial
        </button>
      </footer>

      <p
        v-if="associatedOccurrences < total"
        class="distribution-note"
      >
        Alguns registros georreferenciados não possuem
        país ou território associado.
      </p>
    </div>

    <p v-else class="empty-state">
      Nenhum país ou território associado aos registros.
    </p>
  </section>
</template>

<style scoped lang="scss">
.country-distribution {
  min-width: 0;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.distribution-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px;
  border-bottom: 1px solid var(--color-line);
}

.distribution-heading {
  display: grid;
  gap: 9px;
  min-width: 0;

  h2 {
    display: flex;
    align-items: center;
    gap: 9px;
    font-family: var(--font-display);
    font-size: clamp(20px, 3vw, 27px);
    font-weight: 500;

    svg {
      flex-shrink: 0;
    }
  }

  p {
    color: var(--color-muted);
    font-size: 12px;
    line-height: 1.6;
  }
}

.country-total {
  display: grid;
  gap: 4px;
  flex-shrink: 0;
  padding-left: 16px;
  border-left: 1px solid var(--color-line);
  text-align: right;

  strong {
    font-family: var(--font-display);
    font-size: 30px;
    font-weight: 500;
    line-height: 1;
  }

  span {
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--color-muted);
    text-transform: uppercase;
  }
}

.distribution-body {
  display: grid;
  gap: 14px;
  padding: 16px;
}

.distribution-toolbar {
  display: flex;
  gap: 8px;
}

.country-search {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 10px;
  padding: 0 12px;
  border: 1px solid var(--color-line);

  > svg {
    flex-shrink: 0;
    color: var(--color-muted);
  }

  &:focus-within {
    border-color: var(--color-ink);
  }

  input {
    width: 100%;
    min-width: 0;
    height: 44px;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--color-ink);
    font-size: 14px;
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  button {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 28px;
    height: 32px;
    padding: 0;
    border: 0;
    background: transparent;
  }
}

.sort-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 46px;
  padding: 0 12px;
  border: 1px solid var(--color-line);
  background: transparent;
  font-size: 11px;

  &[aria-pressed='true'] {
    background: var(--color-mineral);
  }
}

.country-list {
  max-height: 350px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--color-muted) transparent;
  border: 1px solid var(--color-line);
}

.country-row {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) auto 20px;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 66px;
  padding: 12px;
  border: 0;
  background: transparent;
  color: var(--color-ink);
  text-align: left;
  transition: background .18s ease;

  &:not(:last-child) {
    border-bottom: 1px solid var(--color-line);
  }

  &.active {
    background: var(--color-primary);

    .country-code {
      background: var(--color-ink);
      color: var(--color-surface);
    }
  }
}

.country-code {
  display: grid;
  place-items: center;
  width: 34px;
  height: 30px;
  background: var(--color-mineral);
  font-family: var(--font-mono);
  font-size: 10px;
}

.country-information {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.country-name {
  font-size: 13px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.country-track {
  height: 4px;
  overflow: hidden;
  background: rgb(34 37 31 / 10%);

  span {
    display: block;
    min-width: 2px;
    height: 100%;
    background: #426b32;
  }
}

.country-count {
  display: grid;
  gap: 4px;
  text-align: right;

  strong {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 500;
  }

  small {
    color: var(--color-muted);
    font-size: 10px;
  }
}

.distribution-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;

  > span {
    color: var(--color-muted);
    font-size: 11px;
  }

  button {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 36px;
    padding: 8px 12px;
    border: 1px solid var(--color-line);
    background: transparent;
    font-size: 11px;
  }
}

.distribution-note,
.empty-state {
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1.6;
}

.empty-state {
  padding: 20px;
}

@media (hover: hover) {
  .country-row:not(.active):hover,
  .sort-button:hover,
  .distribution-footer button:hover {
    background: var(--color-mineral);
  }
}

@media (max-width: 480px) {
  .distribution-header {
    padding: 14px;
  }

  .distribution-body {
    padding: 12px;
  }

  .country-row {
    grid-template-columns: 28px minmax(0, 1fr) auto 17px;
    gap: 8px;
    padding: 10px;
  }

  .country-code {
    width: 28px;
    height: 28px;
  }

  .country-total {
    padding-left: 10px;

    strong {
      font-size: 24px;
    }
  }

  .sort-button {
    padding: 0 8px;
    font-size: 10px;
  }

  .country-search input {
    font-size: 16px;
  }
}
</style>