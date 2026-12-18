<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowUpRight, Sprout } from '@lucide/vue'
import { getUsdaProfile } from '../../core/api/usdaApi'
import type { UsdaProfile } from '../../core/types/usda'

const props = defineProps<{
  scientificName: string
}>()

const profile = ref<UsdaProfile | null>(null)

const translations: Record<string, string> = {
  'very high': 'Muito alta',
  'high': 'Alta',
  'medium': 'Média',
  'moderate': 'Moderada',
  'low': 'Baixa',
  'very low': 'Muito baixa',
  'none': 'Nenhuma',
  'yes': 'Sim',
  'no': 'Não',
  'rapid': 'Rápido',
  'slow': 'Lento',
  'spring': 'Primavera',
  'summer': 'Verão',
  'fall': 'Outono',
  'autumn': 'Outono',
  'winter': 'Inverno',
  'year round': 'Ano inteiro'
}

function translate(value?: string): string | null {
  if (!value) return null

  return translations[value.trim().toLowerCase()] ?? null
}

function numberValue(value?: string): number | null {
  if (!value || !value.trim()) return null

  const result = Number(value)

  return Number.isFinite(result) ? result : null
}

function format(value: number) {
  return value.toLocaleString('pt-BR', {
    maximumFractionDigits: 1
  })
}

const environmental = computed(() => {
  const traits = profile.value?.traits

  if (!traits) return []

  const temperature = numberValue(
    traits['Temperature, Minimum (°F)']
  )

  const phMinimum = numberValue(traits['pH, Minimum'])
  const phMaximum = numberValue(traits['pH, Maximum'])

  const rootDepth = numberValue(
    traits['Root Depth, Minimum (inches)']
  )

  return [
    {
      label: 'Tolerância à sombra',
      value: translate(traits['Shade Tolerance'])
    },
    {
      label: 'Tolerância à seca',
      value: translate(traits['Drought Tolerance'])
    },
    {
      label: 'Demanda de umidade',
      value: translate(traits['Moisture Use'])
    },
    {
      label: 'Exigência de fertilidade',
      value: translate(traits['Fertility Requirement'])
    },
    {
      label: 'Tolerância à salinidade',
      value: translate(traits['Salinity Tolerance'])
    },
    {
      label: 'Faixa de pH do solo',
      value: phMinimum !== null &&
             phMaximum !== null &&
             phMinimum <= phMaximum
        ? `${format(phMinimum)} – ${format(phMaximum)}`
        : null
    },
    {
      label: 'Temperatura mínima registrada',
      value: temperature !== null
        ? `${format((temperature - 32) * 5 / 9)} °C`
        : null
    },
    {
      label: 'Profundidade mínima das raízes',
      value: rootDepth !== null
        ? `${format(rootDepth * 2.54)} cm`
        : null
    }
  ].filter(item => item.value !== null)
})

const development = computed(() => {
  const traits = profile.value?.traits

  if (!traits) return []

  const height = numberValue(traits['Height, Mature (feet)'])

  return [
    {
      label: 'Altura adulta registrada',
      value: height !== null
        ? `${format(height * 0.3048)} m`
        : null
    },
    {
      label: 'Ritmo de crescimento',
      value: translate(traits['Growth Rate'])
    },
    {
      label: 'Retenção das folhas',
      value: translate(traits['Leaf Retention'])
    },
    {
      label: 'Período de crescimento',
      value: translate(traits['Active Growth Period'])
    },
    {
      label: 'Período de floração',
      value: translate(traits['Bloom Period'])
    }
  ].filter(item => item.value !== null)
})

const soils = computed(() => {
  const traits = profile.value?.traits

  if (!traits) return []

  return [
    ['Adapted to Coarse Textured Soils', 'Textura grossa'],
    ['Adapted to Medium Textured Soils', 'Textura média'],
    ['Adapted to Fine Textured Soils', 'Textura fina']
  ]
    .filter(([key]) => key && traits[key]?.toLowerCase() === 'yes')
    .map(([, label]) => label)
})

const propagation = computed(() => {
  const traits = profile.value?.traits

  if (!traits) return []

  return [
    ['Propagated by Bare Root', 'Raiz nua'],
    ['Propagated by Bulb', 'Bulbos'],
    ['Propagated by Container', 'Mudas em recipientes'],
    ['Propagated by Corm', 'Cormos'],
    ['Propagated by Cuttings', 'Estaquia'],
    ['Propagated by Seed', 'Sementes'],
    ['Propagated by Sod', 'Placas de vegetação'],
    ['Propagated by Sprigs', 'Ramos ou segmentos vegetativos'],
    ['Propagated by Tubers', 'Tubérculos']
  ]
    .filter(([key]) => key && traits[key]?.toLowerCase() === 'yes')
    .map(([, label]) => label)
})

const hasInformation = computed(() =>
  Boolean(
    environmental.value.length ||
    development.value.length ||
    soils.value.length ||
    propagation.value.length
  )
)

const sourceUrl = computed(() =>
  `https://plants.sc.egov.usda.gov/plant-profile/${encodeURIComponent(profile.value?.symbol ?? '')}/characteristics`
)

watch(
  () => props.scientificName,
  async (name, _, onCleanup) => {
    let active = true

    onCleanup(() => {
      active = false
    })

    profile.value = null

    try {
      const result = await getUsdaProfile(name)

      if (active) profile.value = result
    } catch {
      if (active) profile.value = null
    }
  },
  { immediate: true }
)
</script>

<template>
  <section
    v-if="profile && hasInformation"
    class="usda-characteristics"
  >
    <header>
      <div>
        <span class="technical-label">Morfologia vegetal</span>

        <h2>Condições de crescimento.</h2>
      </div>

      <Sprout :size="28" :stroke-width="1.3" />
    </header>

    <div v-if="environmental.length" class="trait-section">
      <h3>Requisitos ambientais</h3>

      <dl>
        <div v-for="item in environmental" :key="item.label">
          <dt>{{ item.label }}</dt>

          <dd>{{ item.value }}</dd>
        </div>
      </dl>
    </div>

    <div v-if="soils.length" class="trait-section">
      <h3>Texturas de solo compatíveis</h3>

      <ul class="trait-tags">
        <li v-for="soil in soils" :key="soil">
          {{ soil }}
        </li>
      </ul>
    </div>

    <div v-if="development.length" class="trait-section">
      <h3>Desenvolvimento</h3>

      <dl>
        <div v-for="item in development" :key="item.label">
          <dt>{{ item.label }}</dt>

          <dd>{{ item.value }}</dd>
        </div>
      </dl>
    </div>

    <div v-if="propagation.length" class="trait-section">
      <h3>Métodos de propagação registrados</h3>

      <ul class="trait-tags">
        <li v-for="method in propagation" :key="method">
          {{ method }}
        </li>
      </ul>
    </div>

    <footer>
      <p>
        Características registradas no acervo botânico.
        Tolerâncias ambientais não equivalem a condições ideais de cultivo.
        Os períodos sazonais referem-se ao contexto da fonte e podem
        variar no Brasil.
      </p>

      <a
        :href="sourceUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        Consultar características originais

        <ArrowUpRight :size="15" />
      </a>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.usda-characteristics {
  margin: 16px 0;
  min-width: 0;
  padding: clamp(18px, 3vw, 28px);
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding-bottom: 20px;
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
}

.trait-section {
  padding: 20px 0;
  border-bottom: 1px solid var(--color-line);

  h3 {
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 600;
  }

  dl {
    margin: 0;

    > div {
      display: grid;
      grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
      gap: 10px;
      padding: 12px 0;
      font-size: 12px;
      border-top: 1px solid var(--color-line);
    }
  }

  dt {
    color: var(--color-muted);
    line-height: 1.5;
  }

  dd {
    margin: 0;
    font-weight: 500;
    text-align: right;
    overflow-wrap: anywhere;
  }
}

.trait-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0;
  margin: 0;
  list-style: none;

  li {
    padding: 7px 10px;
    background: var(--color-primary);
    font-size: 11px;
    line-height: 1.5;
  }
}

footer {
  display: grid;
  gap: 12px;
  padding-top: 16px;
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.7;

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
</style>
