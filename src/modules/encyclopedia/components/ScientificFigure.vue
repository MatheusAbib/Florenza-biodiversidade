<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { Maximize2, X, Microscope } from '@lucide/vue'
import { figures } from '../illustrations/figures'
import ScientificDiagram from '../illustrations/ScientificDiagram.vue'

const props = defineProps<{
  figureId: string
  number: string
}>()

const figure = computed(() => figures[props.figureId])
const selected = ref('')
const dialog = ref<HTMLDialogElement | null>(null)
const expanded = ref(false)

const activePart = computed(() =>
  figure.value?.parts.find(part => part.id === selected.value)
)

watch(figure, value => {
  selected.value = value?.parts[0]?.id ?? ''
}, { immediate: true })

async function openFigure() {
  expanded.value = true
  await nextTick()
  dialog.value?.showModal()
}

function closeFigure() {
  dialog.value?.close()
  expanded.value = false
}

function handleBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) closeFigure()
}
</script>

<template>
  <figure v-if="figure" class="scientific-figure">
    <header class="figure-header">
      <div>
        <span class="technical-label">
          Figura {{ number }} / Ilustração científica
        </span>
        <h3>{{ figure.title }}</h3>
      </div>

      <button
        type="button"
        class="figure-action"
        aria-label="Ampliar ilustração"
        title="Ampliar ilustração"
        @click="openFigure"
      >
        <Maximize2 :size="20" :stroke-width="1.5" />
      </button>
    </header>

    <div class="figure-canvas">
      <ScientificDiagram
        :figure="figure"
        :selected="selected"
        @select="selected = $event"
      />
    </div>

    <div class="figure-legend">
      <button
        v-for="(part,index) in figure.parts"
        :key="part.id"
        type="button"
        :class="{ active: selected === part.id }"
        :aria-pressed="selected === part.id"
        @click="selected = part.id"
      >
        <span
          class="legend-number"
          :style="{ background: part.color }"
        >
          {{ index + 1 }}
        </span>
        <span>{{ part.name }}</span>
      </button>
    </div>

    <div v-if="activePart" class="figure-explanation" aria-live="polite">
      <Microscope :size="21" :stroke-width="1.5" />

      <div>
        <strong>{{ activePart.name }}</strong>
        <p>{{ activePart.description }}</p>
      </div>
    </div>

    <figcaption>{{ figure.caption }}</figcaption>

    <Teleport to="body">
      <dialog
        v-if="expanded"
        ref="dialog"
        class="scientific-dialog"
        :aria-label="figure.title"
        @click="handleBackdrop"
        @close="expanded = false"
      >
        <div class="dialog-content">
          <header class="figure-header">
            <div>
              <span class="technical-label">Figura {{ number }}</span>
              <h3>{{ figure.title }}</h3>
            </div>

            <button
              type="button"
              class="figure-action"
              aria-label="Fechar ilustração"
              autofocus
              @click="closeFigure"
            >
              <X :size="23" />
            </button>
          </header>

          <div class="figure-canvas">
            <ScientificDiagram
              :figure="figure"
              :selected="selected"
              @select="selected = $event"
            />
          </div>

          <div class="figure-legend">
            <button
              v-for="(part,index) in figure.parts"
              :key="part.id"
              type="button"
              :class="{ active: selected === part.id }"
              :aria-pressed="selected === part.id"
              @click="selected = part.id"
            >
              <span
                class="legend-number"
                :style="{ background: part.color }"
              >
                {{ index + 1 }}
              </span>
              <span>{{ part.name }}</span>
            </button>
          </div>

          <div v-if="activePart" class="figure-explanation" aria-live="polite">
            <Microscope :size="21" :stroke-width="1.5" />

            <div>
              <strong>{{ activePart.name }}</strong>
              <p>{{ activePart.description }}</p>
            </div>
          </div>

          <p class="dialog-caption">{{ figure.caption }}</p>
        </div>
      </dialog>
    </Teleport>
  </figure>
</template>

<style scoped lang="scss">
.scientific-figure {
  display: grid;
  min-width: 0;
  margin: 32px 0;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.figure-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: clamp(14px, 2vw, 22px);
  border-bottom: 1px solid var(--color-line);

  > div {
    display: grid;
    gap: 8px;
    min-width: 0;
  }

  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(19px, 2.4vw, 27px);
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -.035em;
  }
}

.figure-action {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;

  &:hover {
    background: var(--color-primary);
    border-color: var(--color-ink);
  }
}

.figure-canvas {
  min-width: 0;
  overflow: hidden;
  border-bottom: 1px solid var(--color-line);
  background: var(--color-surface);
}

.figure-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding: 14px;

  button {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    min-height: 44px;
    padding: 8px;
    border: 1px solid var(--color-line);
    background: transparent;
    color: var(--color-ink);
    text-align: left;
    font-size: 12px;
    line-height: 1.4;
    cursor: pointer;
    transition: background 180ms ease;

    &.active {
      background: var(--color-primary);
      border-color: var(--color-ink);
    }
  }
}

.legend-number {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 23px;
  height: 23px;
  border: 1px solid rgb(34 37 31 / 25%);
  border-radius: 50%;
  color: #22251F;
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 600;
}

.figure-explanation {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0 14px 14px;
  padding: 16px;
  border: 1px solid var(--color-line);
  background: var(--color-mineral);

  > svg {
    flex-shrink: 0;
  }

  > div {
    display: grid;
    gap: 8px;
  }

  strong {
    font-size: 14px;
    font-weight: 600;
  }

  p {
    margin: 0;
    font-size: 13px;
    line-height: 1.7;
  }
}

figcaption,
.dialog-caption {
  margin: 0;
  padding: 12px 16px;
  border-top: 1px solid var(--color-line);
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.7;
}

.scientific-dialog {
  position: fixed;
  inset: 0;
  width: min(960px, calc(100% - 28px));
  max-width: none;
  max-height: calc(100dvh - 28px);
  margin: auto;
  padding: 0;
  overflow: auto;
  border: 1px solid var(--color-ink);
  background: var(--color-surface);
  color: var(--color-ink);

  &::backdrop {
    background: rgb(34 37 31 / 55%);
    backdrop-filter: blur(5px);
  }

  .figure-header {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--color-surface);
  }
}

.dialog-content {
  min-width: 0;
}

@media (min-width: 750px) {
  .figure-legend {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 420px) {
  .figure-legend {
    grid-template-columns: 1fr;
  }
}

@media (hover: hover) {
  .figure-legend button:not(.active):hover {
    background: var(--color-mineral);
  }
}
</style>