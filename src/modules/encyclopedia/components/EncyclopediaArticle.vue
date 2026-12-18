<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Search,
  X
} from '@lucide/vue'
import { articles, references } from '../data/articles'
import HighlightedText from '../../../shared/components/HighlightedText.vue'
import PlantKingdom from './PlantKingdom.vue'
import ScientificFigure from './ScientificFigure.vue'
import { chapterFigures } from '../illustrations/figures'

const props = defineProps<{
  topic: string
}>()

const selected = ref(0)
const query = ref('')
const reader = ref<HTMLElement | null>(null)

function normalize(value: string) {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const chapters = computed(() =>
  (articles[props.topic] ?? '')
    .trim()
    .split(/^# /m)
    .filter(Boolean)
    .map((chapter, index) => {
      const lines = chapter.trim().split('\n')
      const title = lines.shift() ?? ''

      return {
        index,
        title,
        blocks: lines.join('\n')
          .trim()
          .split(/\n\s*\n/)
          .filter(Boolean)
          .map(block => ({
            heading: block.startsWith('## '),
            text: block.replace(/^## /, '').trim()
          }))
      }
    })
)

const filtered = computed(() => {
  const term = normalize(query.value)

  return chapters.value.filter(chapter =>
    normalize([
      chapter.title,
      ...chapter.blocks.map(block => block.text)
    ].join(' ')).includes(term)
  )
})

const current = computed(() => chapters.value[selected.value])

const sources = computed(() => references[props.topic] ?? [])

const activeFigures = computed(() =>
  chapterFigures[props.topic]?.[selected.value] ?? []
)

async function selectChapter(index: number, scroll = true) {
  if (index < 0 || index >= chapters.value.length) return

  selected.value = index

  if (scroll) {
    await nextTick()
    reader.value?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }
}

watch(() => props.topic, () => {
  selected.value = 0
  query.value = ''
})

watch(query, () => {
  if (
    query.value.trim() &&
    filtered.value.length &&
    !filtered.value.some(chapter => chapter.index === selected.value)
  ) {
    selected.value = filtered.value[0]!.index
  }
})
</script>

<template>
  <div class="article-layout">
    <aside class="article-sidebar">
      <header>
        <BookOpen :size="21" :stroke-width="1.5" />
        <h2>Sumário</h2>
        <span>{{ chapters.length }}</span>
      </header>

      <div class="article-search">
        <Search :size="17" />

        <input
          v-model="query"
          type="search"
          placeholder="Pesquisar no conteúdo..."
          aria-label="Pesquisar no conteúdo"
        />

        <button
          v-if="query"
          type="button"
          aria-label="Limpar pesquisa"
          @click="query = ''"
        >
          <X :size="16" />
        </button>
      </div>

      <nav class="chapter-list" aria-label="Capítulos">
        <button
          v-for="chapter in filtered"
          :key="chapter.index"
          type="button"
          :class="{ active: selected === chapter.index }"
          :aria-current="selected === chapter.index ? 'step' : undefined"
          @click="selectChapter(chapter.index)"
        >
          <span>{{ String(chapter.index + 1).padStart(2, '0') }}</span>

          <strong>
            <HighlightedText
              :text="chapter.title"
              :query="query"
            />
          </strong>
        </button>

        <p v-if="!filtered.length" class="empty-search">
          Nenhum capítulo encontrado.
        </p>
      </nav>

      <select
        class="mobile-chapters"
        :value="selected"
        aria-label="Selecionar capítulo"
        @change="selectChapter(Number(($event.target as HTMLSelectElement).value))"
      >
        <option
          v-for="chapter in chapters"
          :key="chapter.index"
          :value="chapter.index"
        >
          {{ chapter.index + 1 }}. {{ chapter.title }}
        </option>
      </select>

      <div class="chapter-position">
        <div>
          <span>Posição no conteúdo</span>
          <strong>{{ selected + 1 }}/{{ chapters.length }}</strong>
        </div>

        <div class="position-track">
          <span
            :style="{
              width: `${(selected + 1) / chapters.length * 100}%`
            }"
          />
        </div>
      </div>
    </aside>

    <div ref="reader" class="article-main">
      <article v-if="current" class="reading-panel">
        <header class="reading-header">
          <span class="technical-label">
            Capítulo {{ String(selected + 1).padStart(2, '0') }}
            / {{ String(chapters.length).padStart(2, '0') }}
          </span>

          <h2>
            <HighlightedText
              :text="current.title"
              :query="query"
            />
          </h2>
        </header>

        <div class="reading-content">
          <template
            v-for="(block, index) in current.blocks"
            :key="index"
          >
            <h3 v-if="block.heading">
              <HighlightedText
                :text="block.text"
                :query="query"
              />
            </h3>

            <p v-else>
              <HighlightedText
                :text="block.text"
                :query="query"
              />
            </p>

            <template v-if="index === 0">
              <ScientificFigure
                v-for="(figureId, figureIndex) in activeFigures"
                :key="figureId"
                :figure-id="figureId"
                :number="`${String(selected + 1).padStart(2, '0')}.${String(figureIndex + 1).padStart(2, '0')}`"
              />
            </template>
          </template>
        </div>

        <footer class="chapter-navigation">
          <button
            type="button"
            :disabled="selected === 0"
            @click="selectChapter(selected - 1)"
          >
            <ArrowLeft :size="19" />

            <span>
              <small>Capítulo anterior</small>
              <strong>
                {{ chapters[selected - 1]?.title ?? 'Início' }}
              </strong>
            </span>
          </button>

          <button
            type="button"
            :disabled="selected === chapters.length - 1"
            @click="selectChapter(selected + 1)"
          >
            <span>
              <small>Próximo capítulo</small>
              <strong>
                {{ chapters[selected + 1]?.title ?? 'Fim do conteúdo' }}
              </strong>
            </span>

            <ArrowRight :size="19" />
          </button>
        </footer>
      </article>

      <details
        v-if="topic === 'reino-vegetal'"
        class="interactive-section"
      >
        <summary>
          <BookOpen :size="20" />
          Recursos interativos e comparação dos grupos vegetais
        </summary>

        <div class="interactive-content">
          <PlantKingdom />
        </div>
      </details>

      <section class="article-references">
        <h3>Referências para aprofundamento</h3>

        <a
          v-for="source in sources"
          :key="source.url"
          :href="source.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ source.name }}
          <ArrowUpRight :size="17" />
        </a>

        <p>
          Conteúdo educativo introdutório, organizado para consulta
          e estudo. Consulte as referências especializadas para
          aprofundamento e atualização científica.
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
.article-layout {
  display: grid;
  align-items: start;
  gap: 20px;
  min-width: 0;
}

.article-sidebar {
  display: grid;
  min-width: 0;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  > header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 16px;
    border-bottom: 1px solid var(--color-line);

    h2 {
      flex: 1;
      font-family: var(--font-display);
      font-size: 20px;
    }

    > span {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--color-muted);
    }
  }
}

.article-search {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 12px;
  padding: 0 10px;
  border: 1px solid var(--color-line);

  input {
    width: 100%;
    min-width: 0;
    height: 42px;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 12px;
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  button {
    display: grid;
    place-items: center;
    padding: 4px;
    border: 0;
    background: transparent;
  }

  &:focus-within {
    border-color: var(--color-ink);
  }
}

.chapter-list {
  display: grid;
  max-height: 300px;
  overflow-y: auto;
  scrollbar-width: thin;

  button {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-height: 48px;
    padding: 13px 16px;
    border: 0;
    border-top: 1px solid var(--color-line);
    background: transparent;
    color: var(--color-ink);
    text-align: left;

    > span {
      padding-top: 2px;
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--color-muted);
    }

    strong {
      font-size: 12px;
      font-weight: 500;
      line-height: 1.5;
    }

    &.active {
      background: var(--color-primary);

      strong {
        font-weight: 700;
      }
    }
  }
}

.empty-search {
  padding: 16px;
  font-size: 12px;
  color: var(--color-muted);
}

.mobile-chapters {
  min-width: 0;
  width: calc(100% - 24px);
  min-height: 44px;
  margin: 0 12px 12px;
  padding: 8px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: 13px;
}

.chapter-position {
  display: grid;
  gap: 10px;
  padding: 16px;
  border-top: 1px solid var(--color-line);

  > div:first-child {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
  }
}

.position-track {
  height: 4px;
  background: var(--color-mineral);

  span {
    display: block;
    height: 100%;
    background: #426b32;
    transition: width var(--transition);
  }
}

.article-main {
  display: grid;
  gap: 24px;
  min-width: 0;
  scroll-margin-top: 140px;
}

.reading-panel {
  min-width: 0;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.reading-header {
  display: grid;
  gap: 14px;
  padding: clamp(24px, 4vw, 48px);
  border-bottom: 1px solid var(--color-line);

  h2 {
    font-family: var(--font-display);
    font-size: clamp(28px, 4vw, 48px);
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -.045em;
    overflow-wrap: anywhere;
  }
}

.reading-content {
  max-width: 920px;
  margin-inline: auto;
  padding: clamp(24px, 4vw, 48px);

  p {
    margin: 0 0 22px;
    font-size: clamp(15px, 1.3vw, 17px);
    line-height: 1.9;
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 34px 0 14px;
    font-family: var(--font-display);
    font-size: clamp(21px, 2.5vw, 28px);
    line-height: 1.3;
    letter-spacing: -.025em;
  }

  > :last-child {
    margin-bottom: 0;
  }
}

.chapter-navigation {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid var(--color-line);

  button {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: 90px;
    padding: 16px;
    border: 0;
    background: transparent;
    color: var(--color-ink);
    text-align: left;

    &:last-child {
      justify-content: flex-end;
      border-left: 1px solid var(--color-line);
      text-align: right;
    }

    svg {
      flex-shrink: 0;
    }

    span {
      display: grid;
      gap: 6px;
      min-width: 0;
    }

    small {
      color: var(--color-muted);
      font-size: 10px;
    }

    strong {
      font-size: 12px;
      font-weight: 600;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
  }
}

.interactive-section {
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  summary {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 20px;
    cursor: pointer;
    font-weight: 600;
    font-size: 14px;

    svg {
      flex-shrink: 0;
    }
  }
}

.interactive-content {
  padding: clamp(12px, 2vw, 24px);
  border-top: 1px solid var(--color-line);
}

.article-references {
  display: grid;
  gap: 12px;
  padding: 24px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  h3 {
    font-family: var(--font-display);
    font-size: 21px;
  }

  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px;
    border: 1px solid var(--color-line);
    font-size: 13px;
  }

  p {
    color: var(--color-muted);
    font-size: 11px;
    line-height: 1.7;
  }
}

@media (min-width: 1000px) {
  .article-layout {
    grid-template-columns: 280px minmax(0, 1fr);
  }

  .article-sidebar {
    position: sticky;
    top: 140px;
  }

  .chapter-list {
    max-height: calc(100dvh - 360px);
  }

  .mobile-chapters {
    display: none;
  }
}

@media (max-width: 999px) {
  .chapter-list {
    display: none;
  }

  .article-sidebar:focus-within .chapter-list {
    display: grid;
  }

  .article-search input {
    font-size: 16px;
  }
}

@media (hover: hover) {
  .chapter-list button:not(.active):hover,
  .chapter-navigation button:not(:disabled):hover,
  .article-references a:hover {
    background: var(--color-mineral);
  }
}
</style>