<script setup lang="ts">
import { dailySpecimens } from './data/dailySpecimens'
import HomeInstitutional from './components/HomeInstitutional.vue'
import HomeStatistics from './components/HomeStatistics.vue'
import {
  computed,
  onMounted,
  onBeforeUnmount,
  ref
} from 'vue'
import {
  Globe,
  ScanLine,
  LibraryBig,
  Bookmark,
  ArrowUpRight,
  ArrowRight,
  Leaf,
  Star,
  Camera,
  RefreshCw
} from '@lucide/vue'
import FlorenzaLogo from '../../shared/components/FlorenzaLogo.vue'
import { getDiscoveries } from '../../core/database/discoveriesDatabase'
import { getBotanicalProfile } from '../../core/api/botanicalApi'
import type { Discovery } from '../../core/types/discovery'
import type { BotanicalProfile } from '../../core/types/botanical'

const modules = [
  {
    number: '02',
    title: 'Laboratório',
    subtitle: 'Identificação e avaliação visual',
    description: 'Identifique espécies por fotografia, compare evidências e investigue alterações visuais nas folhas.',
    path: '/laboratorio',
    icon: ScanLine,
    color: 'accent'
  },
  {
    number: '03',
    title: 'Atlas',
    subtitle: 'Acervo e distribuição vegetal',
    description: 'Explore a distribuição das espécies, a flora brasileira, os cuidados de cultivo e as informações de toxicidade disponíveis.',
    path: '/atlas',
    icon: Globe,
    color: 'primary'
  },
  {
    number: '04',
    title: 'Enciclopédia',
    subtitle: 'Conhecimento botânico',
    description: 'Explore a classificação, a anatomia e a diversidade do reino vegetal.',
    path: '/enciclopedia',
    icon: LibraryBig,
    color: 'terracotta'
  },
  {
    number: '05',
    title: 'Descobertas',
    subtitle: 'Arquivo pessoal',
    description: 'Documente suas identificações e construa sua própria coleção botânica.',
    path: '/descobertas',
    icon: Bookmark,
    color: 'mineral'
  }
]

const specimens = dailySpecimens

const topics = [
  {
    number: '01',
    title: 'Reino vegetal',
    category: 'Classificação',
    description: 'Da origem das plantas à diversidade dos grandes grupos vegetais.',
    id: 'reino-vegetal'
  },
  {
    number: '02',
    title: 'Morfologia vegetal',
    category: 'Anatomia',
    description: 'Conheça as estruturas que compõem o corpo das plantas.',
    id: 'morfologia'
  },
  {
    number: '03',
    title: 'Biomas e ecossistemas',
    category: 'Ecologia',
    description: 'Explore as relações entre a vegetação e os ambientes naturais.',
    id: 'biomas'
  }
]

const date = new Date()

const dayIndex = Math.floor(
  Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ) / 86400000
)

const specimen = specimens[dayIndex % specimens.length]!

const profile = ref<BotanicalProfile | null>(null)
const specimenLoading = ref(false)
const specimenError = ref(false)

const discoveries = ref<Discovery[]>([])
const collectionLoading = ref(true)
const collectionError = ref(false)
const latestPhoto = ref('')

let active = true

const favoriteCount = computed(() =>
  discoveries.value.filter(item => item.favorite).length
)

const speciesCount = computed(() =>
  new Set(
    discoveries.value.map(item =>
      item.scientificName.trim().toLowerCase()
    )
  ).size
)

const latestDiscovery = computed(() =>
  discoveries.value[0] ?? null
)

const formattedDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric'
}).format(date)

const specimenLink = computed(() => ({
  name: 'atlas',
  query: profile.value?.gbifKey
    ? {
        taxonKey: String(profile.value.gbifKey),
        species: specimen.scientificName
      }
    : {
        species: specimen.scientificName
      }
}))

const occurrenceCount = computed(() =>
  profile.value?.occurrenceCount != null
    ? profile.value.occurrenceCount.toLocaleString('pt-BR')
    : null
)

async function loadSpecimen() {
  if (specimenLoading.value) return

  specimenLoading.value = true
  specimenError.value = false

  try {
    const result = await getBotanicalProfile(
      specimen.scientificName
    )

    if (!active) return

    profile.value = result
    specimenError.value = !result.gbifKey
  } catch {
    if (active) specimenError.value = true
  } finally {
    if (active) specimenLoading.value = false
  }
}

async function loadCollection() {
  collectionLoading.value = true
  collectionError.value = false

  try {
    const result = await getDiscoveries()

    if (!active) return

    discoveries.value = result

    if (latestPhoto.value) {
      URL.revokeObjectURL(latestPhoto.value)
      latestPhoto.value = ''
    }

    const latest = result[0]

    if (latest?.photograph instanceof Blob) {
      latestPhoto.value = URL.createObjectURL(
        latest.photograph
      )
    }
  } catch {
    if (active) collectionError.value = true
  } finally {
    if (active) collectionLoading.value = false
  }
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(timestamp)
}

onMounted(() => {
  void loadSpecimen()
  void loadCollection()
})

onBeforeUnmount(() => {
  active = false

  if (latestPhoto.value) {
    URL.revokeObjectURL(latestPhoto.value)
  }
})
</script>

<template>
  <div class="home-view">
    <header class="home-hero">
      <div class="editorial-index">
        <span>01 / Arquivo botânico digital</span>
        <span>{{ formattedDate }}</span>
      </div>

      <div class="hero-grid">
        <div class="hero-copy">
          <div class="hero-label">
            <span class="status-dot"></span>
            <span class="technical-label">
              Plataforma de biodiversidade vegetal
            </span>
          </div>

          <h1>
            Descubra o
            <em>mundo vegetal.</em>
          </h1>

          <p>
            Identifique plantas, investigue suas características e explore
            um acervo científico dedicado à diversidade vegetal,
            da fotografia ao conhecimento botânico.
          </p>

          <div class="hero-actions">
            <RouterLink
              to="/laboratorio"
              class="action action-primary"
            >
              <ScanLine :size="21" :stroke-width="1.6" />
              Identificar planta
              <ArrowUpRight :size="18" :stroke-width="1.6" />
            </RouterLink>

            <RouterLink
              to="/atlas"
              class="action action-secondary"
            >
              <Globe :size="20" :stroke-width="1.6" />
              Explorar atlas
            </RouterLink>
          </div>

          <div class="hero-caption">
            <span>Botânica</span>
            <span>Ciência</span>
            <span>Tecnologia</span>
          </div>
        </div>

        <div class="hero-art" aria-hidden="true">
          <div class="art-index">
            <span>Prancha botânica</span>
            <span>01 — 2026</span>
          </div>

          <svg
            class="botanical-plate"
            viewBox="0 0 440 490"
            fill="none"
          >
            <g stroke="#BDBFB1" stroke-width=".8">
              <circle cx="220" cy="230" r="185" />
              <circle
                cx="220"
                cy="230"
                r="165"
                stroke-dasharray="3 5"
              />
              <path d="M220 15V465M20 230H420" />
              <path d="M35 55H55V35M385 35V55H405" />
              <path d="M35 435H55V455M385 455V435H405" />
            </g>

            <g
              stroke="#22251F"
              stroke-width="1.4"
              stroke-linejoin="round"
            >
              <path
                class="botanical-stem"
                d="M210 444Q240 280 220 66"
                stroke-width="2.8"
                pathLength="1"
              />

              <g
                v-for="i in 7"
                :key="i"
                :transform="`translate(0 ${-(i - 1) * 43})`"
              >
                <g
                  class="botanical-leaf botanical-leaf-left"
                  :style="{ '--leaf-delay': `${220 + (i - 1) * 150}ms` }"
                >
                  <path
                    :d="`M230 390 Q${80 + i * 8} 365 ${46 + i * 12} 290 Q${165 + i * 4} 300 230 390Z`"
                    :fill="i % 2 ? '#C6D875' : '#A6A2C7'"
                  />

                  <path
                    :d="`M230 390L${46 + i * 12} 290`"
                  />
                </g>

                <g
                  class="botanical-leaf botanical-leaf-right"
                  :style="{ '--leaf-delay': `${295 + (i - 1) * 150}ms` }"
                >
                  <path
                    :d="`M230 370 Q${380 - i * 7} 340 ${395 - i * 12} 267 Q${280 - i * 3} 282 230 370Z`"
                    :fill="i % 2 ? '#C6D875' : '#DAD8CB'"
                  />

                  <path
                    :d="`M230 370L${395 - i * 12} 267`"
                  />
                </g>
              </g>

              <g class="botanical-leaf botanical-leaf-top">
                <path
                  d="M220 112Q180 65 220 24Q260 65 220 112Z"
                  fill="#C6D875"
                />

                <path d="M220 24V112" />
              </g>

              <path
                class="botanical-roots"
                d="M210 444Q195 455 176 463M210 444Q223 457 242 465M210 444V470"
                pathLength="1"
              />
</g>

            <g
              font-family="monospace"
              font-size="9"
              fill="#686B60"
            >
              <text x="30" y="20">MORFOLOGIA</text>
              <text x="410" y="20" text-anchor="end">FIG. 01</text>
              <text x="30" y="485">REPRESENTAÇÃO ESQUEMÁTICA</text>
            </g>
          </svg>

          <div class="art-index">
            <span>Estrutura foliar</span>
            <span>Ilustração esquemática</span>
          </div>
        </div>
      </div>

      <div class="hero-bottom">
        <span>Observe. Investigue. Descubra.</span>
        <FlorenzaLogo :size="24" />
        <span>Florenza — Vol. 01</span>
      </div>
    </header>

    <section class="home-section">
      <header class="section-heading">
        <div>
          <span class="technical-label">
            01 / Instrumentos de exploração
          </span>
          <h2>Por onde começar?</h2>
        </div>

        <p>
          Quatro ferramentas para diferentes formas
          de investigar a natureza.
        </p>
      </header>

      <div class="module-grid">
        <RouterLink
          v-for="module in modules"
          :key="module.path"
          :to="module.path"
          class="module-card"
          :class="`module-${module.color}`"
        >
          <div class="module-top">
            <span class="technical-label">
              {{ module.number }} / {{ module.subtitle }}
            </span>
            <ArrowUpRight :size="23" :stroke-width="1.5" />
          </div>

          <component
            :is="module.icon"
            class="module-icon"
            :size="48"
            :stroke-width="1.2"
          />

          <div class="module-copy">
            <h3>{{ module.title }}</h3>
            <p>{{ module.description }}</p>
          </div>

          <div class="module-bottom">
            Explorar
            <ArrowRight :size="17" :stroke-width="1.5" />
          </div>
        </RouterLink>
      </div>
    </section>

    <HomeStatistics />

    <section class="home-section">
      <header class="section-heading">
        <div>
          <span class="technical-label">
            02 / Espécime do dia
          </span>
          <h2>Uma espécie por vez.</h2>
        </div>

        <p>
          A cada dia, uma nova oportunidade de conhecer
          a diversidade vegetal.
        </p>
      </header>

      <article class="specimen-panel">
        <header class="daily-record-header">
          <div class="daily-record-index">
            <span class="technical-label">Arquivo botânico</span>
            <strong>
              {{ String(dayIndex % specimens.length + 1).padStart(3, '0') }}
              <small>/ {{ specimens.length }}</small>
            </strong>
          </div>

          <div class="daily-record-date">
            <span class="technical-label">Catálogo vegetal</span>
            <span>{{ formattedDate }}</span>
          </div>

          <FlorenzaLogo :size="48" />
        </header>

<div class="specimen-copy">
          <div class="specimen-meta">
            <span class="family-label">
              {{ profile?.family || specimen.family }}
            </span>
            <span class="technical-label">Catálogo vegetal</span>
          </div>

          <h3>{{ profile?.commonName || specimen.commonName || specimen.scientificName }}</h3>

          <em class="scientific-name">
            {{ specimen.scientificName }}
          </em>

          <p>
            {{
              specimen.description ||
              profile?.description ||
              'Explore a classificação e os registros geográficos desta espécie no Atlas.'
            }}
          </p>

          <div class="specimen-data">
            <div>
              <span class="technical-label">Reino</span>
              <strong>Plantae</strong>
            </div>

            <div>
              <span class="technical-label">Registros de ocorrência</span>
              <strong>
                {{
                  specimenLoading
                    ? 'Consultando'
                    : occurrenceCount ?? 'Indisponível'
                }}
              </strong>
            </div>
          </div>

          <div
            v-if="specimenError"
            class="specimen-feedback"
          >
            <span>
              Dados complementares indisponíveis no momento.
            </span>

            <button
              type="button"
              @click="loadSpecimen"
            >
              <RefreshCw :size="15" />
              Tentar novamente
            </button>
          </div>

          <RouterLink
            v-if="profile?.gbifKey"
            :to="specimenLink"
            class="action action-primary"
          >
            Investigar espécie no Atlas
            <ArrowUpRight :size="19" :stroke-width="1.6" />
          </RouterLink>

          <RouterLink
            v-else
            to="/atlas"
            class="action action-secondary"
          >
            Abrir Atlas
            <ArrowUpRight :size="19" :stroke-width="1.6" />
          </RouterLink>
        </div>
      </article>
    </section>

    <HomeInstitutional variant="intelligence" />

    <section class="home-section collection-section">
      <div class="collection-main">
        <span class="technical-label">
          04 / Seu arquivo pessoal
        </span>

        <h2>Cada descoberta importa.</h2>

        <p>
          Transforme suas observações em uma coleção
          pessoal de conhecimento botânico.
        </p>

        <div class="collection-stats">
          <div>
            <Bookmark :size="22" :stroke-width="1.4" />
            <strong>
              {{ collectionLoading || collectionError ? '—' : discoveries.length }}
            </strong>
            <span>Descobertas</span>
          </div>

          <div>
            <Leaf :size="22" :stroke-width="1.4" />
            <strong>
              {{ collectionLoading || collectionError ? '—' : speciesCount }}
            </strong>
            <span>Espécies registradas</span>
          </div>

          <div>
            <Star :size="22" :stroke-width="1.4" />
            <strong>
              {{ collectionLoading || collectionError ? '—' : favoriteCount }}
            </strong>
            <span>Favoritos</span>
          </div>
        </div>

        <RouterLink
          to="/descobertas"
          class="action action-primary"
        >
          Minhas descobertas
          <ArrowUpRight :size="19" :stroke-width="1.6" />
        </RouterLink>
      </div>

      <div class="collection-preview">
        <span class="technical-label">
          Último registro
        </span>

        <div
          v-if="collectionLoading"
          class="collection-empty"
        >
          <span>Consultando sua coleção...</span>
        </div>

        <div
          v-else-if="collectionError"
          class="collection-empty"
        >
          <p>Não foi possível acessar sua coleção.</p>

          <button
            type="button"
            class="action action-primary"
            @click="loadCollection"
          >
            Tentar novamente
            <RefreshCw :size="17" />
          </button>
        </div>

        <RouterLink
          v-else-if="latestDiscovery"
          to="/descobertas"
          class="latest-card"
        >
          <div class="latest-image">
            <img
              v-if="latestPhoto"
              :src="latestPhoto"
              :alt="latestDiscovery.commonName || latestDiscovery.scientificName"
            />

            <Leaf
              v-else
              :size="64"
              :stroke-width="1"
            />
          </div>

          <div class="latest-information">
            <span class="technical-label">
              {{ formatDate(latestDiscovery.createdAt) }}
            </span>

            <h3>
              {{ latestDiscovery.commonName || latestDiscovery.scientificName }}
            </h3>

            <em>{{ latestDiscovery.scientificName }}</em>

            <div class="latest-footer">
              <span>Ver coleção</span>
              <ArrowUpRight :size="20" />
            </div>
          </div>
        </RouterLink>

        <div v-else class="collection-empty">
          <Camera :size="64" :stroke-width="1" />

          <h3>Sua primeira descoberta.</h3>

          <p>
            Fotografe uma planta, investigue sua identidade
            e registre o resultado em sua coleção.
          </p>

          <RouterLink
            to="/laboratorio"
            class="action action-primary"
          >
            Começar identificação
            <ArrowUpRight :size="17" />
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="home-section">
      <header class="section-heading">
        <div>
          <span class="technical-label">
            05 / Conhecimento botânico
          </span>
          <h2>Além da identificação.</h2>
        </div>

        <p>
          Entenda as estruturas, os processos e as relações
          que tornam possível a vida vegetal.
        </p>
      </header>

      <div class="topics-list">
        <RouterLink
          v-for="topic in topics"
          :key="topic.id"
          :to="{
            name: 'encyclopedia',
            query: { assunto: topic.id }
          }"
          class="topic-row"
        >
          <span class="topic-number">
            {{ topic.number }}
          </span>

          <div class="topic-title">
            <span class="technical-label">
              {{ topic.category }}
            </span>
            <h3>{{ topic.title }}</h3>
          </div>

          <p>{{ topic.description }}</p>

          <ArrowUpRight :size="24" :stroke-width="1.5" />
        </RouterLink>
      </div>

      <RouterLink
        to="/enciclopedia"
        class="encyclopedia-link"
      >
        Acessar enciclopédia completa
        <ArrowRight :size="19" :stroke-width="1.5" />
      </RouterLink>
    </section>

    <HomeInstitutional variant="institutional" />

    
  </div>
</template>

<style scoped lang="scss">
.home-view {
  max-width: 1800px;
  margin-inline: auto;
  padding: 24px var(--page-padding) 32px;
}

.editorial-index,
.art-index,
.hero-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
  color: var(--color-muted);
}

.editorial-index {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-ink);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
  min-height: 520px;
  border-bottom: 1px solid var(--color-ink);
}

.hero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 48px 36px 48px 0;
}

.hero-label {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 28px;
  color: var(--color-muted);
}

.status-dot {
  width: 9px;
  height: 9px;
  flex-shrink: 0;
  border: 1px solid var(--color-ink);
  border-radius: 50%;
  background: var(--color-primary);
}

.hero-copy h1 {
  font-family: var(--font-display);
  font-size: clamp(48px, 7vw, 116px);
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.075em;

  em {
    display: block;
    margin-top: 8px;
    font-family: var(--font-serif);
    font-size: 1.12em;
    font-weight: 400;
    letter-spacing: -.035em;
  }
}

.hero-copy p {
  max-width: 530px;
  margin-top: 28px;
  font-size: clamp(15px, 1.4vw, 19px);
  line-height: 1.75;
  color: var(--color-muted);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
}

.action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: fit-content;
  min-height: 48px;
  padding: 12px 18px;
  border: 1px solid var(--color-ink);
  font-size: 13px;
  font-weight: 600;
  transition: background var(--transition),
    color var(--transition);

  svg {
    flex-shrink: 0;
  }
}

.action-primary {
  background: var(--color-primary);
  color: var(--color-ink);

  &:hover {
    background: var(--color-ink);
    color: var(--color-primary);
  }
}

.action-secondary {
  background: transparent;

  &:hover {
    background: var(--color-mineral);
  }
}

.hero-caption {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 32px;

  span {
    padding: 6px 10px;
    border: 1px solid var(--color-line);
    font-family: var(--font-mono);
    font-size: 9px;
    text-transform: uppercase;
    color: var(--color-muted);
  }
}

.hero-art {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 24px;
  border-left: 1px solid var(--color-line);
  background-image:
    linear-gradient(to right, #22251f08 1px, transparent 1px),
    linear-gradient(to bottom, #22251f08 1px, transparent 1px);
  background-size: 28px 28px;
}

.botanical-plate {
  display: block;
  width: 100%;
  max-width: 480px;
  margin: 12px auto;
  transition: transform 800ms cubic-bezier(.2, .65, .3, 1);
}

.hero-bottom {
  min-height: 48px;
  border-bottom: 1px solid var(--color-line);
}

.home-section {
  margin-top: clamp(48px, 6vw, 90px);
}

.section-heading {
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

.module-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-left: 1px solid var(--color-ink);
}

.module-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-height: 300px;
  gap: 26px;
  padding: clamp(20px, 2.5vw, 36px);
  border-right: 1px solid var(--color-ink);
  border-bottom: 1px solid var(--color-ink);
  transition: background var(--transition);

  &:hover {
    background: var(--color-surface);

    .module-icon {
      transform: translateY(-5px);
    }
  }
}

.module-primary {
  background: var(--color-primary);
}

.module-accent {
  background: var(--color-accent);
}

.module-terracotta {
  background: var(--color-terracotta);
}

.module-mineral {
  background: var(--color-mineral);
}

.module-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  width: 100%;

  svg {
    flex-shrink: 0;
  }

  .technical-label {
    font-size: 10px;
  }
}

.module-icon {
  margin-top: 6px;
  transition: transform var(--transition);
}

.module-copy {
  h3 {
    font-family: var(--font-display);
    font-size: clamp(23px, 2.2vw, 32px);
    font-weight: 600;
    letter-spacing: -.05em;
  }

  p {
    margin-top: 12px;
    font-size: 13px;
    line-height: 1.7;
  }
}

.module-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid #22251f55;
  font-size: 12px;
  font-weight: 600;
}

.specimen-panel {
  display: grid;
  grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
  border: 1px solid var(--color-ink);
  border-top: 0;
}

.specimen-art {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 20px;
  padding: clamp(20px, 3vw, 40px);
  background: var(--color-mineral);
  border-right: 1px solid var(--color-ink);

  svg {
    width: 100%;
    max-width: 420px;
    margin: auto;
  }

  .technical-label {
    font-size: 9px;
  }
}

.specimen-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: clamp(24px, 4vw, 56px);
  background: var(--color-surface);

  h3 {
    margin-top: 24px;
    font-family: var(--font-display);
    font-size: clamp(32px, 4.5vw, 62px);
    font-weight: 500;
    line-height: 1.05;
    letter-spacing: -.06em;
  }

  > p {
    max-width: 620px;
    margin-top: 24px;
    font-size: 15px;
    line-height: 1.8;
    color: var(--color-muted);
  }

  > .action {
    margin-top: 24px;
  }
}

.specimen-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;

  > .technical-label {
    color: var(--color-muted);
  }
}

.family-label {
  padding: 7px 10px;
  background: var(--color-primary);
  border: 1px solid var(--color-ink);
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
}

.scientific-name {
  margin-top: 8px;
  font-family: var(--font-serif);
  font-size: clamp(25px, 3vw, 38px);
  color: var(--color-muted);
}

.specimen-data {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
  margin-top: 28px;
  border-block: 1px solid var(--color-line);

  > div {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 18px 12px 18px 0;

    &:last-child {
      padding-left: 18px;
      border-left: 1px solid var(--color-line);
    }
  }

  .technical-label {
    font-size: 9px;
    color: var(--color-muted);
  }

  strong {
    font-size: clamp(15px, 2vw, 24px);
    font-weight: 600;
    overflow-wrap: anywhere;
  }
}

.specimen-feedback {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin-top: 16px;
  font-size: 12px;
  color: var(--color-muted);

  button {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    text-decoration: underline;
  }
}

.collection-section {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
  background: var(--color-ink);
  color: var(--color-canvas);
}

.collection-main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: clamp(28px, 5vw, 64px);

  > .technical-label {
    color: var(--color-primary);
  }

  h2 {
    margin-top: 20px;
    font-family: var(--font-display);
    font-size: clamp(34px, 5vw, 72px);
    font-weight: 500;
    line-height: 1;
    letter-spacing: -.06em;
  }

  > p {
    max-width: 520px;
    margin-top: 20px;
    font-size: 14px;
    line-height: 1.8;
    color: var(--color-mineral);
  }

  > .action {
    margin-top: 28px;
  }
}

.collection-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  width: 100%;
  margin-top: 32px;
  border-block: 1px solid #eae8dc35;

  > div {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: 20px 12px;
    border-right: 1px solid #eae8dc35;

    &:first-child {
      padding-left: 0;
    }

    &:last-child {
      border-right: 0;
    }
  }

  svg {
    color: var(--color-primary);
  }

  strong {
    font-family: var(--font-display);
    font-size: clamp(30px, 4vw, 54px);
    font-weight: 500;
    line-height: 1;
  }

  span {
    font-size: 11px;
    line-height: 1.5;
    color: var(--color-mineral);
  }
}

.collection-section .action-primary:hover {
  background: var(--color-canvas);
  color: var(--color-ink);
}

.collection-preview {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 20px;
  padding: clamp(24px, 4vw, 48px);
  border-left: 1px solid #eae8dc35;

  > .technical-label {
    color: var(--color-mineral);
  }
}

.collection-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 18px;
  min-height: 260px;
  padding: 24px;
  border: 1px dashed #eae8dc55;

  > svg {
    color: var(--color-primary);
  }

  h3 {
    font-family: var(--font-serif);
    font-size: 36px;
    line-height: 1.1;
  }

  p,
  > span {
    font-size: 13px;
    line-height: 1.7;
    color: var(--color-mineral);
  }
}

.latest-card {
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  color: var(--color-ink);
}

.latest-image {
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--color-mineral);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 500ms ease;
  }
}

.latest-card:hover img {
  transform: scale(1.04);
}

.latest-information {
  padding: 22px;

  .technical-label {
    color: var(--color-muted);
  }

  h3 {
    margin-top: 12px;
    font-family: var(--font-display);
    font-size: 26px;
    font-weight: 600;
    letter-spacing: -.04em;
  }

  em {
    display: block;
    margin-top: 4px;
    font-family: var(--font-serif);
    font-size: 22px;
    color: var(--color-muted);
  }
}

.latest-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--color-line);
  font-size: 12px;
}

.topic-row {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) minmax(0, .8fr) 28px;
  align-items: center;
  gap: 24px;
  padding: 26px 16px;
  border-bottom: 1px solid var(--color-line);
  transition: background var(--transition);

  &:hover {
    background: var(--color-mineral);
  }

  > p {
    font-size: 13px;
    line-height: 1.7;
    color: var(--color-muted);
  }
}

.topic-number {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--color-muted);
}

.topic-title {
  .technical-label {
    font-size: 9px;
    color: var(--color-muted);
  }

  h3 {
    margin-top: 6px;
    font-family: var(--font-display);
    font-size: clamp(21px, 2.5vw, 32px);
    font-weight: 500;
    letter-spacing: -.045em;
  }
}

.encyclopedia-link {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
  font-size: 13px;
  font-weight: 600;

  &:hover {
    text-decoration: underline;
  }
}

@media (max-width: 1100px) {
  .module-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .hero-grid {
    min-height: 440px;
  }

  .hero-copy h1 {
    font-size: clamp(44px, 7vw, 82px);
  }

  .footer-main {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .footer-about {
    grid-column: 1 / -1;
  }
}

@media (max-width: 760px) {
  .home-view {
    padding-top: 18px;
  }

  .editorial-index,
  .hero-bottom,
  .art-index {
    font-size: 8px;
    gap: 8px;
  }

  .editorial-index span:last-child {
    text-align: right;
  }

  .hero-grid,
  .section-heading,
  .specimen-panel,
  .collection-section,
  .footer-main {
    grid-template-columns: minmax(0, 1fr);
  }

  .hero-copy {
    padding: 36px 0;
  }

  .hero-copy h1 {
    font-size: clamp(44px, 10vw, 72px);
  }

  .hero-copy p {
    margin-top: 20px;
  }

  .hero-label .technical-label {
    font-size: 9px;
  }

  .hero-art {
    padding: 18px;
    border-left: 0;
    border-top: 1px solid var(--color-line);
  }

  .botanical-plate {
    max-width: 300px;
  }

  .hero-bottom > svg {
    display: none;
  }

  .section-heading {
    gap: 14px;
    padding-bottom: 20px;
  }

  .module-card {
    min-height: 260px;
    gap: 20px;
  }

  .specimen-art {
    border-right: 0;
    border-bottom: 1px solid var(--color-ink);

    svg {
      max-width: 280px;
    }
  }

  .collection-preview {
    border-left: 0;
    border-top: 1px solid #eae8dc35;
  }

  .topic-row {
    grid-template-columns: 28px minmax(0, 1fr) 24px;
    gap: 12px;
    padding: 20px 0;

    > p {
      grid-column: 2;
      grid-row: 2;
    }

    > svg {
      grid-column: 3;
      grid-row: 1 / 3;
    }
  }

  .footer-main {
    gap: 24px;
    padding-block: 28px;
  }
}

@media (max-width: 420px) {
  .hero-actions {
    width: 100%;

    .action {
      width: 100%;
    }
  }

  .module-card {
    min-height: 250px;
    padding: 16px;
    gap: 18px;
  }

  .module-top .technical-label {
    font-size: 8px;
  }

  .module-copy {
    h3 {
      font-size: 20px;
    }

    p {
      font-size: 12px;
    }
  }

  .module-icon {
    width: 36px;
    height: 36px;
  }

  .collection-stats > div {
    padding-inline: 8px;

    span {
      font-size: 10px;
    }
  }

  .collection-empty {
    padding: 18px;
  }

  .footer-brand strong {
    font-size: 30px;
  }
}

.specimen-panel {
  grid-template-columns: minmax(0, .3fr) minmax(0, 1fr);
}

.specimen-art {
  position: relative;
  min-height: 320px;
  gap: 28px;
  background: var(--color-primary);
  padding: clamp(20px, 3vw, 36px);

  > svg {
    width: 100px;
    height: 100px;
    margin: 0;
    align-self: flex-end;
  }
}

.specimen-edition {
  display: flex;
  flex-direction: column;
  gap: 10px;

  strong {
    font-family: var(--font-display);
    font-size: clamp(64px, 8vw, 120px);
    font-weight: 500;
    letter-spacing: -.09em;
    line-height: .9;
  }
}

.specimen-art-date {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 16px;
  border-top: 1px solid #22251f55;
  font-size: 12px;
}

.specimen-copy {
  justify-content: center;
  padding: clamp(24px, 3vw, 44px);

  h3 {
    margin-top: 18px;
  }

  > p {
    margin-top: 18px;
  }

  > .action {
    background: transparent;
    color: var(--color-ink);

    &:hover {
      background: var(--color-primary);
    }
  }
}

@media (max-width: 760px) {
  .specimen-panel {
    grid-template-columns: minmax(0, 1fr);
  }

  .specimen-art {
    display: grid;
    grid-template-columns: 1fr auto;
    min-height: auto;
    gap: 20px;

    > .technical-label {
      grid-column: 1 / -1;
    }

    > svg {
      width: 80px;
      height: 80px;
      align-self: center;
    }
  }

  .specimen-edition strong {
    font-size: 72px;
  }

  .specimen-art-date {
    grid-column: 1 / -1;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}


.specimen-panel {
  display: block;
  grid-template-columns: none;
  background: var(--color-surface);
  border: 1px solid var(--color-ink);
  border-top: 0;
}

.daily-record-header {
  display: flex;
  align-items: center;
  gap: clamp(16px, 3vw, 40px);
  padding: 16px clamp(20px, 3vw, 36px);
  border-bottom: 1px solid var(--color-line);

  > svg {
    flex-shrink: 0;
  }
}

.daily-record-index {
  display: flex;
  flex-direction: column;
  gap: 4px;

  strong {
    font-family: var(--font-mono);
    font-size: 28px;
    font-weight: 500;
    letter-spacing: -.06em;
    line-height: 1;
  }

  small {
    font-size: 12px;
    color: var(--color-muted);
    letter-spacing: 0;
  }
}

.daily-record-date {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  font-size: 13px;
  text-align: right;
}

.daily-record-header .technical-label {
  color: var(--color-muted);
  font-size: 9px;
}

.specimen-copy {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(220px, .55fr);
  align-items: start;
  justify-content: initial;
  column-gap: clamp(24px, 5vw, 80px);
  row-gap: 12px;
  padding: clamp(22px, 3vw, 36px);

  > * {
    min-width: 0;
  }

  .specimen-meta,
  h3,
  .scientific-name,
  > p {
    grid-column: 1;
    margin: 0;
  }

  h3 {
    font-size: clamp(28px, 4vw, 48px);
    overflow-wrap: anywhere;
  }

  .scientific-name {
    font-size: clamp(22px, 2.5vw, 30px);
  }

  > p {
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 14px;
    line-height: 1.7;
  }

  .specimen-data {
    grid-column: 2;
    grid-row: 1 / 4;
    margin: 0;
  }

  > .action {
    grid-column: 2;
    justify-self: start;
    margin: 0;
    background: var(--color-primary);
    color: var(--color-ink);
  }
}

@media (max-width: 760px) {
  .specimen-copy {
    display: flex;
    flex-direction: column;
    gap: 12px;

    .specimen-data {
      margin-top: 8px;
    }

    > .action {
      margin-top: 8px;
    }
  }

  .daily-record-header {
    gap: 12px;

    > svg {
      width: 34px;
      height: 34px;
    }
  }

  .daily-record-date {
    font-size: 11px;
  }

  .daily-record-index strong {
    font-size: 24px;
  }
}


.botanical-stem {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: botanical-draw 900ms cubic-bezier(.22, 1, .36, 1) forwards;
}

.botanical-roots {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: botanical-draw 400ms ease-out forwards;
}

.botanical-leaf {
  opacity: 0;
  transform-box: fill-box;
  animation: botanical-grow 550ms cubic-bezier(.22, 1, .36, 1) var(--leaf-delay) both;
}

.botanical-leaf-left {
  transform-origin: 100% 100%;
  --leaf-angle: -18deg;
}

.botanical-leaf-right {
  transform-origin: 0% 100%;
  --leaf-angle: 18deg;
}

.botanical-leaf-top {
  transform-origin: 50% 100%;
  --leaf-delay: 1270ms;
  --leaf-angle: 0deg;
}

@keyframes botanical-draw {
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes botanical-grow {
  from {
    opacity: 0;
    transform: rotate(var(--leaf-angle)) scale(.05);
  }

  45% {
    opacity: 1;
  }

  80% {
    transform: rotate(0deg) scale(1.025);
  }

  to {
    opacity: 1;
    transform: rotate(0deg) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .botanical-stem,
  .botanical-roots,
  .botanical-leaf {
    animation: none;
    opacity: 1;
    stroke-dashoffset: 0;
    transform: none;
  }

  .botanical-plate {
    transition: none;
  }

  .hero-art:hover .botanical-plate {
    transform: none;
  }
}


.section-heading {
  align-items: center;

  > p {
    justify-self: end;
    text-align: right;
    max-width: 480px;
  }
}

@media (max-width: 760px) {
  .section-heading {
    align-items: start;

    > p {
      justify-self: start;
      text-align: left;
      max-width: none;
    }
  }
}

</style>
