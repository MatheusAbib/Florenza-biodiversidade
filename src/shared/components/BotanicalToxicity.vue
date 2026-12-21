<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  ShieldAlert,
  User,
  Cat,
  Dog,
  PawPrint,
  Info,
  ArrowUpRight,
  LoaderCircle
} from '@lucide/vue'
import {
  getBackendBotanicalProfile
} from '../../core/api/backendBotanicalApi'
import type {
  BackendToxicity
} from '../../core/api/backendBotanicalApi'

const props = defineProps<{
  scientificName: string
}>()

const records = ref<BackendToxicity[]>([])
const acceptedId = ref('')
const loading = ref(false)
const failed = ref(false)
const resolved = ref(false)

const translations: Record<string, string> = {
  toxic: 'Tóxica',
  safe: 'Classificada como não tóxica',
  'non-toxic': 'Classificada como não tóxica',
  'not toxic': 'Classificada como não tóxica',
  unknown: 'Não informado',
  yes: 'Sim',
  no: 'Não',
  serious: 'Grave',
  irritant: 'Irritante',
  allergenic: 'Potencial alergênico',
  allergen: 'Potencial alergênico',
  'potentially toxic': 'Potencialmente tóxica',
  'slightly toxic': 'Levemente tóxica',
  'highly toxic': 'Altamente tóxica',
  'very toxic': 'Muito tóxica',
  poisonous: 'Venenosa',
  'not poisonous': 'Classificada como não venenosa',
  'non toxic': 'Classificada como não tóxica',
  'not-toxic': 'Classificada como não tóxica',
  'no data': 'Não informado',
  'not known': 'Desconhecido',
  'not reported': 'Não informado',
  pollen: 'Pólen',
  sap: 'Seiva',
  stem: 'Caule',
  stems: 'Caules',
  bark: 'Casca',
  bulbs: 'Bulbos',
  rhizomes: 'Rizomas',
  latex: 'Látex',
  'classificacao relativa usda': 'Classificação relativa de toxicidade',
  verified: 'Verificado pela fonte',
  consensus: 'Consenso da fonte',
  unlisted: 'Não listado',
  low: 'Baixa',
  moderate: 'Moderada',
  high: 'Alta',
  leaves: 'Folhas',
  roots: 'Raízes',
  seeds: 'Sementes',
  flowers: 'Flores',
  fruits: 'Frutos',
  'whole plant': 'Planta inteira',
  'all parts': 'Todas as partes'
}

const sources: Record<string, string> = {
  usda: 'USDA NRCS',
  efsa: 'EFSA / Compendium of Botanicals',
  sabz: 'Sabz / ASPCA',
  tppt: 'TPPT / Agroscope'
}

function translate(value: string | null | undefined): string {
  if (!value?.trim()) return 'Não informado'

  const key = value.trim().toLowerCase()

  return translations[key] ?? value
}

function status(value: string | null | undefined): string {
  const key = value?.trim().toLowerCase() ?? ''

  if ([
    'toxic',
    'yes',
    'serious',
    'high',
    'poisonous',
    'highly toxic',
    'very toxic'
  ].includes(key)) {
    return 'danger'
  }

  if ([
    'allergenic',
    'allergen',
    'irritant',
    'potentially toxic',
    'slightly toxic',
    'moderate'
  ].includes(key)) {
    return 'warning'
  }

  if ([
    'safe',
    'non-toxic',
    'non toxic',
    'not toxic',
    'not-toxic',
    'not poisonous'
  ].includes(key)) {
    return 'non-toxic'
  }

  return 'neutral'
}

function fields(record: BackendToxicity) {
  return [
    {
      label: 'Humanos',
      value: record.human_toxicity,
      icon: User
    },
    {
      label: 'Gatos',
      value: record.cat_toxicity,
      icon: Cat
    },
    {
      label: 'Cães',
      value: record.dog_toxicity,
      icon: Dog
    },
    {
      label: 'Animais em geral',
      value: record.animal_toxicity,
      icon: PawPrint
    }
  ].filter(field => !['Não informado', 'Desconhecido', 'Não listado'].includes(translate(field.value)))
}

function sourceUrl(record: BackendToxicity): string | null {
  try {
    const url = new URL(record.source_url ?? '')

    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.href
    }
  } catch {
    return null
  }

  return null
}

watch(
  () => props.scientificName,
  async (name, _, onCleanup) => {
    let active = true

    onCleanup(() => {
      active = false
    })

    records.value = []
    acceptedId.value = ''
    resolved.value = false
    failed.value = false
    loading.value = true

    try {
      const profile = await getBackendBotanicalProfile(name)

      if (!active) return

      if (profile) {
        acceptedId.value = profile.taxon.id
        records.value = profile.toxicity.items
        resolved.value = true
      }
    } catch {
      if (active) failed.value = true
    } finally {
      if (active) loading.value = false
    }
  },
  { immediate: true }
)
</script>

<template>
  <section class="botanical-toxicity">
    <header>
      <div>
        <span class="technical-label">
          Segurança biológica
        </span>

        <h2>Toxicidade e riscos biológicos.</h2>
      </div>

      <ShieldAlert :size="27" :stroke-width="1.3" />
    </header>

    <div v-if="loading" class="state-message" role="status">
      <LoaderCircle :size="18" class="spinner" />
      Consultando registros científicos.
    </div>

    <div v-else-if="failed" class="state-message">
      <Info :size="18" />
      Não foi possível consultar a base de riscos biológicos.
    </div>

    <div v-else-if="!resolved" class="state-message">
      <Info :size="18" />
      Não foi possível vincular esta espécie à base científica.
    </div>

    <div v-else-if="!records.length" class="state-message">
      <Info :size="18" />
      Nenhum registro de toxicidade ou risco biológico foi encontrado para esta espécie.
    </div>

    <div v-else class="toxicity-records">
      <p v-if="!records.some(record => fields(record).length)" class="state-message">
        Não há informações específicas de toxicidade para humanos, gatos, cães ou outros animais.
      </p>
      <article
        v-for="record in records"
        :key="`${record.source_id}-${record.external_id}`"
        class="toxicity-record"
      >
        <div class="record-heading">
          <i>{{ record.scientific_name }}</i>

          <small>
            {{
              record.taxon_id === acceptedId
                ? 'Registro vinculado à espécie'
                : 'Registro de outro táxon relacionado'
            }}
          </small>
        </div>

        <div
          v-if="record.taxon_id !== acceptedId"
          class="related-notice"
        >
          Este registro não confirma a toxicidade da espécie analisada.
        </div>

        <dl v-if="fields(record).length" class="toxicity-fields">
          <div
            v-for="field in fields(record)"
            :key="field.label"
          >
            <dt>
              <component
                :is="field.icon"
                :size="19"
                :stroke-width="1.5"
              />

              {{ field.label }}
            </dt>

            <dd :class="status(field.value)">
              {{ translate(field.value) }}
            </dd>
          </div>
        </dl>

        <p v-if="record.composition_summary" class="related-notice">
          {{ record.composition_summary.replace('criacao', 'criação').replaceAll('Nao', 'Não').replaceAll('nao', 'não').replace('seguranca', 'segurança').replace(', segundo a USDA', '') }}
        </p>

        <dl class="additional-information">
          <div v-if="record.toxic_parts">
            <dt>Partes associadas ao risco</dt>
            <dd>{{ translate(record.toxic_parts) }}</dd>
          </div>

          <div v-if="record.severity">
            <dt>Gravidade informada</dt>
            <dd>{{ translate(record.severity) }}</dd>
          </div>

          <div v-if="record.evidence">
            <dt>Evidência da fonte</dt>
            <dd>{{ translate(record.evidence) }}</dd>
          </div>
        </dl>

        <details>
          <summary>Fonte e metodologia</summary>
          <p>{{ sources[record.source_id] ?? record.source_id }}</p>
        <a
          v-if="sourceUrl(record)"
          :href="sourceUrl(record) ?? undefined"
          target="_blank"
          rel="noopener noreferrer"
          class="source-link"
        >
          Consultar fonte original
          <ArrowUpRight :size="14" />
        </a>
        </details>
      </article>
    </div>

    <footer>
      <div class="safety-note">
        <Info :size="19" :stroke-width="1.5" />

        <p>
          A ausência de registros de toxicidade não significa
          que uma planta seja segura. Estas informações não
          confirmam segurança para consumo nem substituem
          orientação médica ou veterinária.
        </p>
      </div>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.botanical-toxicity {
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

  footer {
    padding-top: 18px;
  }
}

.toxicity-records {
  display: grid;
}

.toxicity-record {
  min-width: 0;
  padding: 18px 0;
  border-bottom: 1px solid var(--color-line);
}

.record-heading {
  display: grid;
  gap: 6px;
  padding-bottom: 16px;

  span {
    font-family: var(--font-mono);
    font-size: 10px;
    text-transform: uppercase;
    color: var(--color-muted);
  }

  i {
    font-family: var(--font-serif);
    font-size: 24px;
    overflow-wrap: anywhere;
  }

  small {
    color: var(--color-muted);
    font-size: 11px;
  }
}

.toxicity-fields,
.additional-information {
  margin: 0;

  div {
    display: grid;
    grid-template-columns: minmax(100px, 1fr) minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 13px 0;
    border-top: 1px solid var(--color-line);
    font-size: 13px;
    line-height: 1.6;
  }

  dt {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--color-muted);

    svg {
      flex-shrink: 0;
    }
  }

  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .danger {
    color: #A34E39;
    font-weight: 600;
  }

  .warning {
    color: #947020;
    font-weight: 600;
  }

  .non-toxic {
    color: #52733C;
    font-weight: 600;
  }

  .neutral {
    color: var(--color-ink);
  }
}

.source-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 16px;
  font-size: 11px;
  color: var(--color-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.state-message {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 20px 0 4px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-muted);

  svg {
    flex-shrink: 0;
  }
}

.safety-note,
.related-notice {
  padding: 12px;
  background: #DFE6EB;
  border: 1px solid #829BAD;
  color: #36566D;
  font-size: 12px;
  line-height: 1.7;
}

.safety-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;

  svg {
    flex-shrink: 0;
  }

  p {
    margin: 0;
  }
}

.related-notice {
  margin-bottom: 14px;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 420px) {
  .toxicity-fields,
  .additional-information {
    div {
      grid-template-columns: 1fr;
      gap: 5px;
    }
  }
}
</style>
