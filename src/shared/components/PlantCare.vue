<script setup lang="ts">
import ExpandedBotanicalTraits from './ExpandedBotanicalTraits.vue'
import { ref, watch } from 'vue'
import {
  Sun,
  Droplets,
  Thermometer,
  Cloud,
  Sprout,
  Leaf,
  FlaskConical,
  Scissors,
  TriangleAlert,
  LoaderCircle,
  ArrowUpRight,
  Info,
  RefreshCw,
} from '@lucide/vue'
import { getPlantCare } from '../../core/api/plantCareApi'
import type { PlantCareProfile } from '../../core/types/plantCare'

const props = defineProps<{
  scientificName: string
}>()

const profile = ref<PlantCareProfile | null>(null)
const loading = ref(false)
const error = ref(false)

let requestId = 0

const icons = {
  light: Sun,
  humidity: Cloud,
  temperature: Thermometer,
  watering: Droplets,
  drainage: Sprout,
  ph: FlaskConical,
  growth: Leaf,
  propagation: Scissors,
  toxicity: TriangleAlert,
}

function getIcon(key: string) {
  return icons[key as keyof typeof icons] ?? Leaf
}

async function load() {
  const currentRequest = ++requestId

  profile.value = null
  error.value = false
  loading.value = true

  try {
    const result = await getPlantCare(props.scientificName)

    if (currentRequest === requestId) {
      profile.value = result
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
  <section class="care-section">
    <div class="section-heading">
      <span>05</span>
      <h4>Cuidados e cultivo</h4>
      <Sprout :size="21" :stroke-width="1.5" />
    </div>

    <div v-if="loading" class="section-status">
      <LoaderCircle :size="19" class="spinner" />
      <span>Consultando informações de cultivo...</span>
    </div>

    <div v-else-if="error" class="section-status">
      <Info :size="19" />
      <span>Não foi possível consultar os cuidados.</span>
      <button type="button" @click="load">
        <RefreshCw :size="16" />
      </button>
    </div>

    <template v-else-if="profile">
      <p class="section-description">
        Informações específicas e orientações complementares, com base nos registros disponíveis.
      </p>

      <div class="care-grid">
        <article
          v-for="attribute in profile.attributes.filter(
            item => !['toxicity', 'soil', 'fertility', 'climate'].includes(item.key) && !(item.detail?.includes('FAO EcoCrop') && ['light', 'drainage', 'temperature', 'ph'].includes(item.key))
          )"
          :key="attribute.key"
          class="care-item"
        >
          <component
            :is="getIcon(attribute.key)"
            :size="24"
            :stroke-width="1.5"
          />

          <span>{{ attribute.label }}</span>

          <strong>{{ attribute.value }}</strong>

          <small v-if="attribute.detail">
            {{ attribute.detail?.replace(/\s*·\s*(?:Plantfolio|FAO EcoCrop|WCVP(?: \/ Kew)?)/gi, '') }}
          </small>
        </article>
      </div>

      <div
        v-for="attribute in profile.attributes.filter(
          item => item.key === 'toxicity'
        )"
        :key="attribute.key"
        class="toxicity"
      >
        <TriangleAlert :size="22" :stroke-width="1.6" />

        <div>
          <strong>{{ attribute.value }}</strong>
          <p>{{ attribute.detail?.replace(/\s*·\s*(?:Plantfolio|FAO EcoCrop|WCVP(?: \/ Kew)?)/gi, '') }}</p>
        </div>
      </div>

      <p class="care-note">
        As necessidades de cultivo podem variar conforme o clima,
        o ambiente e as condições da planta.
      </p>

      <details><summary>Fontes e metodologia</summary><a
        :href="profile.sourceUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="source-link"
      >
        Plantfolio · CC BY-NC-SA 4.0
        <ArrowUpRight :size="14" />
      </a>
      <a href="https://github.com/OpenCLIM/ecocrop" target="_blank" rel="noopener noreferrer" class="source-link">FAO EcoCrop <ArrowUpRight :size="14" /></a>
      <a href="https://powo.science.kew.org/" target="_blank" rel="noopener noreferrer" class="source-link">WCVP / Kew <ArrowUpRight :size="14" /></a></details>
    </template>

    <div v-else class="section-status">
      <Info :size="19" :stroke-width="1.5" />
      <span>
        Ainda não encontramos orientações específicas de
        cultivo para esta espécie.
      </span>
    </div>
    <ExpandedBotanicalTraits :scientific-name="scientificName" group="cultivation" />
  </section>
</template>

<style scoped lang="scss">
.care-section {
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
    color: var(--color-muted);
    flex-shrink: 0;
  }
}

.section-description {
  margin: 0;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.6;
}

.care-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.care-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 7px;
  min-width: 0;
  padding: 14px 12px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  > svg {
    margin-bottom: 6px;
    color: var(--color-muted);
  }

  > span {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--color-muted);
    text-transform: uppercase;
    letter-spacing: .03em;
  }

  strong {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  small {
    font-size: 11px;
    line-height: 1.5;
    color: var(--color-muted);
  }
}

.toxicity {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--color-terracotta);
  background: color-mix(
    in srgb,
    var(--color-terracotta) 13%,
    var(--color-surface)
  );

  > svg {
    flex-shrink: 0;
  }

  strong {
    font-size: 13px;
  }

  p {
    margin: 5px 0 0;
    font-size: 12px;
    line-height: 1.6;
  }
}

.care-note {
  margin: 0;
  font-size: 11px;
  line-height: 1.6;
  color: var(--color-muted);
}

.source-link {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  font-family: var(--font-mono);
  font-size: 10px;
  line-height: 1.5;
  color: var(--color-muted);
  text-decoration: none;

  &:hover {
    color: var(--color-ink);
    text-decoration: underline;
  }

  svg {
    flex-shrink: 0;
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
  .care-section {
    padding: 24px;
  }

  .care-item {
    padding: 18px 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
