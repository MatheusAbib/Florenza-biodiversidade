<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  text: string
  query?: string
}>(), {
  query: ''
})

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

const segments = computed(() => {
  const text = props.text
  const query = normalize(props.query.trim())

  if (!query) {
    return [{ text, highlighted: false }]
  }

  const normalizedText = normalize(text)
  const result: { text: string; highlighted: boolean }[] = []

  let cursor = 0
  let index = normalizedText.indexOf(query)

  while (index !== -1) {
    if (index > cursor) {
      result.push({
        text: text.slice(cursor, index),
        highlighted: false
      })
    }

    result.push({
      text: text.slice(index, index + query.length),
      highlighted: true
    })

    cursor = index + query.length
    index = normalizedText.indexOf(query, cursor)
  }

  if (cursor < text.length) {
    result.push({
      text: text.slice(cursor),
      highlighted: false
    })
  }

  return result
})
</script>

<template>
  <template v-for="(segment, index) in segments" :key="index">
    <mark v-if="segment.highlighted" class="search-highlight">{{ segment.text }}</mark><template v-else>{{ segment.text }}</template>
  </template>
</template>

<style scoped lang="scss">
.search-highlight {
  padding: 0;
  color: inherit;
  font: inherit;
  background: linear-gradient(
    177deg,
    transparent 10%,
    var(--color-primary) 12%,
    var(--color-primary) 86%,
    transparent 89%
  );
  border-radius: 2px 1px 3px 1px;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
</style>