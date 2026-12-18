<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import {
  Database,
  Leaf,
  Network,
  Globe,
  MapPin,
  LibraryBig,
  RefreshCw,
  ArrowUpRight
} from '@lucide/vue'
import { florenzaRequest } from '../../../core/api/florenzaApi'

interface BotanicalStatistics {
  acceptedSpecies: number
  families: number
  brazilianSpecies: number
  distributionRecords: number
  totalRecords: number
  totalSources: number
}

const statistics = ref<BotanicalStatistics | null>(null)
const loading = ref(true)
const failed = ref(false)

const formatter = new Intl.NumberFormat('pt-BR')

const metrics = [
  {
    key: 'acceptedSpecies',
    label: 'Espécies aceitas',
    description: 'Taxonomia científica',
    icon: Leaf
  },
  {
    key: 'families',
    label: 'Famílias botânicas',
    description: 'Diversidade taxonômica',
    icon: Network
  },
  {
    key: 'brazilianSpecies',
    label: 'Registros da flora brasileira',
    description: 'Flora e Funga do Brasil',
    icon: MapPin
  },
  {
    key: 'distributionRecords',
    label: 'Registros de distribuição',
    description: 'Distribuição geográfica',
    icon: Globe
  },
  {
    key: 'totalRecords',
    label: 'Registros no acervo',
    description: 'Dados científicos integrados',
    icon: Database
  },
  {
    key: 'totalSources',
    label: 'Bases científicas',
    description: 'Fontes integradas ao banco',
    icon: LibraryBig
  }
] as const

let active = true
let controller: AbortController | null = null

function formatMetric(key: keyof BotanicalStatistics) {
  const value = statistics.value?.[key]

  return typeof value === 'number' && Number.isFinite(value)
    ? formatter.format(value)
    : '—'
}

async function loadStatistics() {
  controller?.abort()

  const request = new AbortController()
  controller = request

  loading.value = true
  failed.value = false

  try {
    const result = await florenzaRequest<BotanicalStatistics>(
      '/botany/statistics',
      {},
      request.signal
    )

    if (!active || request.signal.aborted) return

    const valid = metrics.every(metric =>
      typeof result[metric.key] === 'number' &&
      Number.isFinite(result[metric.key]) &&
      result[metric.key] >= 0
    )

    if (!valid) {
      throw new Error('Estatísticas inválidas')
    }

    statistics.value = result
  } catch {
    if (active && !request.signal.aborted) {
      failed.value = true
    }
  } finally {
    if (active && !request.signal.aborted) {
      loading.value = false
    }
  }
}

onMounted(() => {
  void loadStatistics()
})

onBeforeUnmount(() => {
  active = false
  controller?.abort()
})
</script>

<template>
  <section class="archive-section">
    <header class="archive-heading">
      <div>
        <span class="technical-label">
          Acervo / Dados científicos
        </span>

        <h2>Um mundo catalogado.</h2>
      </div>

      <p>
        Explore o acervo científico integrado do Florenza, com
        dados taxonômicos, distribuição, cultivo e toxicidade.
        A cobertura varia conforme a espécie e a fonte.
      </p>
    </header>

    <div
      class="archive-grid"
      :aria-busy="loading"
    >
      <article
        v-for="metric in metrics"
        :key="metric.key"
        class="archive-metric"
      >
        <component
          :is="metric.icon"
          :size="26"
          :stroke-width="1.4"
        />

        <strong
          :class="{ 'metric-loading': loading }"
        >
          {{ formatMetric(metric.key) }}
        </strong>

        <h3>{{ metric.label }}</h3>

        <span>{{ metric.description }}</span>
      </article>
    </div>

    <footer class="archive-footer">
      <div class="archive-status" role="status">
        <template v-if="loading">
          <RefreshCw :size="15" class="spinner" />
          Consultando o acervo científico...
        </template>

        <template v-else-if="failed">
          <span>Estatísticas indisponíveis no momento.</span>

          <button
            type="button"
            @click="loadStatistics"
          >
            <RefreshCw :size="14" />
            Tentar novamente
          </button>
        </template>

        <template v-else>
          <span class="status-dot"></span>
          Dados consultados no acervo Florenza
        </template>
      </div>

      <RouterLink to="/atlas" class="archive-link">
        Explorar acervo
        <ArrowUpRight :size="19" :stroke-width="1.5" />
      </RouterLink>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.archive-section {
  margin-top: clamp(48px, 6vw, 90px);
}

.archive-heading {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, .7fr);
  align-items: end;
  gap: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--color-ink);

  .technical-label {
    color: var(--color-muted);
  }

  h2 {
    margin-top: 12px;
    font-family: var(--font-display);
    font-size: clamp(30px, 4vw, 58px);
    font-weight: 500;
    line-height: 1.05;
    letter-spacing: -.06em;
  }

  p {
    font-size: 14px;
    line-height: 1.7;
    color: var(--color-muted);
  }
}

.archive-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-left: 1px solid var(--color-line);
}

.archive-metric {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  gap: 10px;
  padding: clamp(18px, 2.5vw, 32px);
  border-right: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
  background: var(--color-surface);

  > svg {
    margin-bottom: 8px;
    color: var(--color-muted);
  }

  strong {
    font-family: var(--font-display);
    font-size: clamp(30px, 4vw, 60px);
    font-weight: 500;
    line-height: 1;
    letter-spacing: -.06em;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }

  h3 {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
  }

  > span {
    font-size: 11px;
    line-height: 1.5;
    color: var(--color-muted);
  }

  &:first-child {
    background: var(--color-primary);
  }
}

.archive-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid var(--color-line);
}

.archive-status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 11px;
  color: var(--color-muted);

  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid var(--color-ink);
  background: var(--color-primary);
}

.archive-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

.metric-loading {
  animation: pulse 1.4s ease-in-out infinite;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes pulse {
  50% {
    opacity: .35;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 760px) {
  .archive-heading {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    padding-bottom: 20px;
  }

  .archive-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .archive-metric {
    gap: 8px;

    strong {
      font-size: clamp(24px, 5.5vw, 42px);
    }
  }
}

@media (max-width: 420px) {
  .archive-metric {
    padding: 14px;

    h3 {
      font-size: 12px;
    }

    > span {
      font-size: 10px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .metric-loading,
  .spinner {
    animation: none;
  }
}
</style>
