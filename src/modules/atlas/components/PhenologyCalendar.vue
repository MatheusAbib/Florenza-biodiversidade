<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  watch
} from 'vue'

import { max, scaleSqrt, sum } from 'd3'

import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  LoaderCircle
} from '@lucide/vue'

import {
  getPhenologyProfile,
  getPhenologyObservationUrl
} from '../../../core/api/phenologyApi'

import type {
  PhenologyProfile,
  PhenologyScope
} from '../../../core/types/phenology'

const props = defineProps<{
  scientificName: string
}>()

const months = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro'
]

const shortMonths = [
  'Jan', 'Fev', 'Mar', 'Abr',
  'Mai', 'Jun', 'Jul', 'Ago',
  'Set', 'Out', 'Nov', 'Dez'
]

const opened = ref(false)
const loading = ref(false)
const loaded = ref(false)
const error = ref('')
const scope = ref<PhenologyScope>('brazil')
const profile = ref<PhenologyProfile | null>(null)

const selectedPhase = ref(0)
const selectedMonth = ref(0)

let requestId = 0

const phases = computed(() => profile.value?.phases ?? [])

const maximum = computed(() =>
  max(phases.value.flatMap(phase => phase.months)) ?? 0
)

const hasData = computed(() => maximum.value > 0)

const intensity = computed(() =>
  scaleSqrt()
    .domain([0, Math.max(1, maximum.value)])
    .range([10, 100])
    .clamp(true)
)

const selection = computed(() => {
  const phase = phases.value[selectedPhase.value]
  const currentProfile = profile.value

  if (!phase || !currentProfile) return null

  return {
    phase,
    month: months[selectedMonth.value],
    count: phase.months[selectedMonth.value] ?? 0,
    url: getPhenologyObservationUrl(
      currentProfile,
      phase,
      selectedMonth.value + 1
    )
  }
})

function format(value: number) {
  return value.toLocaleString('pt-BR')
}

function selectCell(phaseIndex: number, monthIndex: number) {
  selectedPhase.value = phaseIndex
  selectedMonth.value = monthIndex
}

function selectLargestCell() {
  for (let phaseIndex = 0; phaseIndex < phases.value.length; phaseIndex++) {
    const phase = phases.value[phaseIndex]

    if (!phase) continue

    const monthIndex = phase.months.indexOf(maximum.value)

    if (monthIndex >= 0) {
      selectCell(phaseIndex, monthIndex)
      return
    }
  }

  selectCell(0, 0)
}

function cellStyle(
  phaseIndex: number,
  monthIndex: number,
  value: number,
  color: string
) {
  return {
    '--mobile-row': String(monthIndex + 2),
    '--mobile-column': String(phaseIndex + 2),
    '--desktop-row': String(phaseIndex + 2),
    '--desktop-column': String(monthIndex + 2),
    '--phase-color': color,
    '--strength': `${value > 0 ? intensity.value(value) : 0}%`
  }
}

async function load() {
  const id = ++requestId

  loading.value = true
  loaded.value = false
  error.value = ''
  profile.value = null

  try {
    const result = await getPhenologyProfile(
      props.scientificName,
      scope.value
    )

    if (id !== requestId) return

    profile.value = result
    loaded.value = true

    selectLargestCell()
  } catch (cause) {
    if (id !== requestId) return

    error.value = cause instanceof Error
      ? cause.message
      : 'Não foi possível consultar os dados fenológicos.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function toggle() {
  opened.value = !opened.value

  if (opened.value && !loading.value && !loaded.value) {
    void load()
  }
}

watch(scope, () => {
  if (opened.value) void load()
})

watch(() => props.scientificName, () => {
  requestId++
  opened.value = false
  loading.value = false
  loaded.value = false
  profile.value = null
  error.value = ''
})

onBeforeUnmount(() => {
  requestId++
})
</script>

<template>
  <section class="phenology-calendar">
    <button
      type="button"
      class="calendar-toggle"
      :aria-expanded="opened"
      @click="toggle"
    >
      <div>
        <h2>Calendário fenológico.</h2>
        <p>Em quais meses foram observadas flores, frutos e botões florais?</p>
      </div>

      <CalendarDays :size="25" :stroke-width="1.4" />

      <ChevronDown
        :size="19"
        class="chevron"
        :class="{ expanded: opened }"
      />
    </button>

    <div v-if="opened" class="calendar-content">
      <div class="calendar-explanation">
        <p>Este calendário reúne observações científicas de diferentes anos, organizadas pelo mês em que foram registradas. Ele ajuda a entender quando determinadas fases da planta foram observadas.</p>
        <p>Escolha Brasil ou Mundo. Cada célula mostra o número de registros daquela fase no mês; cores mais intensas indicam mais registros. Toque em uma célula para consultar os detalhes.</p>
        <p>Zero significa ausência de registros disponíveis, não ausência da fase. O calendário não prevê a floração nem indica a época ideal de plantio.</p>
      </div>
      <div class="calendar-toolbar">
        <span class="technical-label">
          Distribuição temporal
        </span>

        <div class="scope-control">
          <button
            type="button"
            :disabled="loading"
            :class="{ active: scope === 'brazil' }"
            :aria-pressed="scope === 'brazil'"
            @click="scope = 'brazil'"
          >
            Brasil
          </button>

          <button
            type="button"
            :disabled="loading"
            :class="{ active: scope === 'world' }"
            :aria-pressed="scope === 'world'"
            @click="scope = 'world'"
          >
            Mundo
          </button>
        </div>
      </div>

      <div v-if="loading" class="calendar-status" role="status">
        <LoaderCircle :size="21" class="spinner" />

        Consultando observações fenológicas...
      </div>

      <div v-else-if="error" class="calendar-status" role="alert">
        <p>{{ error }}</p>

        <button type="button" class="retry-button" @click="load">
          Tentar novamente
        </button>
      </div>

      <div v-else-if="!profile || !hasData" class="calendar-status">
        Nenhuma observação fenológica compatível foi localizada
        para esta espécie e região.
      </div>

      <template v-else>
        <div class="calendar-heading">
          <i>{{ profile.scientificName }}</i>

          <span>Todas as datas disponíveis</span>
        </div>

        <div
          class="calendar-grid"
          role="group"
          aria-label="Observações fenológicas por mês"
        >
          <div class="corner-label">Mês</div>

          <div
            v-for="(phase, index) in phases"
            :key="phase.key"
            class="phase-heading"
            :style="{
              '--phase-color': phase.color,
              '--phase-position': String(index + 2)
            }"
          >
            <span class="phase-dot"></span>
            {{ phase.label }}
          </div>

          <template
            v-for="(month, monthIndex) in months"
            :key="month"
          >
            <div
              class="month-heading"
              :style="{
                '--month-position': String(monthIndex + 2)
              }"
            >
              {{ shortMonths[monthIndex] }}
            </div>

            <button
              v-for="(phase, phaseIndex) in phases"
              :key="phase.key"
              type="button"
              class="calendar-cell"
              :class="{
                selected:
                  selectedPhase === phaseIndex &&
                  selectedMonth === monthIndex
              }"
              :style="cellStyle(
                phaseIndex,
                monthIndex,
                phase.months[monthIndex] ?? 0,
                phase.color
              )"
              :aria-label="`${phase.label}, ${month}: ${phase.months[monthIndex] ?? 0} observações`"
              :aria-pressed="
                selectedPhase === phaseIndex &&
                selectedMonth === monthIndex
              "
              @click="selectCell(phaseIndex, monthIndex)"
            >
              {{ format(phase.months[monthIndex] ?? 0) }}
            </button>
          </template>
        </div>

        <div class="calendar-legend">
          <span>0</span>

          <div class="legend-track"></div>

          <span>{{ format(maximum) }}</span>

          <span>Observações por célula</span>
        </div>

        <div v-if="selection" class="selected-observation">
          <div>
            <span class="technical-label">
              {{ selection.phase.label }} · {{ selection.month }}
            </span>

            <strong>{{ format(selection.count) }}</strong>

            <span>Observações anotadas</span>
          </div>

          <a
            :href="selection.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar registros

            <ArrowUpRight :size="17" />
          </a>
        </div>

        <dl class="phase-totals">
          <div v-for="phase in phases" :key="phase.key">
            <dt>
              <span
                class="phase-dot"
                :style="{ background: phase.color }"
              ></span>

              {{ phase.label }}
            </dt>

            <dd>{{ format(sum(phase.months)) }}</dd>
          </div>
        </dl>

        <p class="phenology-note">
          Dados de observações de nível de pesquisa com anotações
          fenológicas. Uma observação pode conter mais de uma fase.
          A ausência de registros não significa ausência do fenômeno.
          Os dados mundiais combinam diferentes regiões climáticas.
        </p>

        <a
          href="https://www.inaturalist.org/pages/annotationvalues"
          target="_blank"
          rel="noopener noreferrer"
          class="source-link"
        >
          Fonte: iNaturalist

          <ArrowUpRight :size="14" />
        </a>
      </template>
    </div>
  </section>
</template>

<style scoped lang="scss">
.phenology-calendar {
  min-width: 0;
  margin: 16px 0;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
}

.calendar-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: clamp(16px, 3vw, 24px);
  text-align: left;

  > div {
    flex: 1;
  }

  > svg {
    flex-shrink: 0;
  }

  h2 {
    font-family: var(--font-serif);
    font-size: clamp(25px, 4vw, 38px);
    line-height: 1;
    font-weight: 400;
  }

  p {
    margin-top: 7px;
    color: var(--color-muted);
    font-size: 11px;
    line-height: 1.5;
  }
}

.chevron {
  transition: transform var(--transition);

  &.expanded {
    transform: rotate(180deg);
  }
}

.calendar-content {
  padding: clamp(12px, 3vw, 24px);
  border-top: 1px solid var(--color-line);
}

.calendar-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.scope-control {
  display: flex;
  border: 1px solid var(--color-line);

  button {
    min-height: 38px;
    padding: 8px 16px;
    font-size: 12px;

    + button {
      border-left: 1px solid var(--color-line);
    }

    &.active {
      background: var(--color-primary);
    }
  }
}

.calendar-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  min-height: 75px;
  padding: 16px 0;
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1.6;
}

.retry-button {
  border: 1px solid var(--color-line);
  padding: 9px 14px;
}

.calendar-heading {
  display: grid;
  gap: 4px;
  padding: 22px 0 16px;

  i {
    font-family: var(--font-serif);
    font-size: 25px;
  }

  span {
    font-family: var(--font-mono);
    color: var(--color-muted);
    font-size: 10px;
  }
}

.calendar-grid {
  display: grid;
  grid-template-columns: 40px repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 6px 0;
}

.corner-label,
.phase-heading,
.month-heading {
  display: flex;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--color-muted);
}

.corner-label {
  grid-row: 1;
  grid-column: 1;
}

.phase-heading {
  grid-column: var(--phase-position);
  grid-row: 1;
  justify-content: center;
  flex-direction: column;
  gap: 5px;
  padding-bottom: 8px;
  text-align: center;
  font-size: 9px;
  line-height: 1.4;
}

.phase-dot {
  width: 9px;
  height: 9px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--phase-color);
}

.month-heading {
  grid-column: 1;
  grid-row: var(--month-position);
  text-transform: uppercase;
}

.calendar-cell {
  grid-row: var(--mobile-row);
  grid-column: var(--mobile-column);
  min-width: 0;
  min-height: 39px;
  padding: 4px;
  background: color-mix(
    in srgb,
    var(--phase-color) var(--strength),
    var(--color-surface)
  );
  border: 1px solid var(--color-line);
  font-family: var(--font-mono);
  font-size: clamp(9px, 2.5vw, 12px);
  font-variant-numeric: tabular-nums;
  transition: border-color var(--transition);

  &.selected {
    outline: 2px solid var(--color-ink);
    outline-offset: -2px;
  }
}

.calendar-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  color: var(--color-muted);
  font-family: var(--font-mono);
  font-size: 10px;
}

.legend-track {
  width: 65px;
  height: 9px;
  border: 1px solid var(--color-line);
  background: linear-gradient(
    to right,
    var(--color-surface),
    var(--color-primary)
  );
}

.selected-observation {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 20px;
  padding: 16px;
  border: 1px solid var(--color-ink);
  background: var(--color-canvas);

  > div {
    display: grid;
    gap: 5px;
  }

  strong {
    font-family: var(--font-display);
    font-size: 35px;
    font-weight: 500;
  }

  span:last-child {
    font-size: 11px;
    color: var(--color-muted);
  }

  a {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 11px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

.phase-totals {
  margin: 20px 0 0;

  > div {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 12px 0;
    border-bottom: 1px solid var(--color-line);
    font-size: 12px;
  }

  dt {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  dd {
    margin: 0;
    font-family: var(--font-mono);
  }
}

.phenology-note {
  margin-top: 16px;
  font-size: 11px;
  line-height: 1.7;
  color: var(--color-muted);
}

.source-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  font-size: 11px;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 1000px) {
  .calendar-grid {
    grid-template-columns:
      minmax(85px, 1.8fr)
      repeat(12, minmax(0, 1fr));
  }

  .phase-heading {
    grid-column: 1;
    grid-row: var(--phase-position);
    flex-direction: row;
    justify-content: flex-start;
    padding: 0;
    text-align: left;
  }

  .month-heading {
    grid-row: 1;
    grid-column: var(--month-position);
    justify-content: center;
    padding-bottom: 8px;
  }

  .calendar-cell {
    grid-row: var(--desktop-row);
    grid-column: var(--desktop-column);
    min-height: 48px;
  }
}

@media (hover: hover) {
  .calendar-cell:hover {
    border-color: var(--color-ink);
  }

  .calendar-toggle:hover {
    background: var(--color-mineral);
  }
}
.calendar-explanation { display: grid; gap: 8px; margin-bottom: 16px; font-size: 12px; line-height: 1.65; color: var(--color-muted); }
</style>
