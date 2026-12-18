<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Minus, ArrowUpRight, Leaf } from '@lucide/vue'
import { plantGroups, type PlantGroupId } from '../data/encyclopedia'
import EvolutionTree from './EvolutionTree.vue'

const selected = ref<PlantGroupId>('angiosperms')

const activeGroup = computed(() =>
  plantGroups.find(group => group.id === selected.value) ?? plantGroups[3]
)

const characteristics = [
  { label: 'Tecidos vasculares', key: 'vascular' },
  { label: 'Sementes', key: 'seeds' },
  { label: 'Flores', key: 'flowers' },
  { label: 'Frutos', key: 'fruits' }
] as const
</script>

<template>
  <article class="kingdom-content">
    <section class="kingdom-introduction">
      <div>
        <span class="technical-label">Fundamentos da botânica</span>
        <h2>O que define uma planta?</h2>
        <p>
          As plantas terrestres pertencem ao grupo Embryophyta.
          Sua diversidade inclui organismos de estruturas simples
          e espécies com sistemas especializados de transporte,
          reprodução e desenvolvimento.
        </p>
        <p>
          A evolução de características como tecidos vasculares,
          sementes e flores permite compreender importantes
          diferenças entre os principais grupos vegetais.
        </p>
      </div>

      <div class="kingdom-symbol">
        <Leaf :size="100" :stroke-width=".65" />
        <span class="technical-label">Embryophyta</span>
      </div>
    </section>

    <section class="content-section">
      <header class="section-heading">
        <span>01</span>
        <h2>Relações evolutivas</h2>
      </header>

      <p class="section-description">
        Selecione um grupo no diagrama para explorar suas características.
      </p>

      <EvolutionTree
        :selected="selected"
        @select="selected = $event"
      />

      <div class="group-navigation">
        <button
          v-for="group in plantGroups"
          :key="group.id"
          type="button"
          :class="{ active: selected === group.id }"
          :aria-pressed="selected === group.id"
          @click="selected = group.id"
        >
          <span>{{ group.number }}</span>
          {{ group.title }}
        </button>
      </div>

      <article class="group-detail" :key="activeGroup.id">
        <header :style="{ background: activeGroup.color }">
          <span class="technical-label">
            Grupo {{ activeGroup.number }}
          </span>
          <h3>{{ activeGroup.title }}</h3>
          <p>{{ activeGroup.subtitle }}</p>
        </header>

        <div class="group-body">
          <p>{{ activeGroup.description }}</p>

          <div class="group-facts">
            <div>
              <span class="technical-label">Dispersão reprodutiva</span>
              <strong>{{ activeGroup.reproduction }}</strong>
            </div>

            <div>
              <span class="technical-label">Habitat</span>
              <strong>{{ activeGroup.habitat }}</strong>
            </div>
          </div>

          <div class="group-examples">
            <span class="technical-label">Exemplos</span>

            <div>
              <span
                v-for="example in activeGroup.examples"
                :key="example"
              >
                {{ example }}
              </span>
            </div>
          </div>
        </div>
      </article>
    </section>

    <section class="content-section">
      <header class="section-heading">
        <span>02</span>
        <h2>Comparação entre grupos</h2>
      </header>

      <p class="section-description">
        Principais características estruturais e reprodutivas.
      </p>

      <div class="table-scroll">
        <table class="comparison-table">
          <thead>
            <tr>
              <th scope="col">Característica</th>
              <th
                v-for="group in plantGroups"
                :key="group.id"
                scope="col"
              >
                {{ group.title }}
              </th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="characteristic in characteristics"
              :key="characteristic.key"
            >
              <th scope="row">{{ characteristic.label }}</th>

              <td
                v-for="group in plantGroups"
                :key="group.id"
              >
                <span
                  class="characteristic-status"
                  :class="{ present: group[characteristic.key] }"
                  :aria-label="group[characteristic.key] ? 'Presente' : 'Ausente'"
                >
                  <Check v-if="group[characteristic.key]" :size="18" />
                  <Minus v-else :size="18" />
                </span>
              </td>
            </tr>

            <tr>
              <th scope="row">Dispersão reprodutiva</th>
              <td
                v-for="group in plantGroups"
                :key="group.id"
              >
                {{ group.reproduction }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="scientific-note">
        A comparação apresenta características gerais dos grupos.
        Plantas com sementes também produzem esporos em seu ciclo
        de vida, mas as sementes são suas principais estruturas
        de dispersão reprodutiva.
      </p>
    </section>

    <section class="content-section">
      <header class="section-heading">
        <span>03</span>
        <h2>Referências para aprofundamento</h2>
      </header>

      <div class="reference-list">
        <a
          href="https://openstax.org/details/books/biology-2e"
          target="_blank"
          rel="noopener noreferrer"
        >
          <div>
            <strong>OpenStax — Biology 2e</strong>
            <span>Diversidade e evolução das plantas</span>
          </div>
          <ArrowUpRight :size="19" />
        </a>

        <a
          href="https://floradobrasil.jbrj.gov.br/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <div>
            <strong>Flora e Funga do Brasil</strong>
            <span>Jardim Botânico do Rio de Janeiro</span>
          </div>
          <ArrowUpRight :size="19" />
        </a>

        <a
          href="https://www.gbif.org/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <div>
            <strong>GBIF</strong>
            <span>Dados globais de biodiversidade</span>
          </div>
          <ArrowUpRight :size="19" />
        </a>
      </div>
    </section>
  </article>
</template>

<style scoped lang="scss">
.kingdom-content {
  display: grid;
  gap: 36px;
  min-width: 0;
}

.kingdom-introduction {
  display: grid;
  border: 1px solid var(--color-ink);
  background: var(--color-surface);

  > div:first-child {
    display: grid;
    align-content: center;
    gap: 16px;
    padding: clamp(20px, 4vw, 40px);
  }

  h2 {
    font-family: var(--font-display);
    font-size: clamp(26px, 4vw, 42px);
    letter-spacing: -.04em;
    line-height: 1.1;
  }

  p {
    max-width: 740px;
    font-size: 14px;
    line-height: 1.8;
  }
}

.kingdom-symbol {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 20px;
  min-height: 180px;
  padding: 24px;
  border-top: 1px solid var(--color-ink);
  background: var(--color-primary);
}

.content-section {
  display: grid;
  gap: 18px;
  min-width: 0;
}

.section-heading {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-ink);

  > span {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--color-muted);
  }

  h2 {
    font-family: var(--font-display);
    font-size: clamp(22px, 3vw, 30px);
    letter-spacing: -.035em;
  }
}

.section-description {
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.6;
}

.group-navigation {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;

  button {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    padding: 10px 12px;
    border: 1px solid var(--color-line);
    background: var(--color-surface);
    color: var(--color-ink);
    font-size: 12px;
    text-align: left;
    transition: background var(--transition);

    span {
      font-family: var(--font-mono);
      font-size: 10px;
    }

    &.active {
      background: var(--color-primary);
      border-color: var(--color-ink);
    }
  }
}

.group-detail {
  border: 1px solid var(--color-ink);
  background: var(--color-surface);

  > header {
    display: grid;
    gap: 9px;
    padding: clamp(20px, 3vw, 32px);
    border-bottom: 1px solid var(--color-ink);

    h3 {
      font-family: var(--font-display);
      font-size: clamp(27px, 4vw, 42px);
      letter-spacing: -.04em;
    }

    p {
      font-size: 13px;
    }
  }
}

.group-body {
  display: grid;
  gap: 24px;
  padding: clamp(20px, 3vw, 32px);

  > p {
    font-size: 14px;
    line-height: 1.8;
  }
}

.group-facts {
  display: grid;
  gap: 12px;

  > div {
    display: grid;
    align-content: start;
    gap: 10px;
    padding: 16px;
    border: 1px solid var(--color-line);
  }

  strong {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.6;
  }
}

.group-examples {
  display: grid;
  gap: 12px;

  > div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    span {
      padding: 8px 12px;
      border: 1px solid var(--color-line);
      background: var(--color-mineral);
      font-size: 12px;
    }
  }
}

.table-scroll {
  overflow-x: auto;
  border: 1px solid var(--color-line);
}

.comparison-table {
  width: 100%;
  min-width: 680px;
  border-collapse: collapse;
  background: var(--color-surface);
  font-size: 12px;

  th,
  td {
    padding: 16px 12px;
    border-bottom: 1px solid var(--color-line);
    text-align: center;
  }

  thead th {
    background: var(--color-mineral);
    font-weight: 600;
  }

  th:first-child {
    text-align: left;
  }

  tbody th {
    font-weight: 500;
  }

  tbody tr:last-child > * {
    border-bottom: 0;
  }
}

.characteristic-status {
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  color: var(--color-muted);

  &.present {
    background: var(--color-primary);
    color: var(--color-ink);
  }
}

.scientific-note {
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.7;
}

.reference-list {
  display: grid;
  border: 1px solid var(--color-line);

  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 18px;
    background: var(--color-surface);

    &:not(:last-child) {
      border-bottom: 1px solid var(--color-line);
    }

    > div {
      display: grid;
      gap: 5px;
    }

    strong {
      font-size: 14px;
    }

    span {
      color: var(--color-muted);
      font-size: 12px;
    }

    svg {
      flex-shrink: 0;
    }
  }
}

@media (min-width: 760px) {
  .kingdom-introduction {
    grid-template-columns: 1fr 220px;
  }

  .kingdom-symbol {
    border-top: 0;
    border-left: 1px solid var(--color-ink);
  }

  .group-navigation {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .group-facts {
    grid-template-columns: 1fr 1fr;
  }
}

@media (hover: hover) {
  .group-navigation button:not(.active):hover,
  .reference-list a:hover {
    background: var(--color-mineral);
  }
}
</style>