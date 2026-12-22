<script setup lang="ts">
import { CloudSun } from '@lucide/vue'
import ExpandedBotanicalTraits from './ExpandedBotanicalTraits.vue'
import { computed, ref, watch } from 'vue'
import { getPlantCare } from '../../core/api/plantCareApi'
import type { CareAttribute } from '../../core/types/plantCare'
import {
  Thermometer,
  CloudRain,
  FlaskConical,
  Mountain,
  Sun,
  Sprout,
  Layers,
  Leaf,
  Globe,
  LoaderCircle,
  Info,
  RefreshCw,
  } from '@lucide/vue'
import { getEnvironmentalProfile, getRelatedEnvironmentalProfiles } from '../../core/api/environmentalApi'
import type {
  EnvironmentalProfile,
  EnvironmentalRange,
} from '../../core/types/environmental'

const props = defineProps<{
  scientificName: string
}>()

const profile = ref<EnvironmentalProfile | null>(null)
const related = ref<EnvironmentalProfile[]>([])
const relatedError = ref(false)
const climate = ref<CareAttribute | undefined>()
const loading = ref(false)
const error = ref(false)

let requestId = 0

const formatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 2,
})

function formatRange(
  range: EnvironmentalRange | null,
  unit = '',
): string | null {
  if (!range) return null

  const min = formatter.format(range.min)
  const max = formatter.format(range.max)
  const value = range.min === range.max ? min : `${min}–${max}`

  return unit ? `${value} ${unit}` : value
}

const attributes = computed(() => {
  const data = profile.value

  if (!data) return []

  return [
    {
      label: 'Temperatura ideal',
      icon: Thermometer,
      value: formatRange(data.optimalTemperature, '°C'),
      detail: formatRange(data.toleratedTemperature, '°C'),
    },
    {
      label: 'Precipitação anual',
      icon: CloudRain,
      value: formatRange(data.optimalRainfall, 'mm'),
      detail: formatRange(data.toleratedRainfall, 'mm'),
    },
    {
      label: 'pH ideal do solo',
      icon: FlaskConical,
      value: formatRange(data.optimalPh),
      detail: formatRange(data.toleratedPh),
    },
    {
      label: 'Altitude máxima',
      icon: Mountain,
      value: data.maximumAltitude !== null
        ? `${formatter.format(data.maximumAltitude)} m`
        : null,
      detail: null,
    },
    {
      label: 'Luminosidade',
      icon: Sun,
      value: data.light,
      detail: null,
    },
    {
      label: 'Drenagem',
      icon: Sprout,
      value: data.drainage,
      detail: null,
    },
    {
      label: 'Fertilidade do solo',
      icon: Leaf,
      value: data.fertility,
      detail: null,
    },
    {
      label: 'Textura do solo',
      icon: Layers,
      value: data.soilTexture,
      detail: null,
    },
    {
      label: 'Ciclo de vida',
      icon: Sprout,
      value: data.lifeCycle,
      detail: null,
    },
  ].filter(item => item.value !== null)
})

async function load() {
  const currentRequest = ++requestId

  profile.value = null
  climate.value = undefined
  related.value = []
  relatedError.value = false
  error.value = false
  loading.value = true

  try {
    const [result, care] = await Promise.all([getEnvironmentalProfile(props.scientificName), getPlantCare(props.scientificName).catch(() => null)])
    if (currentRequest === requestId) climate.value = care?.attributes.find(item => item.key === 'climate')

    if (currentRequest === requestId) {
      profile.value = result
      if (!result) {
        try {
          const rows = await getRelatedEnvironmentalProfiles(props.scientificName)
          if (currentRequest === requestId) related.value = rows
        } catch {
          if (currentRequest === requestId) relatedError.value = true
        }
      }
    }
  } catch {
    if (currentRequest === requestId) {
      error.value = true
    }
  } finally {
    if (currentRequest === requestId) {
      loading.value = false
    }
  }
}

watch(() => props.scientificName, load, {
  immediate: true,
})
</script>

<template>
  <section class="environment-section">
    <div class="section-heading">
      <span>06</span>
      <h4>Condições ambientais</h4>
      <Globe :size="21" :stroke-width="1.5" />
    </div>

    <div v-if="loading" class="section-status">
      <LoaderCircle :size="19" class="spinner" />
      <span>Consultando condições ambientais...</span>
    </div>

    <div v-else-if="error" class="section-status">
      <Info :size="19" />
      <span>Não foi possível consultar os dados ambientais.</span>
      <button type="button" @click="load">
        <RefreshCw :size="16" />
      </button>
    </div>

    <template v-else-if="profile && attributes.length">
      <p class="section-description">
        Condições de clima e solo associadas ao desenvolvimento
        da espécie, conforme os registros ambientais.
      </p>

      <div class="environment-list">
        <article
          v-for="attribute in attributes"
          :key="attribute.label"
          class="environment-item"
        >
          <div class="attribute-icon">
            <component
              :is="attribute.icon"
              :size="23"
              :stroke-width="1.5"
            />
          </div>

          <div class="attribute-content">
            <span>{{ attribute.label }}</span>
            <strong>{{ attribute.value }}</strong>

            <small v-if="attribute.detail">
              Faixa de tolerância: {{ attribute.detail }}
            </small>
          </div>
        </article>
      </div>

      <p class="environment-note">
        Os valores descrevem condições gerais de desenvolvimento.
        A precipitação anual não corresponde à frequência de rega.
      </p>

      
    </template>

    <template v-else-if="related.length">
      <p class="section-description">Não há registros ambientais específicos. As informações abaixo pertencem a outras espécies do mesmo gênero e não constituem recomendações para a espécie identificada.</p>
      <div class="environment-list">
        <article v-for="item in related" :key="item.scientificName" class="environment-item">
          <div class="attribute-content">
            <strong><i>{{ item.scientificName }}</i></strong>
            <small v-if="item.optimalTemperature">Temperatura ideal: {{ formatRange(item.optimalTemperature, '°C') }}</small>
            <small v-if="item.optimalRainfall">Precipitação anual: {{ formatRange(item.optimalRainfall, 'mm') }}</small>
            <small v-if="item.optimalPh">pH ideal: {{ formatRange(item.optimalPh) }}</small>
            <small v-if="item.light">Luminosidade: {{ item.light }}</small>
            <small v-if="item.drainage">Drenagem: {{ item.drainage }}</small>
            <small v-if="item.soilTexture">Solo: {{ item.soilTexture }}</small>
            <small v-if="item.fertility">Fertilidade: {{ item.fertility }}</small>
          </div>
        </article>
      </div>
      
    </template>
    <div v-else class="section-status">
      <Info :size="19" :stroke-width="1.5" />
      <span>
        Não há dados ambientais específicos disponíveis
        para esta espécie na base consultada.
        <template v-if="relatedError"> A consulta complementar está indisponível. <button type="button" @click="load" aria-label="Tentar novamente"><RefreshCw :size="16" /></button></template>
      </span>
    </div>
    <div v-if="climate" class="environment-item climate-card">
      <div class="attribute-icon climate-icon">
        <CloudSun :size="26" :stroke-width="1.5" />
      </div>
      <div class="attribute-content">
        <span>Clima de ocorrência</span>
        <strong>{{ ({ temperate: 'Temperado', subtropical: 'Subtropical', tropical: 'Tropical' } as Record<string, string>)[climate.value.toLowerCase()] ?? climate.value }}</strong>
        <small>Distribuição natural da espécie</small>
      </div>
    </div>
    <ExpandedBotanicalTraits :scientific-name="scientificName" group="environment" />
  </section>
</template>

<style scoped lang="scss">
.environment-section {
  display: grid;
  gap: 16px;
  padding: 22px 16px;
  border-top: 1px solid var(--color-ink);
}

.section-heading {
  display: flex;
  align-items: center;
  gap: 12px;

  > span {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--color-muted);
  }

  h4 {
    flex: 1;
    margin: 0;
    font-family: var(--font-display);
    font-size: 19px;
    font-weight: 600;
  }

  > svg {
    flex-shrink: 0;
    color: var(--color-muted);
  }
}

.section-description {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-muted);
}

.environment-list {
  display: grid;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.environment-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 13px;

  &:not(:last-child) {
    border-bottom: 1px solid var(--color-line);
  }
}

.attribute-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  background: color-mix(
    in srgb,
    var(--color-accent) 25%,
    var(--color-surface)
  );
}

.attribute-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;

  > span {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--color-muted);
    text-transform: uppercase;
  }

  strong {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  small {
    font-size: 11px;
    line-height: 1.5;
    color: var(--color-muted);
  }
}

.environment-note {
  margin: 0;
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.6;
}

.source-link {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--color-muted);
  text-decoration: none;

  &:hover {
    color: var(--color-ink);
    text-decoration: underline;
  }
}

.section-status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--color-line);
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1.6;

  > svg {
    flex-shrink: 0;
  }

  span {
    flex: 1;
  }

  button {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 1px solid var(--color-line);
    background: transparent;
    cursor: pointer;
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

@media (min-width: 900px) {
  .environment-section {
    padding: 24px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}

.climate-card.environment-item {
  padding: 16px;
  gap: 16px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.climate-icon {
  width: 52px;
  height: 52px;
}

.climate-card .attribute-content {
  gap: 5px;
}

.climate-card .attribute-content strong {
  font-size: 19px;
  font-weight: 600;
}

.climate-card .attribute-content small {
  font-size: 11px;
}

@media (max-width: 420px) {
  .climate-card.environment-item {
    padding: 12px;
    gap: 12px;
  }

  .climate-icon {
    width: 44px;
    height: 44px;
  }
}

</style>
