<script setup lang="ts">
import BotanicalToxicity from '../../shared/components/BotanicalToxicity.vue'
import WcvpTaxonomy from '../../shared/components/WcvpTaxonomy.vue'
import PhenologyCalendar from './components/PhenologyCalendar.vue'
import UsdaCharacteristics from '../../shared/components/UsdaCharacteristics.vue'
import BotanicalReferences from '../../shared/components/BotanicalReferences.vue'
import BrazilianFlora from '../../shared/components/BrazilianFlora.vue'
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Globe,
  Sprout,
  MapPin,
  ArrowUpRight,
  Info,
  LoaderCircle,
  X
} from '@lucide/vue'
import AtlasMap from './components/AtlasMap.vue'
import CountryDistribution from './components/CountryDistribution.vue'
import PlantIdentity from '../../shared/components/PlantIdentity.vue'
import SpeciesSearch from './components/SpeciesSearch.vue'
import { useAtlas } from './composables/useAtlas'
import type { AtlasSpecies, AtlasCountry } from '../../core/types/atlas'

const route = useRoute()
const router = useRouter()

const {
  species,
  statistics,
  loading,
  error,
  selectSpecies,
  clearSpecies
} = useAtlas()

const atlasMap = ref<InstanceType<typeof AtlasMap> | null>(null)
const mapSection = ref<HTMLDivElement | null>(null)
const selectedCountry = ref<string | null>(null)

let selectionRequest = 0

function scrollToMap() {
  mapSection.value?.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  })
}

async function handleCountrySelection(country: AtlasCountry) {
  const request = ++selectionRequest

  selectedCountry.value = null

  scrollToMap()

  const success = await atlasMap.value?.focusCountry(country.code)

  if (request === selectionRequest && success) {
    selectedCountry.value = country.code
  }
}

function handleMapReset() {
  selectionRequest++
  selectedCountry.value = null
}

function handleWorldView() {
  atlasMap.value?.resetMap()
  scrollToMap()
}

watch(() => species.value?.wcvpId ?? species.value?.key, () => {
  handleMapReset()
  atlasMap.value?.resetMap()
})

function formatNumber(value: number | null | undefined) {
  return value == null
    ? '—'
    : new Intl.NumberFormat('pt-BR').format(value)
}

async function handleSelection(item: AtlasSpecies) {
  await router.replace({
    name: 'atlas',
    query: {
      ...(item.wcvpId ? { wcvpId: item.wcvpId } : { taxonKey: String(item.key) }),
      species: item.canonicalName
    }
  })
}

async function handleClear() {
  clearSpecies()

  await router.replace({
    name: 'atlas',
    query: {}
  })
}

watch(
  () => [route.query.wcvpId, route.query.taxonKey],
  ([wcvpId, taxonKey]) => {
    if (typeof wcvpId === 'string' && /^\d+$/.test(wcvpId)) {
      void selectSpecies(wcvpId)
      return
    }
    const key = Number(taxonKey)

    if (Number.isSafeInteger(key) && key > 0) {
      void selectSpecies(key)
    } else {
      clearSpecies()
    }
  },
  { immediate: true }
)
</script>

<template>
  <section class="atlas-view">
    <header class="page-heading">
      <div class="section-index">
        <span>02 / ATLAS DE BIODIVERSIDADE</span>
        <Globe :size="19" :stroke-width="1.5" />
      </div>

      <div class="heading-content">
        <h1>Geografia <em>vegetal.</em></h1>

        <p>
          Explore a distribuição geográfica das espécies
          vegetais por meio de registros científicos de biodiversidade.
        </p>
      </div>
    </header>

    <div class="atlas-workspace">
      <aside class="atlas-sidebar">
        <section class="search-panel">
          <SpeciesSearch
            :selected="species"
            @select="handleSelection"
            @clear="handleClear"
          />

          <p class="search-hint">
            Experimente girassol, costela-de-adão
            ou Zamioculcas zamiifolia.
          </p>
        </section>

        <section v-if="species" class="species-panel">
          <div class="species-panel-header">
            <span class="technical-label">Espécie selecionada</span>

            <button
              type="button"
              aria-label="Remover espécie"
              @click="handleClear"
            >
              <X :size="19" />
            </button>
          </div>

          <PlantIdentity
            :common-name="species.commonName"
            :common-names="species.commonNames"
            :scientific-name="species.canonicalName"
            :family="species.family"
          />

          <dl>
            <div>
              <dt>Gênero</dt>
              <dd>{{ species.genus || '—' }}</dd>
            </div>

            <div>
              <dt>Identificador de ocorrência</dt>
              <dd>{{ species.key ?? 'Sem correspondência' }}</dd>
            </div>
            <div v-if="species.wcvpId">
              <dt>Identificador taxonômico</dt>
              <dd>{{ species.wcvpId }}</dd>
            </div>
          </dl>

          <a
            v-if="species.key !== null"
            :href="`https://www.gbif.org/species/${species.key}`"
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar registro científico
            <ArrowUpRight :size="16" />
          </a>
        </section>

        <section v-else-if="!loading" class="instruction-panel">
          <Sprout :size="36" :stroke-width="1.2" />

          <h2>Explore uma espécie</h2>

          <p>
            Selecione uma planta para visualizar seus
            registros georreferenciados no mapa.
          </p>
        </section>

        <div v-if="loading" class="status-panel" role="status">
          <LoaderCircle :size="20" class="spinner" />
          Consultando dados de biodiversidade...
        </div>

        <div v-if="error" class="status-panel error" role="alert">
          <Info :size="19" />
          {{ error }}
        </div>

        <div class="source-panel">
          <span class="technical-label">Base científica</span>
          <strong>Registros de biodiversidade</strong>

          <p>
            Rede internacional de dados abertos
            sobre biodiversidade.
          </p>

          <a
            href="https://www.gbif.org/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Conhecer a fonte
            <ArrowUpRight :size="15" />
          </a>
        </div>
      </aside>

      <div class="atlas-content">
        <div ref="mapSection" class="map-section">
          <AtlasMap
            ref="atlasMap"
            :taxon-key="species?.key ?? null"
            @reset="handleMapReset"
          />
        </div>

        <div v-if="species && species.key === null" class="status-panel" role="status">
          <Info :size="19" />
          Perfil científico disponível. Não foi possível associar um registro georreferenciado para exibir as ocorrências no mapa.
        </div>

        <div class="atlas-statistics">
          <article>
            <div>
              <span>Ocorrências</span>
              <MapPin :size="19" :stroke-width="1.5" />
            </div>

            <strong>{{ formatNumber(statistics?.occurrences) }}</strong>
            <small>Registros georreferenciados</small>
          </article>

          <article>
            <div>
              <span>Países e territórios</span>
              <Globe :size="19" :stroke-width="1.5" />
            </div>

            <strong>{{ formatNumber(statistics?.countries) }}</strong>
            <small>Com registros associados</small>
          </article>

          <article>
            <div>
              <span>Espécies</span>
              <Sprout :size="19" :stroke-width="1.5" />
            </div>

            <strong>{{ species ? '01' : '00' }}</strong>
            <small>Em visualização</small>
          </article>
        </div>

        <CountryDistribution
          v-if="species && statistics"
          :countries="statistics.countryDistribution"
          :selected="selectedCountry"
          :total="statistics.occurrences"
          @select="handleCountrySelection"
          @reset="handleWorldView"
        />

        <BotanicalReferences
  v-if="species"
  :scientific-name="species.canonicalName"
/>

<PhenologyCalendar
          v-if="species"
          :scientific-name="species.canonicalName"
        />

<WcvpTaxonomy
  v-if="species"
  :scientific-name="species.canonicalName"
/>
<BotanicalToxicity
          v-if="species"
          :scientific-name="species.canonicalName"
        />

<BrazilianFlora
          v-if="species"
          :scientific-name="species.canonicalName"
        />

<UsdaCharacteristics v-if="species" :scientific-name="species.canonicalName" />

        <div class="scientific-note">
          <Info :size="19" :stroke-width="1.5" />

          <p>
            Os registros representam observações e coletas
            documentadas. A ausência de registros não indica
            necessariamente a ausência da espécie em uma região.
            Os números não correspondem à quantidade de plantas
            existentes na natureza.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.atlas-view {
  width: 100%;
  max-width: 1700px;
  margin: 0 auto;
  padding: 24px var(--page-padding) 48px;
}

.page-heading {
  margin-bottom: 28px;
}

.section-index {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-ink);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: .05em;
}

.heading-content {
  display: grid;
  gap: 16px;
  padding-top: 24px;

  h1 {
    font-family: var(--font-display);
    font-size: clamp(40px, 7vw, 86px);
    font-weight: 500;
    line-height: 1;
    letter-spacing: -.05em;

    em {
      font-family: var(--font-serif);
      font-weight: 400;
    }
  }

  p {
    max-width: 430px;
    color: var(--color-muted);
    font-size: 14px;
    line-height: 1.7;
  }
}

.atlas-workspace,
.atlas-sidebar,
.atlas-content {
  display: grid;
  align-content: start;
  gap: 14px;
  min-width: 0;
}

.search-panel,
.species-panel,
.instruction-panel,
.source-panel {
  display: grid;
  gap: 14px;
  padding: 18px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.search-hint {
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.6;
}

.species-panel {
  border-color: var(--color-ink);
  background: var(--color-primary);

  h2 {
    font-family: var(--font-serif);
    font-size: clamp(30px, 4vw, 42px);
    font-style: italic;
    font-weight: 400;
    line-height: 1.05;
    overflow-wrap: anywhere;
  }

  p {
    font-family: var(--font-mono);
    font-size: 12px;
  }

  dl {
    display: grid;
    gap: 12px;
    margin: 4px 0;

    > div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding-top: 10px;
      border-top: 1px solid rgb(34 37 31 / 20%);
      font-size: 12px;
    }

    dd {
      margin: 0;
      font-weight: 600;
      text-align: right;
    }
  }

  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 44px;
    padding: 10px;
    border: 1px solid var(--color-ink);
    font-size: 11px;
    font-weight: 600;
  }
}

.species-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  button {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--color-ink);
    background: transparent;
  }
}

.instruction-panel {
  display: none;

  h2 {
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 500;
  }

  p {
    color: var(--color-muted);
    font-size: 13px;
    line-height: 1.7;
  }
}

.source-panel {
  display: none;

  strong {
    font-family: var(--font-display);
    font-size: 32px;
    font-weight: 600;
  }

  p {
    color: var(--color-muted);
    font-size: 12px;
    line-height: 1.6;
  }

  a {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
  }
}

.status-panel {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--color-line);
  background: var(--color-mineral);
  font-size: 12px;
  line-height: 1.5;

  svg {
    flex-shrink: 0;
  }

  &.error {
    border-color: var(--color-terracotta);
  }
}

.atlas-statistics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border: 1px solid var(--color-line);

  article {
    display: grid;
    align-content: start;
    gap: 10px;
    min-width: 0;
    padding: 14px;
    background: var(--color-surface);

    &:first-child {
      grid-column: 1 / -1;
      background: var(--color-primary);
      border-bottom: 1px solid var(--color-line);
    }

    &:last-child {
      border-left: 1px solid var(--color-line);
    }

    > div {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-family: var(--font-mono);
      font-size: 10px;
      text-transform: uppercase;

      svg {
        flex-shrink: 0;
      }
    }

    strong {
      font-family: var(--font-display);
      font-size: clamp(27px, 4vw, 44px);
      font-weight: 500;
      line-height: 1.1;
      overflow-wrap: anywhere;
    }

    small {
      color: var(--color-muted);
      font-size: 11px;
      line-height: 1.5;
    }
  }
}

.scientific-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 0;
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.7;

  svg {
    flex-shrink: 0;
  }
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 650px) {
  .atlas-statistics {
    grid-template-columns: 1.3fr 1fr 1fr;

    article {
      padding: 20px;

      &:first-child {
        grid-column: auto;
        border-bottom: 0;
        border-right: 1px solid var(--color-line);
      }
    }
  }
}

@media (min-width: 1000px) {
  .atlas-view {
    padding-top: 40px;
    padding-bottom: 72px;
  }

  .heading-content {
    grid-template-columns: minmax(0, 1fr) 340px;
    align-items: end;
    padding-top: 34px;
  }

  .atlas-workspace {
    grid-template-columns: minmax(270px, 320px) minmax(0, 1fr);
    gap: 20px;
  }

  .instruction-panel,
  .source-panel {
    display: grid;
  }

  .search-panel,
  .species-panel,
  .instruction-panel,
  .source-panel {
    padding: 20px;
  }
}

@media (hover: hover) {
  .species-panel a:hover {
    background: var(--color-surface);
  }
}
.species-panel {
  .popular-name {
    font-family: var(--font-display);
    font-size: clamp(26px, 4vw, 36px);
    font-style: normal;
    font-weight: 600;

    &::first-letter {
      text-transform: uppercase;
    }
  }

  .scientific-species {
    font-family: var(--font-serif);
    font-size: 21px;
    font-style: italic;
  }
}
.map-section {
  min-width: 0;
  scroll-margin-top: 100px;
}
</style>
