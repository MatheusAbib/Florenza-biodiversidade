<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  LibraryBig,
  Search,
  ArrowUpRight,
  ArrowLeft,
  X,
  BookOpen
} from '@lucide/vue'
import { encyclopediaTopics } from './data/encyclopedia'
import BotanicalIllustration from './components/BotanicalIllustration.vue'
import EncyclopediaArticle from './components/EncyclopediaArticle.vue'
import BotanicalGlossary from './components/BotanicalGlossary.vue'
import HighlightedText from '../../shared/components/HighlightedText.vue'

const route = useRoute()
const query = ref('')

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const currentTopic = computed(() =>
  encyclopediaTopics.find(topic =>
    topic.id === route.query.assunto
  )
)

const filteredTopics = computed(() => {
  const term = normalize(query.value)

  return encyclopediaTopics.filter(topic =>
    normalize([
      topic.title,
      topic.category,
      topic.description,
      topic.keywords
    ].join(' ')).includes(term)
  )
})

watch(() => route.query.assunto, () => {
  query.value = ''
})
</script>

<template>
  <section class="encyclopedia-view">
    <div class="module-index">
      <span>04 / Enciclopédia botânica</span>
      <LibraryBig :size="21" :stroke-width="1.5" />
    </div>

    <template v-if="!currentTopic">
      <header class="encyclopedia-hero">
        <div class="hero-copy">
          <span class="technical-label">
            Arquivo de conhecimento / Vol. 01
          </span>

          <h1>Conhecimento <em>vegetal.</em></h1>

          <p>
            Explore a diversidade, a estrutura e a organização
            do reino vegetal através da botânica.
          </p>
        </div>

        <div class="hero-illustration">
          <BotanicalIllustration variant="reino-vegetal" />
          <span class="technical-label">Scientia plantarum</span>
        </div>
      </header>

      <div class="search-area">
        <div class="topic-search">
          <Search :size="22" :stroke-width="1.5" />

          <input
            v-model="query"
            type="search"
            placeholder="Pesquisar assuntos e termos botânicos..."
            aria-label="Pesquisar assuntos botânicos"
            autocomplete="off"
          />

          <button
            v-if="query"
            type="button"
            aria-label="Limpar pesquisa"
            @click="query = ''"
          >
            <X :size="20" />
          </button>
        </div>

        <span class="search-count" aria-live="polite">
          {{ filteredTopics.length }} de {{ encyclopediaTopics.length }}
          áreas de conhecimento
        </span>
      </div>

      <div class="topic-grid">
        <RouterLink
          v-for="topic in filteredTopics"
          :key="topic.id"
          :to="{
            name: 'encyclopedia',
            query: { assunto: topic.id }
          }"
          :class="['topic-card', `tone-${topic.color}`]"
        >
          <div class="card-index">
            <span>{{ topic.number }} / {{ topic.category }}</span>
            <ArrowUpRight :size="21" :stroke-width="1.5" />
          </div>

          <div class="card-illustration">
            <BotanicalIllustration :variant="topic.id" />
          </div>

          <div class="card-content">
            <h2>
              <HighlightedText
                :text="topic.title"
                :query="query"
              />
            </h2>

            <p>
              <HighlightedText
                :text="topic.description"
                :query="query"
              />
            </p>
          </div>

          <footer class="card-footer">
            <BookOpen :size="16" :stroke-width="1.5" />

            <span>
              Explorar conteúdo
            </span>
          </footer>
        </RouterLink>
      </div>

      <div v-if="!filteredTopics.length" class="empty-state">
        <Search :size="32" :stroke-width="1.2" />
        <h2>Nenhum assunto encontrado</h2>
        <p>Tente pesquisar outro termo botânico.</p>
        <button type="button" @click="query = ''">
          Limpar pesquisa
        </button>
      </div>
    </template>

    <template v-else>
      <RouterLink
        :to="{ name: 'encyclopedia' }"
        class="back-link"
      >
        <ArrowLeft :size="18" />
        Voltar à enciclopédia
      </RouterLink>

      <header
        :class="[
          'topic-heading',
          `tone-${currentTopic.color}`
        ]"
      >
        <div>
          <span class="technical-label">
            {{ currentTopic.number }} / {{ currentTopic.category }}
          </span>

          <h1>{{ currentTopic.title }}</h1>
          <p>{{ currentTopic.description }}</p>
        </div>

        <BotanicalIllustration :variant="currentTopic.id" />
      </header>

      <BotanicalGlossary
        v-if="currentTopic.id === 'glossario'"
      />

      <EncyclopediaArticle
        v-else
        :topic="currentTopic.id"
      />
    </template>
  </section>
</template>

<style scoped lang="scss">
.encyclopedia-view {
  display: grid;
  gap: clamp(20px, 3vw, 32px);
  width: 100%;
  max-width: 1700px;
  margin-inline: auto;
  padding: 24px var(--page-padding) 48px;
}

.module-index {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-ink);
  font-family: var(--font-mono);
  font-size: 11px;
  text-transform: uppercase;
}

.encyclopedia-hero {
  display: grid;
  border: 1px solid var(--color-ink);
  background: var(--color-surface);
}

.hero-copy {
  display: grid;
  align-content: center;
  gap: 20px;
  padding: clamp(24px, 4vw, 56px);

  h1 {
    max-width: 850px;
    font-family: var(--font-display);
    font-size: clamp(39px, 6vw, 92px);
    font-weight: 700;
    line-height: .95;
    letter-spacing: -.065em;

    em {
      display: block;
      font-family: var(--font-serif);
      font-weight: 400;
      letter-spacing: -.025em;
    }
  }

  p {
    max-width: 530px;
    color: var(--color-muted);
    font-size: clamp(14px, 1.5vw, 17px);
    line-height: 1.7;
  }
}

.hero-illustration {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 14px;
  padding: 20px;
  border-top: 1px solid var(--color-ink);
  background: var(--color-primary);

  svg {
    max-width: 320px;
    max-height: 220px;
  }
}

.search-area {
  display: grid;
  gap: 10px;
}

.topic-search {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 58px;
  padding: 0 16px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  &:focus-within {
    border-color: var(--color-ink);
  }

  > svg {
    flex-shrink: 0;
    color: var(--color-muted);
  }

  input {
    flex: 1;
    min-width: 0;
    height: 56px;
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--color-ink);
    font-size: 16px;

    &::-webkit-search-cancel-button {
      display: none;
    }
  }

  button {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    background: transparent;
  }
}

.search-count {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--color-muted);
}

.topic-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.topic-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-ink);
  transition: background var(--transition);
}

.tone-primary {
  background: var(--color-primary);
}

.tone-surface {
  background: var(--color-surface);
}

.tone-accent {
  background: var(--color-accent);
}

.tone-terracotta {
  background: var(--color-terracotta);
}

.tone-mineral {
  background: var(--color-mineral);
}

.card-index {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 14px;
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;

  svg {
    flex-shrink: 0;
    transition: transform var(--transition);
  }
}

.card-illustration {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  margin: 0 14px;
  border: 1px solid rgb(34 37 31 / 25%);
  background: rgb(243 241 231 / 18%);

  svg {
    transition: transform 450ms ease;
  }
}

.card-content {
  display: grid;
  align-content: start;
  flex: 1;
  gap: 10px;
  padding: 18px 14px;

  h2 {
    font-family: var(--font-display);
    font-size: clamp(17px, 2.4vw, 29px);
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -.04em;
    overflow-wrap: anywhere;
  }

  p {
    font-size: 12px;
    line-height: 1.6;
  }
}

.card-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-top: 1px solid rgb(34 37 31 / 25%);
  font-size: 11px;

  svg {
    flex-shrink: 0;
  }
}

.back-link {
  display: flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  min-height: 44px;
  font-size: 13px;
}

.topic-heading {
  display: grid;
  align-items: center;
  border: 1px solid var(--color-ink);

  > div {
    display: grid;
    gap: 14px;
    padding: clamp(24px, 4vw, 48px);
  }

  h1 {
    font-family: var(--font-display);
    font-size: clamp(35px, 6vw, 70px);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -.055em;
    overflow-wrap: anywhere;
  }

  p {
    max-width: 650px;
    font-size: 15px;
    line-height: 1.7;
  }

  > svg {
    max-height: 220px;
    padding: 20px;
  }
}

.empty-state {
  display: grid;
  justify-items: center;
  gap: 14px;
  padding: 40px 20px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  text-align: center;

  h2 {
    font-family: var(--font-display);
    font-size: 24px;
  }

  p {
    max-width: 420px;
    color: var(--color-muted);
    font-size: 13px;
    line-height: 1.7;
  }

  button,
  a {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 10px 16px;
    border: 1px solid var(--color-ink);
    background: var(--color-primary);
    color: var(--color-ink);
    font-size: 12px;
  }
}

.preparation-state {
  min-height: 300px;
  align-content: center;
}

@media (min-width: 760px) {
  .encyclopedia-hero {
    grid-template-columns: minmax(0, 1fr) minmax(220px, 34%);
  }

  .hero-illustration {
    border-top: 0;
    border-left: 1px solid var(--color-ink);
  }

  .topic-heading {
    grid-template-columns: minmax(0, 1fr) 30%;
  }

  .card-content {
    padding: 22px;
  }

  .card-index,
  .card-footer {
    padding: 16px 22px;
  }

  .card-illustration {
    margin-inline: 22px;
  }
}

@media (min-width: 1100px) {
  .topic-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px;
  }
}

@media (max-width: 480px) {
  .topic-grid {
    gap: 8px;
  }

  .card-index {
    padding: 10px;
    font-size: 8px;

    svg {
      width: 16px;
    }
  }

  .card-illustration {
    margin-inline: 10px;
  }

  .card-content {
    padding: 14px 10px;
  }

  .card-footer {
    padding: 10px;
    font-size: 10px;
  }
}

@media (hover: hover) {
  .topic-card:hover {
    .card-index svg {
      transform: translate(2px, -2px);
    }

    .card-illustration svg {
      transform: scale(1.06);
    }
  }

  .back-link:hover {
    text-decoration: underline;
  }
}
</style>