<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowUpRight, Leaf, MapPin } from '@lucide/vue'
import {
  floraBrasilSource,
  floraValues,
  getFloraBrasilProfile
} from '../../core/api/floraBrasilApi'
import type { FloraBrasilProfile } from '../../core/types/floraBrasil'

const props = defineProps<{
  scientificName: string
}>()

const record = ref<FloraBrasilProfile | null>(null)

const stateNames: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins'
}

const states = computed(() =>
  floraValues(record.value?.states)
    .map(state => stateNames[state.replace(/^BR-/, '')] ?? state)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
)

const domains = computed(() => floraValues(record.value?.domains))

const information = computed(() => {
  const item = record.value

  if (!item) return []

  return [
    {
      label: 'Origem',
      values: floraValues(item.origin)
    },
    {
      label: 'Endemismo',
      values: floraValues(item.endemism).map(value =>
        value.replace(/endemica/gi, 'endêmica')
      )
    },
    {
      label: 'Forma de vida',
      values: floraValues(item.lifeForms)
    },
    {
      label: 'Habitat',
      values: floraValues(item.habitats)
    },
    {
      label: 'Tipos de vegetação',
      values: floraValues(item.vegetationTypes)
    },
    {
      label: 'Nomes populares',
      values: floraValues(item.commonNames)
    }
  ].filter(field => field.values.length)
})

const source = computed(() => {
  try {
    const url = new URL(record.value?.sourceUrl ?? '')

    if (
      url.hostname === 'reflora.jbrj.gov.br' ||
      url.hostname === 'floradobrasil.jbrj.gov.br'
    ) {
      return url.href
    }
  } catch {
    return floraBrasilSource
  }

  return floraBrasilSource
})

watch(
  () => props.scientificName,
  async (name, _, onCleanup) => {
    let active = true

    onCleanup(() => {
      active = false
    })

    record.value = null

    try {
      const result = await getFloraBrasilProfile(name)

      if (active) record.value = result
    } catch {
      if (active) record.value = null
    }
  },
  { immediate: true }
)
</script>

<template>
  <section v-if="record" class="brazilian-flora">
    <header>
      <div>
        <span class="technical-label">
          Flora e Funga do Brasil
        </span>

        <h2>Flora brasileira.</h2>
      </div>

      <Leaf :size="27" :stroke-width="1.3" />
    </header>

    <div class="accepted-name">
      <span>Nome científico aceito na base brasileira</span>

      <i>{{ record.acceptedName || record.scientificName }}</i>
    </div>

    <dl v-if="information.length" class="flora-information">
      <div v-for="field in information" :key="field.label">
        <dt>{{ field.label }}</dt>

        <dd>{{ field.values.join(' · ') }}</dd>
      </div>
    </dl>

    <section v-if="domains.length" class="distribution-section">
      <h3>Domínios fitogeográficos</h3>

      <ul class="domain-list">
        <li v-for="domain in domains" :key="domain">
          {{ domain }}
        </li>
      </ul>
    </section>

    <section v-if="states.length" class="distribution-section">
      <h3>Distribuição registrada por estado</h3>

      <ul class="state-list">
        <li v-for="state in states" :key="state">
          <MapPin :size="13" />

          {{ state }}
        </li>
      </ul>
    </section>

    <details v-if="record.synonyms.length" class="synonyms">
      <summary>
        Sinônimos científicos ({{ record.synonyms.length }})
      </summary>

      <ul>
        <li v-for="synonym in record.synonyms" :key="synonym">
          {{ synonym }}
        </li>
      </ul>
    </details>

    <footer>
      <p>
        Dados do Jardim Botânico do Rio de Janeiro.
        A distribuição registrada não representa necessariamente
        a totalidade das ocorrências.
      </p>

      <a :href="source" target="_blank" rel="noopener noreferrer">
        Consultar registro original

        <ArrowUpRight :size="15" />
      </a>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.brazilian-flora {
  min-width: 0;
  margin: 16px 0;
  padding: clamp(18px, 3vw, 28px);
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 18px;
    border-bottom: 1px solid var(--color-ink);

    svg {
      flex-shrink: 0;
    }
  }

  h2 {
    margin-top: 8px;
    font-family: var(--font-serif);
    font-size: clamp(30px, 4vw, 44px);
    font-weight: 400;
    line-height: 1.05;
  }

  h3 {
    font-size: 14px;
    font-weight: 600;
  }

  footer {
    display: grid;
    gap: 12px;
    padding-top: 16px;
    color: var(--color-muted);
    font-size: 11px;
    line-height: 1.6;

    a {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
      color: var(--color-ink);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
}

.accepted-name {
  display: grid;
  gap: 6px;
  padding: 18px 0;

  span {
    color: var(--color-muted);
    font-family: var(--font-mono);
    font-size: 10px;
    text-transform: uppercase;
  }

  i {
    font-family: var(--font-serif);
    font-size: 24px;
    overflow-wrap: anywhere;
  }
}

.flora-information {
  margin: 0;
  border-top: 1px solid var(--color-line);

  div {
    display: grid;
    grid-template-columns: minmax(90px, 1fr) minmax(0, 2fr);
    gap: 12px;
    padding: 13px 0;
    border-bottom: 1px solid var(--color-line);
    font-size: 13px;
    line-height: 1.6;
  }

  dt {
    color: var(--color-muted);
  }

  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
}

.distribution-section {
  display: grid;
  gap: 12px;
  padding: 18px 0;
  border-bottom: 1px solid var(--color-line);
}

.domain-list,
.state-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0;
  margin: 0;
  list-style: none;

  li {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 9px;
    font-size: 11px;
  }
}

.domain-list li {
  background: var(--color-primary);
}

.state-list li {
  border: 1px solid var(--color-line);
}

.synonyms {
  padding: 16px 0;
  border-bottom: 1px solid var(--color-line);
  font-size: 12px;

  summary {
    cursor: pointer;
    font-weight: 500;
  }

  ul {
    display: grid;
    gap: 8px;
    margin-top: 14px;
    font-style: italic;
    overflow-wrap: anywhere;
  }
}
</style>