<script setup lang="ts">
import { computed } from 'vue'
import { hierarchy, tree } from 'd3'
import type { PlantGroupId } from '../data/encyclopedia'

defineProps<{
  selected: PlantGroupId
}>()

const emit = defineEmits<{
  select: [id: PlantGroupId]
}>()

interface EvolutionNode {
  name: string
  group?: PlantGroupId
  children?: EvolutionNode[]
}

const data: EvolutionNode = {
  name: 'Plantas terrestres',
  children: [
    {
      name: 'Briófitas',
      group: 'bryophytes'
    },
    {
      name: 'Plantas vasculares',
      children: [
        {
          name: 'Licófitas e samambaias',
          group: 'ferns'
        },
        {
          name: 'Plantas com sementes',
          children: [
            {
              name: 'Gimnospermas',
              group: 'gymnosperms'
            },
            {
              name: 'Angiospermas',
              group: 'angiosperms'
            }
          ]
        }
      ]
    }
  ]
}

const diagram = computed(() => {
  const root = hierarchy(data)
  return tree<EvolutionNode>().size([250, 390])(root)
})

function selectGroup(group?: PlantGroupId) {
  if (group) emit('select', group)
}
</script>

<template>
  <div class="evolution-tree">
    <div class="diagram-scroll">
      <svg
        viewBox="0 0 690 320"
        class="tree-svg"
        aria-label="Diagrama didático dos principais grupos de plantas terrestres"
      >
        <g transform="translate(25 35)">
          <path
            v-for="(link, index) in diagram.links()"
            :key="index"
            :d="`M${link.source.y},${link.source.x}H${(link.source.y + link.target.y) / 2}V${link.target.x}H${link.target.y}`"
            class="tree-link"
          />

          <g
            v-for="(node, index) in diagram.descendants()"
            :key="index"
            :transform="`translate(${node.y} ${node.x})`"
            :class="[
              'tree-node',
              {
                interactive: node.data.group,
                active: node.data.group === selected
              }
            ]"
            :role="node.data.group ? 'button' : undefined"
            :tabindex="node.data.group ? 0 : undefined"
            :aria-pressed="node.data.group ? node.data.group === selected : undefined"
            @click="selectGroup(node.data.group)"
            @keydown.enter.prevent="selectGroup(node.data.group)"
            @keydown.space.prevent="selectGroup(node.data.group)"
          >
            <circle :r="node.data.group ? 6 : 4" />

            <rect
              v-if="node.data.group"
              x="14"
              y="-17"
              width="205"
              height="34"
              rx="2"
            />

            <text
              :x="node.data.group ? 24 : 0"
              :y="node.data.group ? 4 : -13"
            >
              {{ node.data.name }}
            </text>
          </g>
        </g>
      </svg>
    </div>

    <p>
      Representação didática simplificada. Os grupos tradicionais
      de briófitas e vasculares sem sementes são apresentados
      conjuntamente para facilitar a comparação. O comprimento
      dos ramos não representa tempo evolutivo.
    </p>
  </div>
</template>

<style scoped lang="scss">
.evolution-tree {
  display: grid;
  gap: 12px;
  min-width: 0;

  p {
    color: var(--color-muted);
    font-size: 11px;
    line-height: 1.6;
  }
}

.diagram-scroll {
  overflow-x: auto;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
}

.tree-svg {
  display: block;
  width: 100%;
  min-width: 620px;
}

.tree-link {
  fill: none;
  stroke: var(--color-muted);
  stroke-width: 1.3;
}

.tree-node {
  circle {
    fill: var(--color-ink);
  }

  text {
    fill: var(--color-ink);
    font-family: var(--font-body);
    font-size: 11px;
  }

  rect {
    fill: var(--color-mineral);
    stroke: var(--color-line);
  }

  &.interactive {
    cursor: pointer;

    &:hover rect {
      fill: var(--color-primary);
    }
  }

  &.active {
    rect {
      fill: var(--color-primary);
      stroke: var(--color-ink);
    }

    text {
      font-weight: 600;
    }
  }
}
</style>