<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import {
  Search,
  X,
  LoaderCircle,
  ArrowUpRight,
  Sprout
} from '@lucide/vue'
import { searchSpecies } from '../../../core/api/atlasApi'
import type { AtlasSpecies } from '../../../core/types/atlas'
import PlantIdentity from '../../../shared/components/PlantIdentity.vue'

const props = defineProps<{
  selected: AtlasSpecies | null
}>()

const emit = defineEmits<{
  select: [species: AtlasSpecies]
  clear: []
}>()

const query = ref('')
const results = ref<AtlasSpecies[]>([])
const loading = ref(false)
const error = ref('')
const expanded = ref(false)

let timer: ReturnType<typeof setTimeout> | undefined
let controller: AbortController | null = null

function cancelSearch() {
  clearTimeout(timer)
  controller?.abort()
  controller = null
  loading.value = false
}

function closeResults() {
  expanded.value = false
  cancelSearch()
}

function choose(item: AtlasSpecies) {
  closeResults()
  query.value = item.commonName || item.canonicalName
  results.value = []
  emit('select', item)
}

function clear() {
  closeResults()
  query.value = ''
  results.value = []
  error.value = ''
  emit('clear')
}

watch(() => props.selected, item => {
  closeResults()
  query.value = item?.commonName || item?.canonicalName || ''
  results.value = []
})

watch(query, value => {
  cancelSearch()
  results.value = []
  error.value = ''

  const term = value.trim()

  if (!expanded.value || term.length < 2) return

  loading.value = true

  timer = setTimeout(async () => {
    const current = new AbortController()

    controller = current

    try {
      const items = await searchSpecies(
        term,
        current.signal
      )

      if (!current.signal.aborted) {
        results.value = items
      }
    } catch {
      if (!current.signal.aborted) {
        error.value = 'Não foi possível consultar as espécies.'
      }
    } finally {
      if (controller === current) {
        loading.value = false
      }
    }
  }, 350)
})

onBeforeUnmount(cancelSearch)
</script>

<template>
  <div class="species-search">
    <label class="technical-label" for="atlas-species">
      Consultar espécie
    </label>

    <div class="search-field">
      <Search :size="21" :stroke-width="1.6" />

      <input
        id="atlas-species"
        v-model="query"
        type="search"
        placeholder="Nome popular ou científico"
        autocomplete="off"
        :aria-expanded="expanded"
        aria-controls="atlas-search-results"
        @focus="expanded = true"
        @input="expanded = true"
        @keydown.esc="closeResults"
      />

      <LoaderCircle
        v-if="loading"
        :size="19"
        class="spinner"
      />

      <button
        v-else-if="query"
        type="button"
        aria-label="Limpar espécie"
        @click="clear"
      >
        <X :size="20" />
      </button>
    </div>

    <div
      v-if="expanded && query.trim().length >= 2"
      id="atlas-search-results"
      class="search-results"
    >
      <p v-if="loading" class="search-status" role="status">
        Consultando registros botânicos...
      </p>

      <p v-else-if="error" class="search-status" role="alert">
        {{ error }}
      </p>

      <template v-else-if="results.length">
        <button
          v-for="item in results"
          :key="item.wcvpId ? `wcvp-${item.wcvpId}` : `gbif-${item.key}`"
          type="button"
          class="species-option"
          @click="choose(item)"
        >
          <div class="species-icon">
            <Sprout :size="21" :stroke-width="1.4" />
          </div>

          <div class="species-name">
            <PlantIdentity
              :common-name="item.commonName"
              :common-names="item.commonNames"
              :scientific-name="item.canonicalName"
              :family="item.family"
              :query="query"
              compact
            />
          </div>

          <ArrowUpRight :size="17" />
        </button>
      </template>

      <p v-else class="search-status">
        Nenhuma espécie encontrada.
      </p>

      <button
        type="button"
        class="close-results"
        @click="closeResults"
      >
        Fechar resultados
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.species-search {
  position: relative;
  z-index: 20;
  display: grid;
  gap: 10px;
  min-width: 0;
}

.search-field {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 0 14px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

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
    height: 50px;
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--color-ink);
    font-size: 16px;
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  button {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 36px;
    padding: 0;
    border: 0;
    background: transparent;
  }
}

.search-results {
  position: absolute;
  top: calc(100% + 5px);
  left: 0;
  right: 0;
  max-height: 340px;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--color-ink);
  background: var(--color-surface);
}

.species-option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 65px;
  padding: 12px;
  border: 0;
  border-bottom: 1px solid var(--color-line);
  background: transparent;
  color: var(--color-ink);
  text-align: left;

  > svg {
    flex-shrink: 0;
  }
}

.species-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  background: var(--color-mineral);
}

.species-name {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 5px;

  strong {
    font-family: var(--font-serif);
    font-size: 20px;
    font-style: italic;
    font-weight: 400;
    overflow-wrap: anywhere;
  }

  small {
    color: var(--color-muted);
    font-family: var(--font-mono);
    font-size: 10px;
  }
}

.search-status {
  padding: 18px;
  color: var(--color-muted);
  font-size: 13px;
}

.close-results {
  width: 100%;
  min-height: 40px;
  border: 0;
  background: var(--color-mineral);
  font-size: 11px;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (hover: hover) {
  .species-option:hover {
    background: var(--color-mineral);
  }
}
.scientific-result {
  font-family: var(--font-serif);
  font-size: 16px;
  font-style: italic;
  color: var(--color-muted);
}
</style>
