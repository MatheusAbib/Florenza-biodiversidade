<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  nextTick,
  watch
} from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Images,
  LoaderCircle
} from '@lucide/vue'
import type { BotanicalReference } from '../../core/types/inaturalist'
import { getBotanicalReferences } from '../../core/api/inaturalistApi'

const props = defineProps<{
  scientificName: string
  comparisonImage?: string
}>()

const filmstrip = ref<HTMLDivElement | null>(null)
const loading = ref(false)
const error = ref('')
const references = ref<BotanicalReference[]>([])
const selectedIndex = ref(0)

const current = computed(
  () => references.value[selectedIndex.value]
)

let requestId = 0

async function load() {
  const id = ++requestId

  loading.value = true
  error.value = ''

  try {
    const result = await getBotanicalReferences(
      props.scientificName
    )

    if (id !== requestId) return

    references.value = result
    selectedIndex.value = 0
  } catch (cause) {
    if (id !== requestId) return

    error.value = cause instanceof Error
      ? cause.message
      : 'Não foi possível carregar as fotografias.'
  } finally {
    if (id === requestId) {
      loading.value = false
    }
  }
}


function move(direction: number) {
  const total = references.value.length

  if (!total) return

  selectedIndex.value =
    (selectedIndex.value + direction + total) % total
}

function handleImageError(event: Event) {
  const element = event.target as HTMLImageElement

  if (
    current.value &&
    element.src !== current.value.thumbnailUrl
  ) {
    element.src = current.value.thumbnailUrl
  }
}

watch(() => props.scientificName, () => {
  requestId++
  loading.value = false
  error.value = ''
  references.value = []
  selectedIndex.value = 0
  void load()
}, { immediate: true })

watch(selectedIndex, async () => {
  await nextTick()
  const strip = filmstrip.value
  const item = strip?.children[selectedIndex.value] as HTMLElement | undefined
  if (!strip || !item) return
  const delta = item.getBoundingClientRect().left - strip.getBoundingClientRect().left
  strip.scrollTo({ left: strip.scrollLeft + delta - (strip.clientWidth - item.offsetWidth) / 2, behavior: "smooth" })
})

onBeforeUnmount(() => {
  requestId++
})
</script>

<template>
  <section class="botanical-references">
    <div class="section-toggle">
      <div class="section-title">
        <Images :size="25" :stroke-width="1.4" />

        <div>
          <h2>Referências fotográficas</h2>

          <span>
            {{ comparisonImage
              ? 'Compare a sua fotografia com outros exemplares.'
              : 'Explore fotografias de observações documentadas.' }}
          </span>
        </div>
      </div>
    </div>

    <div class="reference-content">
      <div v-if="loading" class="reference-status" role="status">
        <LoaderCircle :size="22" class="spinner" />

        Consultando registros fotográficos...
      </div>

      <div v-else-if="error" class="reference-status" role="alert">
        <p>{{ error }}</p>

        <button type="button" class="retry-button" @click="load">
          Tentar novamente
        </button>
      </div>

      <p v-else-if="!current" class="reference-status">
        Nenhuma fotografia compatível foi localizada para esta espécie.
      </p>

      <template v-else>
        <div class="plate-heading">
          <i>{{ current.scientificName }}</i>

          <span>
            {{ String(selectedIndex + 1).padStart(2, '0') }}
            /
            {{ String(references.length).padStart(2, '0') }}
          </span>
        </div>

        <div
          class="comparison"
          :class="{ 'has-personal-image': comparisonImage }"
        >
          <figure v-if="comparisonImage">
            <div class="specimen-image">
              <img
                :src="comparisonImage"
                alt="Sua fotografia"
              />
            </div>

            <figcaption>Seu registro</figcaption>
          </figure>

          <figure>
            <div class="specimen-image">
              <img
                :key="current.id"
                :src="current.imageUrl"
                :alt="`Exemplar de ${current.scientificName}`"
                @error="handleImageError"
              />
            </div>

            <figcaption>
              Referência fotográfica
            </figcaption>
          </figure>
        </div>

        <div class="gallery-navigation">
          <button
            type="button"
            aria-label="Fotografia anterior"
            :disabled="references.length < 2"
            @click="move(-1)"
          >
            <ArrowLeft :size="19" />
          </button>

          <div ref="filmstrip" class="filmstrip">
            <button
              v-for="(reference, index) in references"
              :key="reference.id"
              type="button"
              :class="{ selected: index === selectedIndex }"
              :aria-label="`Selecionar fotografia ${index + 1}`"
              :aria-pressed="index === selectedIndex"
              @click="selectedIndex = index"
            >
              <img
                :src="reference.thumbnailUrl"
                alt=""
                loading="lazy"
              />
            </button>
          </div>

          <button
            type="button"
            aria-label="Próxima fotografia"
            :disabled="references.length < 2"
            @click="move(1)"
          >
            <ArrowRight :size="19" />
          </button>
        </div>

        <div class="photo-attribution">
          <div>
            <span class="technical-label">Créditos da fotografia</span>

            <p>{{ current.attribution }}</p>

            <a
              :href="current.photoUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              Licença {{ current.license }}
              <ArrowUpRight :size="13" />
            </a>
          </div>

          <a
            :href="current.observationUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="observation-link"
          >
            Ver observação
            <ArrowUpRight :size="16" />
          </a>
        </div>

        <p class="scientific-note">
          Referências provenientes de observações de nível de pesquisa
          do iNaturalist. A semelhança visual não confirma a identificação.
        </p>
      </template>
    </div>
  </section>
</template>

<style scoped lang="scss">
.botanical-references {
  min-width: 0;
  margin: 16px 0;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.section-toggle {
  width: 100%;
  min-height: 80px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  gap: 16px;
  text-align: left;
  transition: background var(--transition);
}

.section-title {
  display: flex;
  align-items: center;
  gap: 14px;

  > svg {
    flex-shrink: 0;
  }

  h2 {
    font-family: var(--font-serif);
    font-size: clamp(23px, 4vw, 31px);
    line-height: 1.1;
  }

  span {
    display: block;
    margin-top: 5px;
    color: var(--color-muted);
    font-size: 11px;
    line-height: 1.5;
  }
}

.chevron {
  flex-shrink: 0;
  transition: transform var(--transition);

  &.expanded {
    transform: rotate(180deg);
  }
}

.reference-content {
  padding: 18px;
  border-top: 1px solid var(--color-line);
}

.reference-status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  min-height: 60px;
  font-size: 13px;
  color: var(--color-muted);
  line-height: 1.7;
}

.retry-button {
  padding: 10px 14px;
  border: 1px solid var(--color-line);
  color: var(--color-ink);
}

.plate-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;

  i {
    font-family: var(--font-serif);
    font-size: 21px;
    overflow-wrap: anywhere;
  }

  span {
    flex-shrink: 0;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--color-muted);
  }
}

.comparison {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;

  &.has-personal-image {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  figure {
    margin: 0;
    min-width: 0;
    background: var(--color-canvas);
    border: 1px solid var(--color-line);
  }

  figcaption {
    padding: 10px;
    border-top: 1px solid var(--color-line);
    font-family: var(--font-mono);
    text-align: center;
    font-size: 10px;
    text-transform: uppercase;
  }
}

.specimen-image {
  aspect-ratio: 4 / 3;
  display: grid;
  place-items: center;
  padding: 6px;
  background: var(--color-mineral);

  img {
    width: 100%;
    height: 100%;
    max-height: 400px;
    object-fit: contain;
  }
}

.has-personal-image .specimen-image {
  aspect-ratio: 3 / 4;
}

.gallery-navigation {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 36px;
  align-items: center;
  gap: 8px;
  margin: 12px 0;

  > button {
    min-height: 42px;
    display: grid;
    place-items: center;
    border: 1px solid var(--color-line);
  }
}

.filmstrip {
  min-width: 0;
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding: 3px;
  scrollbar-width: thin;
  scroll-snap-type: x proximity;

  button {
    width: 58px;
    height: 58px;
    flex: 0 0 58px;
    padding: 3px;
    border: 1px solid var(--color-line);
    scroll-snap-align: start;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    &.selected {
      background: var(--color-primary);
      outline: 1px solid var(--color-ink);
      outline-offset: 0;
    }
  }
}

.photo-attribution {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 14px;
  padding: 16px 0;
  border-top: 1px solid var(--color-line);
  font-size: 11px;
  line-height: 1.6;

  p {
    margin: 5px 0;
    color: var(--color-muted);
  }

  a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

.observation-link {
  padding: 9px 12px;
  border: 1px solid var(--color-line);
}

.scientific-note {
  font-size: 11px;
  color: var(--color-muted);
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

@media (hover: hover) {
  .gallery-navigation > button:hover,
  .observation-link:hover {
    background: var(--color-mineral);
  }
}

@media (min-width: 768px) {
  .reference-content {
    padding: 24px;
  }

  .filmstrip button {
    width: 72px;
    height: 72px;
    flex-basis: 72px;
  }
}

.comparison:not(.has-personal-image) .specimen-image {
  aspect-ratio: auto;
  height: clamp(200px, 30vw, 300px);
  min-height: 0;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    min-height: 0;
    max-height: 100%;
    object-fit: contain;
  }
}

</style>
