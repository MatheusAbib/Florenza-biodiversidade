<script setup lang="ts">
import { ref, watch } from 'vue'
import { ArrowUpRight, ChevronDown, Network } from '@lucide/vue'

import {
  getWcvpProfile,
  getWcvpSourceUrl
} from '../../core/api/wcvpApi'

import type { WcvpProfile } from '../../core/api/wcvpApi'

const props = defineProps<{
  scientificName: string
}>()

const profile = ref<WcvpProfile | null>(null)

let requestId = 0

watch(
  () => props.scientificName,
  async name => {
    const current = ++requestId

    profile.value = null

    const result = await getWcvpProfile(name)
      .catch(() => null)

    if (current === requestId) {
      profile.value = result
    }
  },
  { immediate: true }
)
</script>

<template>
  <details v-if="profile" class="wcvp-taxonomy">
    <summary>
      <Network :size="19" />

      <span>Nomenclatura botânica</span>

      <small>
        {{ profile.synonyms.length }} sinônimo{{ profile.synonyms.length !== 1 ? 's' : '' }}
      </small>
      <ChevronDown class="expand-icon" :size="17" :stroke-width="1.5" />
    </summary>

    <div class="taxonomy-content">
      <div class="accepted-name">
        <span>Nome científico aceito pelo Kew</span>

        <strong>{{ profile.scientificName }}</strong>

        <small v-if="profile.authors">
          {{ profile.authors }}
        </small>
      </div>

      <dl>
        <div v-if="profile.family">
          <dt>Família</dt>
          <dd>{{ profile.family }}</dd>
        </div>

        <div v-if="profile.genus">
          <dt>Gênero</dt>
          <dd>{{ profile.genus }}</dd>
        </div>
      </dl>

      <div
        v-if="profile.synonyms.length"
        class="synonyms"
      >
        <span>Sinônimos científicos</span>

        <ul>
          <li
            v-for="name in profile.synonyms"
            :key="name"
          >
            {{ name }}
          </li>
        </ul>
      </div>

      <a
        :href="getWcvpSourceUrl(profile)"
        target="_blank"
        rel="noopener noreferrer"
        class="source"
      >
        Fonte: Kew WCVP · versão 16 · CC BY 3.0
        <ArrowUpRight :size="15" />
      </a>
    </div>
  </details>
</template>

<style scoped lang="scss">
.wcvp-taxonomy {
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  summary {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 16px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }

    small {
      margin-left: auto;
      color: var(--color-muted);
      font-size: 10px;
      font-family: var(--font-mono);
      font-weight: 400;
    }
  }

  &[open] summary {
    border-bottom: 1px solid var(--color-line);
  }
}

.taxonomy-content {
  display: grid;
  gap: 18px;
  padding: 18px;
}

.accepted-name {
  display: grid;
  gap: 5px;

  span {
    font-family: var(--font-mono);
    text-transform: uppercase;
    color: var(--color-muted);
    font-size: 9px;
  }

  strong {
    font-family: var(--font-serif);
    font-size: 29px;
    font-weight: 400;
    font-style: italic;
    overflow-wrap: anywhere;
  }

  small {
    font-size: 11px;
    color: var(--color-muted);
  }
}

dl {
  margin: 0;

  div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--color-line);
    font-size: 12px;
  }

  dt {
    color: var(--color-muted);
  }

  dd {
    margin: 0;
  }
}

.synonyms {
  display: grid;
  gap: 10px;

  > span {
    font-family: var(--font-mono);
    text-transform: uppercase;
    font-size: 10px;
    color: var(--color-muted);
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    max-height: 240px;
    overflow-y: auto;
    list-style: none;
  }

  li {
    padding: 6px 10px;
    border: 1px solid var(--color-line);
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 17px;
    overflow-wrap: anywhere;
  }
}

.source {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--color-muted);
  font-size: 10px;
}

.expand-icon {
  flex-shrink: 0;
  color: var(--color-muted);
  transition: transform 180ms ease;
}

.wcvp-taxonomy[open] .expand-icon {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: reduce) {
  .expand-icon {
    transition: none;
  }
}

</style>