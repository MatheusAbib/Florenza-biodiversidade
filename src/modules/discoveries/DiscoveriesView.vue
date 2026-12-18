<script setup lang="ts">
import HealthAssessment from '../laboratory/HealthAssessment.vue'
import BotanicalToxicity from '../../shared/components/BotanicalToxicity.vue'
import WcvpTaxonomy from '../../shared/components/WcvpTaxonomy.vue'
import UsdaCharacteristics from '../../shared/components/UsdaCharacteristics.vue'
import BotanicalReferences from '../../shared/components/BotanicalReferences.vue'
import BrazilianFlora from '../../shared/components/BrazilianFlora.vue'
import HighlightedText from '../../shared/components/HighlightedText.vue'
import {
  computed,
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'
import {
  Bookmark,
  Camera,
  Search,
  Star,
  Leaf,
  ArrowUpRight,
  ArrowDownWideNarrow,
  X,
  Trash2,
  NotebookPen,
  LoaderCircle,
  Info,
  Check,
  Sprout,
  Images,
} from '@lucide/vue'
import {
  getDiscoveries,
  deleteDiscovery,
  toggleDiscoveryFavorite,
  updateDiscoveryNotes,
} from '../../core/database/discoveriesDatabase'
import { getBotanicalProfile } from '../../core/api/botanicalApi'
import type { Discovery } from '../../core/types/discovery'
import type { BotanicalProfile } from '../../core/types/botanical'
import BotanicalDetails from '../../shared/components/BotanicalDetails.vue'
import PlantIdentity from '../../shared/components/PlantIdentity.vue'

type SortOption = 'recent' | 'oldest' | 'name' | 'confidence'
type FilterOption = 'all' | 'favorites'

const discoveries = ref<Discovery[]>([])
const imageUrls = ref<Record<string, string>>({})
const loading = ref(true)
const error = ref('')
const search = ref('')
const filter = ref<FilterOption>('all')
const sort = ref<SortOption>('recent')
const selectedId = ref<string | null>(null)
const notes = ref('')
const savingNotes = ref(false)
const notesSaved = ref(false)
const deleting = ref(false)
const confirmDelete = ref(false)
const actionError = ref('')
const botanicalProfile = ref<BotanicalProfile | null>(null)
const botanicalLoading = ref(false)
const botanicalError = ref('')
const dialog = ref<HTMLDialogElement | null>(null)

let botanicalRequest = 0
let disposed = false

const selected = computed(() =>
  discoveries.value.find(item => item.id === selectedId.value)
)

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

const notesChanged = computed(() =>
  Boolean(selected.value && notes.value.trim() !== selected.value.notes)
)

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function displayName(discovery: Discovery) {
  const name = discovery.commonName || discovery.scientificName

  return name.charAt(0).toUpperCase() + name.slice(1)
}

const filteredDiscoveries = computed(() => {
  const query = normalize(search.value)

  const items = discoveries.value.filter(item => {
    if (filter.value === 'favorites' && !item.favorite) {
      return false
    }

    const searchable = normalize([
      item.commonName,
      item.scientificName,
      item.family,
    ].filter(Boolean).join(' '))

    return !query || searchable.includes(query)
  })

  return items.sort((a, b) => {
    switch (sort.value) {
      case 'oldest':
        return a.createdAt - b.createdAt
      case 'name':
        return displayName(a).localeCompare(displayName(b), 'pt-BR')
      case 'confidence':
        return b.confidence - a.confidence
      default:
        return b.createdAt - a.createdAt
    }
  })
})

function formatCount(value: number) {
  return String(value).padStart(2, '0')
}

function formatDate(value: number) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(value)
}

function formatConfidence(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(value)
}

function releaseImages() {
  Object.values(imageUrls.value).forEach(url => {
    URL.revokeObjectURL(url)
  })

  imageUrls.value = {}
}

async function loadDiscoveries() {
  loading.value = true
  error.value = ''

  try {
    const items = await getDiscoveries()

    if (disposed) return

    releaseImages()

    imageUrls.value = Object.fromEntries(
      items.map(item => [
        item.id,
        URL.createObjectURL(item.photograph),
      ])
    )

    discoveries.value = items
  } catch {
    if (!disposed) {
      error.value = 'Não foi possível carregar suas descobertas.'
    }
  } finally {
    if (!disposed) {
      loading.value = false
    }
  }
}

async function toggleFavorite(item: Discovery) {
  actionError.value = ''

  try {
    await toggleDiscoveryFavorite(item.id)

    item.favorite = !item.favorite
    item.updatedAt = Date.now()
  } catch {
    actionError.value = 'Não foi possível atualizar o favorito.'
  }
}

async function loadBotanicalDetails() {
  const item = selected.value

  if (!item) return

  const request = ++botanicalRequest

  botanicalProfile.value = null
  botanicalError.value = ''
  botanicalLoading.value = true

  try {
    const profile = await getBotanicalProfile(item.scientificName)

    if (request === botanicalRequest) {
      botanicalProfile.value = profile
    }
  } catch {
    if (request === botanicalRequest) {
      botanicalError.value =
        'Não foi possível consultar as informações botânicas.'
    }
  } finally {
    if (request === botanicalRequest) {
      botanicalLoading.value = false
    }
  }
}

function openDiscovery(item: Discovery) {
  selectedId.value = item.id
  notes.value = item.notes
  notesSaved.value = false
  confirmDelete.value = false
  actionError.value = ''

  if (dialog.value && !dialog.value.open) {
    dialog.value.showModal()
  }

  void loadBotanicalDetails()
}

function closeDiscovery() {
  if (savingNotes.value || deleting.value) return

  if (
    notesChanged.value &&
    !window.confirm('Descartar as alterações não salvas nas anotações?')
  ) return

  dialog.value?.close()
}

function handleDialogClose() {
  botanicalRequest++
  selectedId.value = null
  botanicalProfile.value = null
  botanicalLoading.value = false
  botanicalError.value = ''
  confirmDelete.value = false
  actionError.value = ''
}

function handleDialogCancel(event: Event) {
  event.preventDefault()
  closeDiscovery()
}

function handleBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) {
    closeDiscovery()
  }
}

async function saveNotes() {
  const item = selected.value

  if (!item || savingNotes.value || !notesChanged.value) return

  const value = notes.value.trim()

  savingNotes.value = true
  notesSaved.value = false
  actionError.value = ''

  try {
    await updateDiscoveryNotes(item.id, value)

    item.notes = value
    item.updatedAt = Date.now()
    notesSaved.value = true
  } catch {
    actionError.value = 'Não foi possível salvar as anotações.'
  } finally {
    savingNotes.value = false
  }
}

async function removeDiscovery() {
  const item = selected.value

  if (!item || deleting.value) return

  deleting.value = true
  actionError.value = ''

  try {
    await deleteDiscovery(item.id)

    const url = imageUrls.value[item.id]

    if (url) {
      URL.revokeObjectURL(url)
      delete imageUrls.value[item.id]
    }

    discoveries.value = discoveries.value.filter(
      discovery => discovery.id !== item.id
    )

    dialog.value?.close()
  } catch {
    actionError.value = 'Não foi possível excluir a descoberta.'
  } finally {
    deleting.value = false
  }
}

function clearFilters() {
  search.value = ''
  filter.value = 'all'
  sort.value = 'recent'
}

watch(notes, () => {
  notesSaved.value = false
})

onMounted(loadDiscoveries)

onBeforeUnmount(() => {
  disposed = true
  botanicalRequest++
  releaseImages()
})
</script>

<template>
  <section class="discoveries-view">
    <header class="page-heading">
      <div class="section-index">
        <span>05 / ARQUIVO PESSOAL</span>
        <Bookmark :size="18" :stroke-width="1.5" />
      </div>

      <div class="heading-content">
        <div>
          <h1>Minhas <em>descobertas.</em></h1>

          <p>
            Sua coleção pessoal de espécies vegetais,
            fotografias e observações botânicas.
          </p>
        </div>

        <RouterLink
          :to="{ name: 'laboratory' }"
          class="primary-button"
        >
          <Camera :size="20" :stroke-width="1.7" />
          Nova descoberta
          <ArrowUpRight :size="17" />
        </RouterLink>
      </div>
    </header>

    <div class="collection-stats">
      <article>
        <div class="stat-label">
          <span>Registros</span>
          <Images :size="19" :stroke-width="1.5" />
        </div>
        <strong>{{ formatCount(discoveries.length) }}</strong>
        <small>Fotografias identificadas</small>
      </article>

      <article>
        <div class="stat-label">
          <span>Espécies</span>
          <Sprout :size="19" :stroke-width="1.5" />
        </div>
        <strong>{{ formatCount(speciesCount) }}</strong>
        <small>Espécies distintas</small>
      </article>

      <article>
        <div class="stat-label">
          <span>Favoritos</span>
          <Star :size="19" :stroke-width="1.5" />
        </div>
        <strong>{{ formatCount(favoriteCount) }}</strong>
        <small>Registros destacados</small>
      </article>
    </div>

    <div v-if="loading" class="empty-state" role="status">
      <LoaderCircle :size="32" class="spinner" />
      <h2>Carregando coleção</h2>
    </div>

    <div v-else-if="error" class="empty-state">
      <Info :size="36" :stroke-width="1.3" />
      <h2>{{ error }}</h2>

      <button
        type="button"
        class="secondary-button"
        @click="loadDiscoveries"
      >
        Tentar novamente
      </button>
    </div>

    <div v-else-if="!discoveries.length" class="empty-state">
      <div class="empty-illustration">
        <Leaf :size="62" :stroke-width="1" />
        <span>ACERVO / 000</span>
      </div>

      <h2>Sua coleção começa aqui.</h2>

      <p>
        Identifique uma planta no Laboratório e salve o resultado
        para adicionar sua primeira descoberta ao acervo.
      </p>

      <RouterLink
        :to="{ name: 'laboratory' }"
        class="primary-button"
      >
        <Camera :size="19" />
        Identificar uma planta
        <ArrowUpRight :size="17" />
      </RouterLink>
    </div>

    <template v-else>
      <div class="collection-toolbar">
        <div class="filter-tabs">
          <button
            type="button"
            :class="{ active: filter === 'all' }"
            :aria-pressed="filter === 'all'"
            @click="filter = 'all'"
          >
            <Images :size="17" />
            Todos
            <span>{{ discoveries.length }}</span>
          </button>

          <button
            type="button"
            :class="{ active: filter === 'favorites' }"
            :aria-pressed="filter === 'favorites'"
            @click="filter = 'favorites'"
          >
            <Star :size="17" />
            Favoritos
            <span>{{ favoriteCount }}</span>
          </button>
        </div>

        <div class="toolbar-fields">
          <div class="search-field">
            <Search :size="19" :stroke-width="1.6" />

            <input
              v-model="search"
              type="search"
              placeholder="Buscar descobertas"
              aria-label="Buscar descobertas"
            />

            <button
              v-if="search"
              type="button"
              aria-label="Limpar busca"
              @click="search = ''"
            >
              <X :size="17" />
            </button>
          </div>

          <div class="sort-field">
            <ArrowDownWideNarrow :size="18" />

            <select v-model="sort" aria-label="Ordenar descobertas">
              <option value="recent">Mais recentes</option>
              <option value="oldest">Mais antigas</option>
              <option value="name">Nome da espécie</option>
              <option value="confidence">Maior pontuação</option>
            </select>
          </div>
        </div>
      </div>

      <div class="collection-caption">
        <span>
          {{ filteredDiscoveries.length }}
          {{ filteredDiscoveries.length === 1 ? 'registro' : 'registros' }}
        </span>

        <button
          v-if="search || filter !== 'all' || sort !== 'recent'"
          type="button"
          @click="clearFilters"
        >
          Limpar filtros
          <X :size="14" />
        </button>
      </div>

      <p
        v-if="actionError && !selected"
        class="action-error"
        role="alert"
      >
        {{ actionError }}
      </p>

      <div v-if="!filteredDiscoveries.length" class="empty-state">
        <Search :size="36" :stroke-width="1.3" />
        <h2>Nenhum registro encontrado</h2>
        <p>Experimente alterar a busca ou os filtros.</p>

        <button
          type="button"
          class="secondary-button"
          @click="clearFilters"
        >
          Limpar filtros
        </button>
      </div>

      <div v-else class="collection-grid">
        <article
          v-for="item in filteredDiscoveries"
          :key="item.id"
          class="specimen-card"
        >
          <div class="specimen-image">
            <button
              type="button"
              class="image-button"
              :aria-label="`Consultar ${displayName(item)}`"
              @click="openDiscovery(item)"
            >
              <img
                :src="imageUrls[item.id]"
                :alt="`Fotografia de ${displayName(item)}`"
                loading="lazy"
              />
            </button>

            <button
              type="button"
              class="favorite-button"
              :class="{ active: item.favorite }"
              :aria-label="item.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'"
              :aria-pressed="item.favorite"
              @click="toggleFavorite(item)"
            >
              <Star :size="20" :stroke-width="1.6" />
            </button>

            <span class="image-date">
              {{ formatDate(item.createdAt) }}
            </span>
          </div>

          <div class="specimen-content">
            <span class="specimen-family">
              <HighlightedText
                :text="item.family ? `Família: ${item.family}` : 'Família não informada'"
                :query="search"
              />
            </span>

            <PlantIdentity
              :common-name="item.commonName"
              :scientific-name="item.scientificName"
              :query="search"
              compact
            />

            <div class="specimen-footer">
              <div class="specimen-score">
                <span>Pontuação</span>
                <strong>{{ item.identificationStatus === 'confirmed' ? 'Confirmada' : item.identificationStatus === 'inconclusive' ? 'Inconclusiva' : item.recognitionModel === 'bioclip' || item.recognitionModel === 'manual' ? '—' : formatConfidence(item.confidence) }}</strong>
              </div>

              <button
                type="button"
                class="open-button"
                :aria-label="`Abrir ficha de ${displayName(item)}`"
                @click="openDiscovery(item)"
              >
                <ArrowUpRight :size="22" :stroke-width="1.5" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </template>

    <footer class="privacy-note">
      <Info :size="17" :stroke-width="1.5" />

      <p>
        Sua coleção é armazenada neste dispositivo.
        A limpeza dos dados do navegador poderá remover os registros.
      </p>
    </footer>

    <dialog
      ref="dialog"
      class="discovery-dialog"
      aria-labelledby="discovery-title"
      @close="handleDialogClose"
      @cancel="handleDialogCancel"
      @click="handleBackdrop"
    >
      <div v-if="selected" class="dialog-content">
        <header class="dialog-header">
          <div>
            <span>ARQUIVO PESSOAL</span>
            <strong>Ficha da descoberta</strong>
          </div>

          <button
            type="button"
            aria-label="Fechar ficha"
            @click="closeDiscovery"
          >
            <X :size="23" />
          </button>
        </header>

        <div class="dialog-body">
          <div class="discovery-overview">
            <img
              :src="imageUrls[selected.id]"
              :alt="displayName(selected)"
              class="detail-photograph"
            />

            <div class="detail-identity">
              <div class="identity-top">
                <span>Família: {{ selected.family || "Não informada" }}</span>

                <button
                  type="button"
                  class="detail-favorite"
                  :class="{ active: selected.favorite }"
                  :aria-label="selected.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'"
                  :aria-pressed="selected.favorite"
                  @click="toggleFavorite(selected)"
                >
                  <Star :size="21" />
                </button>
              </div>

              <PlantIdentity
                title-id="discovery-title"
                :common-name="botanicalProfile?.commonName || selected.commonName"
                :scientific-name="selected.scientificName"
                :loading="botanicalLoading"
              />

              <dl class="detail-metadata">
                <div>
                  <dt>Pontuação do modelo</dt>
                  <dd>{{ selected.recognitionModel === 'bioclip' || selected.recognitionModel === 'manual' ? 'Não aplicável' : formatConfidence(selected.confidence) }}</dd>
                </div>

                <div>
                  <dt>Data do registro</dt>
                  <dd>{{ formatDate(selected.createdAt) }}</dd>
                </div>

                <div>
                  <dt>Identificação selecionada</dt>
                  <dd>{{ selected.identificationStatus === 'confirmed' ? 'Confirmada pelo usuário' : selected.identificationStatus === 'inconclusive' ? 'Inconclusiva' : selected.selectedRank + 'ª possibilidade' }}</dd>
                </div>

                <div>
                  <dt>Resolução</dt>
                  <dd>{{ selected.width }} × {{ selected.height }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <HealthAssessment v-if="selected.healthAssessment" :result="selected.healthAssessment" :original="imageUrls[selected.id] || ''" />
          <section class="notes-section">
            <div class="detail-section-heading">
              <NotebookPen :size="22" :stroke-width="1.5" />
              <h3>Anotações pessoais</h3>
            </div>

            <textarea
              v-model="notes"
              maxlength="2000"
              rows="4"
              placeholder="Registre observações sobre a planta, o local onde a encontrou ou seu desenvolvimento..."
              aria-label="Anotações pessoais"
            />

            <div class="notes-footer">
              <span>{{ notes.length }}/2000</span>

              <button
                type="button"
                class="secondary-button"
                :disabled="savingNotes || !notesChanged"
                @click="saveNotes"
              >
                <LoaderCircle
                  v-if="savingNotes"
                  :size="16"
                  class="spinner"
                />
                <Check v-else-if="notesSaved" :size="16" />

                {{
                  savingNotes
                    ? 'Salvando...'
                    : notesSaved
                      ? 'Anotações salvas'
                      : 'Salvar anotações'
                }}
              </button>
            </div>
          </section>

          <details class="predictions-section">
            <summary>Possibilidades da identificação original</summary>

            <div class="prediction-list">
              <div
                v-for="(prediction, index) in selected.predictions"
                :key="index"
                :class="{ chosen: index + 1 === selected.selectedRank }"
              >
                <span>{{ formatCount(index + 1) }}</span>

                <div>
                  <span class="prediction-name-label">Nome científico</span><strong>{{ prediction.scientificName }}</strong>
                  <small>Família: {{ prediction.family }}</small>
                  <small v-for="e in prediction.evidence" :key="e.source">{{ e.source === 'plantnet' ? 'Modelo complementar 1' : 'Modelo complementar 3' }} · {{ e.rank }}ª hipótese · {{ formatConfidence(e.score) }}</small>
                  <small v-for="e in selected.bioclip?.predictions.filter(e => e.scientificName === prediction.scientificName)" :key="e.taxonId">Modelo complementar 2 · {{ e.rank }}ª hipótese · Similaridade {{ e.similarity.toFixed(4) }}</small>
                </div>

                <strong>{{ prediction.recognitionModel === 'bioclip' || prediction.recognitionModel === 'manual' ? '—' : formatConfidence(prediction.confidence) }}</strong>

                <Check
                  v-if="index + 1 === selected.selectedRank"
                  :size="16"
                />
              </div>
            </div>
          </details>

          <BotanicalDetails
            :scientific-name="selected.scientificName"
            :profile="botanicalProfile"
            :loading="botanicalLoading"
            :error="botanicalError"
            @retry="loadBotanicalDetails"
          />

<BotanicalReferences
  v-if="selected"
  :scientific-name="selected.scientificName"
  :comparison-image="imageUrls[selected.id] || ''"
/>

<WcvpTaxonomy
  v-if="selected"
  :scientific-name="selected.scientificName"
/>
<BotanicalToxicity :scientific-name="selected.scientificName" />

<BrazilianFlora :scientific-name="selected.scientificName" />

<UsdaCharacteristics :scientific-name="selected.scientificName" />

          <section class="delete-section">
            <p class="identification-note">
              <Info :size="17" />
              A identificação foi gerada por inteligência artificial
              e não constitui confirmação científica da espécie.
            </p>

            <p v-if="actionError" class="action-error" role="alert">
              {{ actionError }}
            </p>

            <div v-if="confirmDelete" class="delete-confirmation">
              <strong>Excluir esta descoberta?</strong>

              <p>
                A fotografia, a identificação e as anotações serão
                removidas permanentemente deste dispositivo.
              </p>

              <div>
                <button
                  type="button"
                  class="secondary-button"
                  :disabled="deleting"
                  @click="confirmDelete = false"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  class="danger-button"
                  :disabled="deleting"
                  @click="removeDiscovery"
                >
                  {{ deleting ? 'Excluindo...' : 'Confirmar exclusão' }}
                </button>
              </div>
            </div>

            <button
              v-else
              type="button"
              class="delete-button"
              @click="confirmDelete = true"
            >
              <Trash2 :size="18" />
              Excluir descoberta
            </button>
          </section>
        </div>
      </div>
    </dialog>
  </section>
</template>

<style scoped lang="scss">
.discoveries-view {
  width: 100%;
  max-width: 1600px;
  margin: 0 auto;
  padding: 24px var(--page-padding) 48px;
}

.page-heading {
  margin-bottom: 26px;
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
  gap: 20px;
  padding-top: 24px;

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(38px, 7vw, 82px);
    font-weight: 500;
    line-height: 1;
    letter-spacing: -.05em;

    em {
      font-family: var(--font-serif);
      font-weight: 400;
    }
  }

  p {
    max-width: 460px;
    margin: 14px 0 0;
    color: var(--color-muted);
    font-size: 14px;
    line-height: 1.7;
  }
}

.primary-button,
.secondary-button,
.danger-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 44px;
  padding: 11px 16px;
  border: 1px solid var(--color-ink);
  color: var(--color-ink);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: background var(--transition);

  &:disabled {
    opacity: .45;
    cursor: default;
  }
}

.primary-button {
  background: var(--color-primary);
}

.secondary-button {
  background: transparent;
  border-color: var(--color-line);
}

.collection-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-bottom: 28px;
  border: 1px solid var(--color-line);

  article {
    display: grid;
    align-content: start;
    gap: 8px;
    min-width: 0;
    padding: 14px 10px;
    background: var(--color-surface);

    &:not(:last-child) {
      border-right: 1px solid var(--color-line);
    }

    &:first-child {
      background: var(--color-primary);
    }

    strong {
      font-family: var(--font-display);
      font-size: clamp(30px, 5vw, 52px);
      font-weight: 500;
      line-height: 1;
    }

    small {
      color: var(--color-muted);
      font-size: 10px;
      line-height: 1.4;
    }
  }
}

.stat-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;

  svg {
    flex-shrink: 0;
    width: 16px;
  }
}

.collection-toolbar {
  display: grid;
  gap: 12px;
}

.filter-tabs {
  display: flex;
  gap: 6px;

  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    flex: 1;
    min-height: 44px;
    padding: 8px 10px;
    border: 1px solid var(--color-line);
    background: transparent;
    font-size: 12px;
    cursor: pointer;

    span {
      color: var(--color-muted);
      font-family: var(--font-mono);
      font-size: 10px;
    }

    &.active {
      border-color: var(--color-ink);
      background: var(--color-mineral);
    }
  }
}

.toolbar-fields {
  display: grid;
  gap: 8px;
}

.search-field,
.sort-field {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 46px;
  padding: 0 12px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  > svg {
    flex-shrink: 0;
    color: var(--color-muted);
  }

  input,
  select {
    width: 100%;
    min-width: 0;
    height: 44px;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--color-ink);
    font: inherit;
    font-size: 13px;
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  &:focus-within {
    border-color: var(--color-ink);
  }

  button {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 28px;
    height: 32px;
    border: 0;
    background: transparent;
    cursor: pointer;
  }
}

.collection-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 46px;
  color: var(--color-muted);
  font-family: var(--font-mono);
  font-size: 11px;

  button {
    display: flex;
    align-items: center;
    gap: 6px;
    border: 0;
    background: transparent;
    color: var(--color-ink);
    font-size: 11px;
    cursor: pointer;
  }
}

.collection-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.specimen-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  transition: border-color var(--transition);
}

.specimen-image {
  position: relative;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  background: var(--color-mineral);
}

.image-button {
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform .4s ease;
  }
}

.favorite-button,
.detail-favorite {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;

  &.active {
    background: var(--color-primary);

    svg {
      fill: var(--color-ink);
    }
  }
}

.favorite-button {
  position: absolute;
  top: 8px;
  right: 8px;
  background: color-mix(
    in srgb,
    var(--color-surface) 85%,
    transparent
  );
  backdrop-filter: blur(10px);
}

.image-date {
  position: absolute;
  bottom: 8px;
  left: 8px;
  padding: 5px 7px;
  background: var(--color-surface);
  font-family: var(--font-mono);
  font-size: 9px;
  pointer-events: none;
}

.specimen-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  padding: 12px 10px;

  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(15px, 2.5vw, 23px);
    font-weight: 600;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
}

.specimen-family {
  color: var(--color-muted);
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}

.scientific-name {
  margin: 0;
  color: var(--color-muted);
  font-family: var(--font-serif);
  font-size: 15px;
  font-style: italic;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.specimen-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: auto;
  padding-top: 14px;
}

.specimen-score {
  display: grid;
  gap: 3px;

  span {
    color: var(--color-muted);
    font-size: 10px;
  }

  strong {
    font-family: var(--font-mono);
    font-size: 14px;
    font-weight: 500;
  }
}

.open-button {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border: 1px solid var(--color-line);
  background: transparent;
  cursor: pointer;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  min-height: 320px;
  padding: 36px 20px;
  border: 1px dashed var(--color-line);
  text-align: center;

  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(22px, 4vw, 34px);
    font-weight: 500;
  }

  p {
    max-width: 360px;
    margin: 0;
    color: var(--color-muted);
    font-size: 13px;
    line-height: 1.7;
  }
}

.empty-illustration {
  display: grid;
  place-items: center;
  gap: 12px;
  width: 128px;
  height: 128px;
  padding: 18px;
  border: 1px solid var(--color-line);
  background: var(--color-mineral);

  span {
    font-family: var(--font-mono);
    font-size: 10px;
  }
}

.privacy-note,
.identification-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.6;

  svg {
    flex-shrink: 0;
  }
}

.privacy-note {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid var(--color-line);

  p {
    margin: 0;
  }
}

.discovery-dialog {
  position: fixed;
  inset: 0;
  width: min(100% - 20px, 800px);
  max-width: none;
  max-height: 92dvh;
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-ink);
  background: var(--color-canvas);
  color: var(--color-ink);

  &::backdrop {
    background: rgb(34 37 31 / 45%);
    backdrop-filter: blur(5px);
  }
}

.dialog-content {
  display: flex;
  flex-direction: column;
  max-height: 92dvh;
}

.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  padding: 14px 16px;
  border-bottom: 1px solid var(--color-ink);
  background: var(--color-surface);

  > div {
    display: grid;
    gap: 5px;

    span {
      font-family: var(--font-mono);
      font-size: 9px;
      color: var(--color-muted);
    }

    strong {
      font-size: 15px;
      font-weight: 600;
    }
  }

  button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1px solid var(--color-line);
    background: transparent;
    cursor: pointer;
  }
}

.dialog-body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.discovery-overview {
  display: grid;
}

.detail-photograph {
  display: block;
  width: 100%;
  height: 260px;
  object-fit: contain;
  background: var(--color-mineral);
}

.detail-identity {
  min-width: 0;
  padding: 20px 16px;
  background: var(--color-primary);

  h2 {
    margin: 12px 0 6px;
    font-family: var(--font-display);
    font-size: clamp(27px, 5vw, 40px);
    font-weight: 600;
    line-height: 1.1;
    overflow-wrap: anywhere;
  }

  .scientific-name {
    color: var(--color-ink);
    font-size: 19px;
  }
}

.identity-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  > span {
    font-family: var(--font-mono);
    font-size: 11px;
    text-transform: uppercase;
  }
}

.detail-metadata {
  display: grid;
  gap: 12px;
  margin: 22px 0 0;

  > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-top: 10px;
    border-top: 1px solid rgb(34 37 31 / 20%);
  }

  dt {
    font-size: 11px;
  }

  dd {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 11px;
    text-align: right;
  }
}

.notes-section,
.predictions-section,
.delete-section {
  padding: 20px 16px;
  border-top: 1px solid var(--color-ink);
}

.detail-section-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;

  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 19px;
    font-weight: 600;
  }
}

.notes-section textarea {
  display: block;
  width: 100%;
  min-height: 110px;
  padding: 12px;
  resize: vertical;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-ink);
  font: inherit;
  font-size: 13px;
  line-height: 1.7;

  &:focus {
    outline: 1px solid var(--color-ink);
  }
}

.notes-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;

  > span {
    color: var(--color-muted);
    font-family: var(--font-mono);
    font-size: 10px;
  }
}

.predictions-section summary {
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.prediction-list {
  display: grid;
  gap: 6px;
  margin-top: 16px;

  > div {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px;
    border: 1px solid var(--color-line);
    font-size: 11px;

    &.chosen {
      background: color-mix(
        in srgb,
        var(--color-primary) 40%,
        var(--color-surface)
      );
    }

    > div {
      display: grid;
      flex: 1;
      min-width: 0;
      gap: 4px;
      overflow-wrap: anywhere;
    }

    small {
      color: var(--color-muted);
    }

    > span,
    > strong {
      font-family: var(--font-mono);
    }
  }
}

.delete-section {
  display: grid;
  gap: 16px;
}

.identification-note {
  margin: 0;
}

.delete-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  border: 1px solid var(--color-terracotta);
  background: transparent;
  color: var(--color-ink);
  font-size: 13px;
  cursor: pointer;
}

.delete-confirmation {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--color-terracotta);
  background: color-mix(
    in srgb,
    var(--color-terracotta) 12%,
    var(--color-surface)
  );

  p {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
  }

  > div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    button {
      flex: 1;
    }
  }
}

.danger-button {
  background: var(--color-terracotta);
}

.action-error {
  margin: 0;
  padding: 12px;
  border: 1px solid var(--color-terracotta);
  font-size: 12px;
  line-height: 1.6;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

button:focus-visible,
a:focus-visible,
summary:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 2px;
}

@media (min-width: 600px) {
  .toolbar-fields {
    grid-template-columns: minmax(0, 1fr) 190px;
  }

  .collection-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }

  .collection-stats article {
    padding: 20px;
  }

  .specimen-content {
    padding: 16px;
  }

  .discovery-overview {
    grid-template-columns: 1fr 1fr;
  }

  .detail-photograph {
    height: 100%;
    min-height: 320px;
  }

  .detail-identity {
    padding: 24px;
  }
}

@media (min-width: 900px) {
  .discoveries-view {
    padding-top: 40px;
    padding-bottom: 72px;
  }

  .heading-content {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    padding-top: 34px;
  }

  .collection-toolbar {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
  }

  .filter-tabs button {
    padding-inline: 16px;
  }

  .collection-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }

  .collection-stats article {
    padding: 24px;
  }

  .stat-label {
    font-size: 11px;

    svg {
      width: 19px;
    }
  }

  .specimen-image {
    aspect-ratio: 4 / 3;
  }

  .notes-section,
  .predictions-section,
  .delete-section {
    padding: 24px;
  }
}

@media (max-width: 350px) {
  .collection-grid {
    grid-template-columns: 1fr;
  }

  .stat-label svg {
    display: none;
  }
}

@media (hover: hover) {
  .specimen-card:hover {
    border-color: var(--color-ink);
  }

  .image-button:hover img {
    transform: scale(1.04);
  }

  .primary-button:hover {
    background: var(--color-accent);
  }

  .secondary-button:hover:not(:disabled),
  .open-button:hover,
  .filter-tabs button:not(.active):hover {
    background: var(--color-mineral);
  }

  .delete-button:hover {
    background: color-mix(
      in srgb,
      var(--color-terracotta) 20%,
      transparent
    );
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }

  .image-button img {
    transition: none;
  }
}
.prediction-name-label {
  font-family: var(--font-mono);
  font-size: 8px;
  font-weight: 500;
  letter-spacing: .04em;
  text-transform: uppercase;
  color: var(--color-muted);
}
</style>
