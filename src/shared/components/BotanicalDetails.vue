<script setup lang="ts">
import ExpandedBotanicalTraits from './ExpandedBotanicalTraits.vue'
import { ChevronDown } from '@lucide/vue'
import PlantCare from './PlantCare.vue'
import EnvironmentalConditions from './EnvironmentalConditions.vue'
import { computed } from 'vue'
import {
  Globe,
  BookOpen,
  ArrowUpRight,
  LoaderCircle,
  Info,
  RefreshCw
} from '@lucide/vue'
import type { BotanicalProfile } from '../../core/types/botanical'

const props = defineProps<{
  scientificName: string
  profile: BotanicalProfile | null
  loading: boolean
  error: string
}>()

defineEmits<{
  retry: []
}>()

const taxonomy = computed(() => {
  const profile = props.profile

  if (!profile) return []

  return [
    { label: 'Reino', value: profile.kingdom },
    { label: 'Filo', value: profile.phylum },
    { label: 'Classe', value: profile.className },
    { label: 'Ordem', value: profile.order },
    { label: 'Família', value: profile.family },
    { label: 'Gênero', value: profile.genus }
  ].filter(item => item.value)
})

const otherNames = computed(() =>
  props.profile?.commonNames.slice(1, 7) ?? []
)

function formatNumber(value: number) {
  return new Intl.NumberFormat('pt-BR').format(value)
}
</script>

<template>
  <section class="botanical-details">
    <div v-if="loading" class="details-status" role="status">
      <LoaderCircle :size="20" class="details-spinner" />

      <div>
        <strong>Consultando registros botânicos</strong>
        <p>Buscando informações complementares da espécie.</p>
      </div>
    </div>

    <div v-else-if="error" class="details-status" role="status">
      <Info :size="20" />

      <div>
        <strong>Informações indisponíveis</strong>
        <p>{{ error }}</p>

        <button class="retry-button" type="button" @click="$emit('retry')">
          <RefreshCw :size="14" />
          Tentar novamente
        </button>
      </div>
    </div>

    <template v-else-if="profile">
      <div class="details-section">
        <div class="details-heading">
          <span>01</span>
          <h4>Sobre a espécie</h4>
        </div>

        <p class="species-description">
          {{ profile.description || 'Nenhuma descrição em português foi encontrada nas fontes consultadas.' }}
        </p>

        <div v-if="otherNames.length" class="common-names">
          <span class="technical-label">Outros nomes populares</span>

          <div class="name-list">
            <span v-for="name in otherNames" :key="name">
              {{ name }}
            </span>
          </div>
        </div>

        <a
          v-if="profile.wikipediaUrl"
          :href="profile.wikipediaUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="article-link"
        >
          <BookOpen :size="16" />
          Ler artigo completo
          <ArrowUpRight :size="15" />
        </a>
      </div>



      <details v-if="taxonomy.length" class="details-section collapsible-section">
        <summary class="details-heading">
          <span>02</span>
          <h4>Classificação taxonômica</h4>
          <ChevronDown :size="19" class="collapse-icon" />
        </summary>

        <dl class="taxonomy-list">
          <div v-for="item in taxonomy" :key="item.label">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>
      </details>

      <div v-if="profile.gbifKey" class="details-section">
        <div class="details-heading">
          <span>03</span>
          <h4>Biodiversidade</h4>
        </div>

        <div v-if="profile.occurrenceCount !== null" class="occurrence-block">
          <Globe :size="32" :stroke-width="1.3" />

          <div>
            <strong>{{ formatNumber(profile.occurrenceCount) }}</strong>
            <span>Registros de ocorrência georreferenciados</span>
          </div>
        </div>

        <RouterLink
          :to="{
            name: 'atlas',
            query: {
              taxonKey: String(profile.gbifKey),
              species: profile.scientificName
            }
          }"
          class="distribution-link"
        >
          <Globe :size="20" />
          <span>Explorar distribuição no Atlas</span>
          <ArrowUpRight :size="17" />
        </RouterLink>
      </div>

      <details class="details-sources">
        <summary class="technical-label">Fontes consultadas</summary>

        <div>
          <a
            v-if="profile.gbifKey"
            :href="`https://www.gbif.org/species/${profile.gbifKey}`"
            target="_blank"
            rel="noopener noreferrer"
          >
            GBIF <ArrowUpRight :size="12" />
          </a>

          <a
            v-if="profile.wikidataUrl"
            :href="profile.wikidataUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            Wikidata <ArrowUpRight :size="12" />
          </a>

          <a
            v-if="profile.wikipediaUrl"
            :href="profile.wikipediaUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            Wikipédia <ArrowUpRight :size="12" />
          </a>
        </div>

        <p v-if="profile.description">
          Texto da Wikipédia, disponibilizado sob licença CC BY-SA.
        </p>
      </details>
    </template>

    <ExpandedBotanicalTraits :scientific-name="scientificName" group="botanical" />

    <PlantCare :scientific-name="scientificName" />

    <EnvironmentalConditions
      :scientific-name="scientificName"
    />
  </section>
</template>

<style scoped lang="scss">
.botanical-details {
  min-width: 0;
}

.details-section {
  display: grid;
  gap: 16px;
  padding: 22px 16px;
  border-top: 1px solid var(--color-ink);
}

.details-heading {
  display: flex;
  align-items: center;
  gap: 12px;

  > span {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--color-muted);
  }

  h4 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 19px;
    font-weight: 700;
    letter-spacing: -.04em;
  }
}

.species-description {
  font-size: 14px;
  line-height: 1.75;
  overflow-wrap: anywhere;
}

.common-names {
  display: grid;
  gap: 10px;
}

.name-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  span {
    padding: 6px 9px;
    border: 1px solid var(--color-line);
    font-size: 11px;
  }
}

.article-link {
  display: flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  min-height: 44px;
  font-size: 12px;
  font-weight: 600;
}

.taxonomy-list {
  margin: 0;

  div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 0;
    border-bottom: 1px solid var(--color-line);
    font-size: 13px;
  }

  dt {
    color: var(--color-muted);
  }

  dd {
    margin: 0;
    text-align: right;
    overflow-wrap: anywhere;
  }
}

.occurrence-block {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 14px;
  background: var(--color-mineral);
  border: 1px solid var(--color-line);

  svg {
    flex-shrink: 0;
  }

  div {
    display: grid;
    gap: 6px;
  }

  strong {
    font-family: var(--font-display);
    font-size: clamp(24px, 6vw, 36px);
    font-weight: 800;
    line-height: 1;
    overflow-wrap: anywhere;
  }

  span {
    font-size: 11px;
    color: var(--color-muted);
  }
}

.distribution-link {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 56px;
  padding: 12px;
  background: var(--color-accent);
  border: 1px solid var(--color-ink);
  font-size: 12px;
  font-weight: 600;
  transition: background var(--transition);

  span {
    flex: 1;
  }

  svg {
    flex-shrink: 0;
  }
}

.details-sources {
  display: grid;
  gap: 12px;
  padding: 16px;
  border-top: 1px solid var(--color-line);

  div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  a {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 8px;
    border: 1px solid var(--color-line);
    font-size: 11px;
  }

  p {
    color: var(--color-muted);
    font-size: 10px;
    line-height: 1.5;
  }
}

.details-status {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 18px 16px;
  border-top: 1px solid var(--color-line);

  svg {
    flex-shrink: 0;
  }

  strong {
    font-size: 13px;
  }

  p {
    margin-top: 6px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--color-muted);
  }
}

.retry-button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 12px;
  padding: 8px 12px;
  border: 1px solid var(--color-ink);
  background: transparent;
  font-size: 12px;
}

.details-spinner {
  animation: details-spin 1s linear infinite;
}

@keyframes details-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (hover: hover) {
  .distribution-link:hover {
    background: var(--color-primary);
  }

  .article-link:hover {
    text-decoration: underline;
  }

  .retry-button:hover,
  .details-sources a:hover {
    background: var(--color-mineral);
  }
}

@media (min-width: 900px) {
  .details-section {
    padding: 24px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .details-spinner {
    animation: none;
  }
}

.collapsible-section {
  display: block;

  > summary {
    cursor: pointer;
    list-style: none;
    user-select: none;

    &::-webkit-details-marker {
      display: none;
    }

    h4 {
      flex: 1;
    }
  }

  .collapse-icon {
    flex-shrink: 0;
    color: var(--color-muted);
    transition: transform var(--transition);
  }

  &[open] {
    > summary {
      margin-bottom: 18px;
    }

    .collapse-icon {
      transform: rotate(180deg);
    }
  }
}

</style>
