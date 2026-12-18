<script setup lang="ts">
import { computed } from 'vue'
import { normalizePlantName, uniquePlantNames } from '../../core/botanical/plantNames'
import HighlightedText from './HighlightedText.vue'

const props = withDefaults(defineProps<{
  commonNames?: string[]
  commonName?: string | null
  scientificName: string
  family?: string | null
  query?: string
  compact?: boolean
  titleId?: string
  loading?: boolean
}>(), {
  commonName: null,
  family: null,
  query: '',
  compact: false,
  loading: false
})

const popularName = computed(() => {
  const name = props.commonName?.trim()

  return name
    ? name.charAt(0).toLocaleUpperCase('pt-BR') + name.slice(1)
    : null
})
const alternatives = computed(() => uniquePlantNames(props.commonNames ?? [])
  .filter(name => normalizePlantName(name) !== normalizePlantName(props.commonName ?? ''))
  .sort((a, b) => {
    const term = normalizePlantName(props.query)
    return Number(Boolean(term && normalizePlantName(b).includes(term))) - Number(Boolean(term && normalizePlantName(a).includes(term)))
  }))
</script>

<template>
  <div
    class="plant-identity"
    :class="{ compact }"
    :id="titleId"
  >
    <div class="identity-field">
      <span class="identity-label">Nome popular</span>

      <strong v-if="popularName" class="popular-value">
        <HighlightedText
          :text="popularName"
          :query="query"
        />
      </strong>

      <span v-else class="missing-value">
        {{ loading ? 'Consultando...' : 'Não informado' }}
      </span>
    </div>

    <div v-if="alternatives.length" class="identity-alternatives">
      <span class="identity-label">Também conhecida como</span>
      <span v-for="name in (compact ? alternatives.slice(0, 3) : alternatives)" :key="name" class="identity-alias">
        <HighlightedText :text="name" :query="query" />
      </span>
    </div>
    <div class="identity-field">
      <span class="identity-label">Nome científico</span>

      <span class="scientific-value">
        <HighlightedText
          :text="scientificName"
          :query="query"
        />
      </span>
    </div>

    <div v-if="family" class="identity-family">
      <span class="identity-label">Família</span>

      <span class="family-value">
        <HighlightedText
          :text="family"
          :query="query"
        />
      </span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.plant-identity {
  display: grid;
  gap: 14px;
  min-width: 0;
  color: var(--color-ink);
}

.identity-field {
  display: grid;
  gap: 5px;
  min-width: 0;

  & + & {
    padding-top: 12px;
    border-top: 1px solid rgb(34 37 31 / 16%);
  }
}

.identity-label {
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: .045em;
  text-transform: uppercase;
  opacity: .72;
}

.popular-value {
  font-family: var(--font-display);
  font-size: clamp(26px, 3vw, 38px);
  font-weight: 600;
  line-height: 1.12;
  letter-spacing: -.035em;
  overflow-wrap: anywhere;
}

.scientific-value {
  font-family: var(--font-serif);
  font-size: clamp(23px, 2.5vw, 30px);
  font-style: italic;
  font-weight: 400;
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.missing-value {
  font-size: 13px;
  line-height: 1.5;
  opacity: .7;
}

.identity-family {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding-top: 12px;
  border-top: 1px solid rgb(34 37 31 / 16%);
}

.family-value {
  font-size: 12px;
  font-weight: 500;
  overflow-wrap: anywhere;
}

.compact {
  gap: 8px;

  .identity-field {
    gap: 3px;

    & + & {
      padding-top: 0;
      border-top: 0;
    }
  }

  .identity-label {
    font-size: 8px;
  }

  .popular-value {
    font-size: 17px;
    line-height: 1.2;
    letter-spacing: -.02em;
  }

  .scientific-value {
    font-size: 18px;
  }

  .missing-value {
    font-size: 11px;
  }

  .identity-family {
    justify-content: flex-start;
    padding-top: 0;
    border-top: 0;
  }

  .family-value {
    font-size: 10px;
  }
}
.identity-alternatives {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-block: 8px;
  min-width: 0;
}
.identity-alternatives .identity-label { width: 100%; }
.identity-alias {
  border: 1px solid var(--color-line);
  padding: 3px 6px;
  font-size: 11px;
  overflow-wrap: anywhere;
}
</style>
