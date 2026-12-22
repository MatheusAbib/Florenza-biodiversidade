<script setup lang="ts">
import { Layers } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { getUsdaProfile } from '../../core/api/usdaApi'
import { getExpandedUsdaProfile } from '../../core/api/usdaExpandedApi'
import type { UsdaProfile } from '../../core/types/usda'

const props = defineProps<{
  scientificName: string
  group: 'botanical' | 'environment' | 'cultivation'
}>()

const profile = ref<UsdaProfile | null>(null)
const expanded = ref<Awaited<ReturnType<typeof getExpandedUsdaProfile>>>(null)
const failed = ref(false)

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

const rows = computed(() => {
  const group = props.group
  const legacy = group === 'botanical' ? development.value : group === 'environment' ? environmental.value : []
  const items = legacy.filter(item => item.value !== null).map(item => ({ ...item, source: 'USDA NRCS' }))
  if (group === 'environment' && soils.value.length) items.push({ label: 'Texturas de solo compatíveis', value: soils.value.join(', '), source: 'USDA NRCS' })
  if (group === 'cultivation' && propagation.value.length) items.push({ label: 'Métodos de propagação registrados', value: propagation.value.join(', '), source: 'USDA NRCS' })
  const equivalents: Record<string, string> = { heightM: 'Altura adulta registrada', soilPh: 'Faixa de pH do solo', temperatureToleranceC: 'Temperatura mínima registrada', soilTexture: 'Texturas de solo compatíveis', propagationMethods: 'Métodos de propagação registrados' }
  for (const item of expanded.value?.attributes ?? []) {
    const target = item.key === 'soilTexture' ? 'environment' : item.group
    if (target !== group) continue
    const equivalent = equivalents[item.key]
    const existing = items.find(row => row.label === equivalent)
    if (existing) continue
    items.push({ label: item.label, value: item.value, source: 'USDA NRCS / EOL' })
  }
  return items
})


watch(
  () => props.scientificName,
  async (name, _, onCleanup) => {
    let active = true

    onCleanup(() => {
      active = false
    })

    profile.value = null
    expanded.value = null
    failed.value = false
    const [original, extra] = await Promise.allSettled([getUsdaProfile(name), getExpandedUsdaProfile(name)])
    if (!active) return
    if (original.status === 'fulfilled') profile.value = original.value
    if (extra.status === 'fulfilled') expanded.value = extra.value
    failed.value = original.status === 'rejected' || extra.status === 'rejected' 
  },
  { immediate: true }
)
</script>

<template>
  <section v-if="rows.length || failed" class="registered-traits" :class="{ standalone: group === 'botanical' }">
    <h4 v-if="group === 'botanical'" class="trait-heading"><span>04</span> Características botânicas</h4>
    <h5 v-else class="complementary-heading"><Layers :size="19" :stroke-width="1.5" /> Registros complementares</h5>
    <dl v-if="rows.length">
      <div v-for="item in rows" :key="item.label">
        <dt>{{ item.label }}</dt>
        <dd>{{ item.value }}</dd>
      </div>
    </dl>
    <p v-if="failed">Parte dos registros complementares está indisponível.</p>
    
  </section>
</template>

<style scoped lang="scss">
.registered-traits { display: grid; gap: 12px; min-width: 0; }
.standalone { padding: 22px 16px; border-top: 1px solid var(--color-ink); }
.trait-heading { display: flex; align-items: center; gap: 12px; margin: 0; font-family: var(--font-display); font-size: 19px; }
.trait-heading span { font-family: var(--font-mono); font-size: 11px; color: var(--color-muted); font-weight: 400; }
h5 { margin: 0; font-size: 14px; }
dl { margin: 0; border: 1px solid var(--color-line); }
dl > div { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 12px; font-size: 13px; }
dl > div + div { border-top: 1px solid var(--color-line); }
dt, small, p { color: var(--color-muted); }
dd { margin: 0; overflow-wrap: anywhere; }
small { display: block; font-size: 10px; margin-top: 4px; }
p, details { font-size: 11px; line-height: 1.6; margin: 0; }
a { display: flex; gap: 5px; align-items: center; margin-top: 8px; }
@media (max-width: 420px) { dl > div { grid-template-columns: 1fr; gap: 4px; } }
@media (min-width: 900px) { .standalone { padding: 24px; } }

.registered-traits:not(.standalone) {
  gap: 14px;
  margin-top: 20px;
}

.complementary-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
}

.complementary-heading svg {
  flex-shrink: 0;
  box-sizing: content-box;
  padding: 8px;
  border: 1px solid var(--color-line);
  background: var(--color-mineral);
}

.registered-traits:not(.standalone) dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  border: 0;
}

.registered-traits:not(.standalone) dl > div {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.registered-traits:not(.standalone) dt {
  font-size: 12px;
  line-height: 1.5;
}

.registered-traits:not(.standalone) dd {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}

.registered-traits:not(.standalone) dl > div:only-child {
  grid-column: 1 / -1;
}

@media (max-width: 600px) {
  .registered-traits:not(.standalone) dl {
    grid-template-columns: 1fr;
  }
}

</style>
