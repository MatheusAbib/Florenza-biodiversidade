<script setup lang="ts">
defineProps<{
  variant: string
}>()
</script>

<template>
  <svg
    viewBox="0 0 320 180"
    fill="none"
    class="botanical-illustration"
    aria-hidden="true"
  >
    <g stroke="currentColor" stroke-width=".6" opacity=".15">
      <path v-for="x in 15" :key="`x-${x}`" :d="`M${x * 20} 0V180`" />
      <path v-for="y in 8" :key="`y-${y}`" :d="`M0 ${y * 20}H320`" />
    </g>

    <g stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
      <template v-if="variant === 'reino-vegetal'">
        <path d="M160 160V20M160 140L75 55M160 115L245 35" />
        <path d="M160 140C85 145 48 104 75 55C132 59 157 92 160 140Z" fill="currentColor" fill-opacity=".07" />
        <path d="M160 115C160 54 202 24 245 35C247 88 212 118 160 115Z" fill="currentColor" fill-opacity=".07" />
        <path d="M160 75C124 49 131 20 160 8C190 23 194 50 160 75Z" fill="currentColor" fill-opacity=".07" />
        <path d="M101 81L94 112M120 100L143 91M190 85L181 57M211 65L232 71" />
        <circle cx="160" cy="90" r="76" stroke-dasharray="3 6" opacity=".4" />
      </template>

      <template v-else-if="variant === 'familias-botanicas'">
        <path d="M160 160V110M160 110H65V65M160 110V65M160 110H255V65" />
        <circle cx="160" cy="160" r="5" fill="currentColor" />
        <g v-for="x in [65, 160, 255]" :key="x" :transform="`translate(${x} 45)`">
          <ellipse
            v-for="angle in [0, 60, 120, 180, 240, 300]"
            :key="angle"
            cx="0"
            cy="-16"
            rx="8"
            ry="18"
            :transform="`rotate(${angle})`"
            fill="currentColor"
            fill-opacity=".05"
          />
          <circle r="7" />
        </g>
      </template>

      <template v-else-if="variant === 'morfologia'">
        <path d="M160 145V48M160 145L140 170M160 145L180 170M160 145V175M160 154L122 163M160 154L198 163" />
        <path d="M160 112C90 110 82 76 85 62C135 62 160 85 160 112Z" />
        <path d="M160 92C210 94 238 62 230 43C180 48 160 65 160 92Z" />
        <path d="M85 62L160 112M230 43L160 92" />
        <g transform="translate(160 34)">
          <ellipse
            v-for="angle in [0, 72, 144, 216, 288]"
            :key="angle"
            cy="-13"
            rx="8"
            ry="16"
            :transform="`rotate(${angle})`"
          />
          <circle r="6" fill="currentColor" fill-opacity=".2" />
        </g>
        <path d="M15 145H305M40 140V150M280 140V150" stroke-dasharray="3 4" />
      </template>

      <template v-else-if="variant === 'biomas'">
        <circle cx="245" cy="40" r="22" />
        <path d="M0 125L75 40L145 125L210 65L320 145" fill="currentColor" fill-opacity=".06" />
        <path d="M0 145Q80 115 160 145T320 145M0 160Q80 135 160 160T320 160" />
        <g v-for="x in [35, 110, 185, 275]" :key="x" :transform="`translate(${x} 125)`">
          <path d="M0 20V-30M-18 0L0 -35L18 0ZM-15 -15L0 -48L15 -15Z" fill="currentColor" fill-opacity=".08" />
        </g>
      </template>

      <template v-else-if="variant === 'conservacao'">
        <path d="M160 15L240 45V90C240 130 202 153 160 170C118 153 80 130 80 90V45Z" />
        <path d="M160 145V55M160 115C105 110 105 65 110 60C145 60 160 85 160 115ZM160 95C160 55 185 40 215 45C215 80 190 95 160 95Z" fill="currentColor" fill-opacity=".06" />
        <path d="M110 60L160 115M215 45L160 95" />
      </template>

      <template v-else>
        <path d="M160 45C120 15 75 20 35 35V145C75 130 120 130 160 155C200 130 245 130 285 145V35C245 20 200 15 160 45Z" />
        <path d="M160 45V155" />
        <path v-for="y in [65, 80, 95, 110]" :key="y" :d="`M55 ${y}Q100 ${y - 12} 140 ${y + 5}`" />
        <path d="M220 120V55M220 100C180 95 185 60 190 55C220 60 220 85 220 100ZM220 85C220 55 245 45 260 50C260 75 240 85 220 85Z" />
      </template>
    </g>
  </svg>
</template>

<style scoped lang="scss">
.botanical-illustration {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
}
</style>