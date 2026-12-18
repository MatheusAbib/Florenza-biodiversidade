<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
    accent?: boolean
    detailed?: boolean
  }>(),
  {
    size: 40,
    accent: true,
    detailed: true
  }
)

const angles = [0, 60, 120, 180, 240, 300]
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 120 120"
    :width="size"
    :height="size"
    fill="none"
    aria-hidden="true"
    class="florenza-logo"
  >
    <g
      transform="translate(60 60)"
      stroke="currentColor"
      stroke-width="2.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle
        v-if="detailed"
        r="49"
        stroke-dasharray="2 5"
        opacity=".65"
      />

      <ellipse
        v-for="angle in angles"
        :key="angle"
        cy="-23"
        rx="12"
        ry="24"
        :transform="`rotate(${angle})`"
      />

      <circle
        r="9"
        :fill="accent ? 'var(--color-primary, #C6D875)' : 'none'"
      />

      <circle
        r="3"
        fill="currentColor"
        stroke="none"
      />

      <path
        v-if="detailed"
        d="M-58 0H-53M53 0H58M0 -58V-53M0 53V58"
      />
    </g>
  </svg>
</template>

<style scoped>
.florenza-logo {
  display: block;
  flex-shrink: 0;
  overflow: visible;
}
</style>