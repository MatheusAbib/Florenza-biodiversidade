<script setup lang="ts">
import type { FigureDefinition } from './figures'

defineProps<{
  figure: FigureDefinition
  selected: string
}>()

const emit = defineEmits<{
  select: [id: string]
}>()
</script>

<template>
  <svg
    viewBox="0 0 640 370"
    class="scientific-diagram"
    :aria-label="figure.title"
    role="group"
  >
    <defs>
      <pattern id="scientific-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" stroke="#686B60" stroke-opacity=".08" />
      </pattern>
    </defs>

    <rect width="640" height="370" fill="#F3F1E7" />
    <rect width="640" height="370" fill="url(#scientific-grid)" />

    <g v-if="figure.id === 'cell'" stroke-linejoin="round">
      <rect x="100" y="35" width="440" height="300" rx="58" fill="#C6D875" stroke="#426B32" stroke-width="7" />
      <rect x="119" y="54" width="402" height="262" rx="42" fill="#EAE8DC" stroke="#A7B38A" stroke-width="4" />
      <rect x="253" y="85" width="175" height="202" rx="44" fill="#A6A2C7" fill-opacity=".55" stroke="#81799F" stroke-width="2" />
      <circle cx="205" cy="220" r="47" fill="#BD765C" stroke="#80513E" stroke-width="2" />
      <circle cx="205" cy="220" r="15" fill="#80513E" />

      <g v-for="(p, i) in [[170,100],[470,100],[475,180],[165,280]]" :key="i" :transform="`translate(${p[0]} ${p[1]})`">
        <ellipse rx="21" ry="35" fill="#A7B38A" stroke="#426B32" stroke-width="2" />
        <path v-for="y in [-18,-6,6,18]" :key="y" :d="`M-12 ${y}H12`" stroke="#426B32" stroke-width="2" />
      </g>

      <g v-for="(p,i) in [[205,145],[445,280]]" :key="i" :transform="`translate(${p[0]} ${p[1]})`">
        <ellipse rx="27" ry="13" fill="#D8AC77" stroke="#956D42" stroke-width="2" />
        <path d="M-20 0Q-15 -12 -10 0T0 0T10 0T20 0" fill="none" stroke="#956D42" stroke-width="2" />
      </g>
    </g>

    <g v-else-if="figure.id === 'photosynthesis'">
      <circle cx="320" cy="55" r="26" fill="#D8AC77" stroke="#956D42" stroke-width="2" />
      <g stroke="#956D42" stroke-width="2">
        <path v-for="angle in [0,45,90,135,180,225,270,315]" :key="angle" d="M320 18V8" :transform="`rotate(${angle} 320 55)`" />
      </g>

      <path d="M225 240C195 100 365 90 420 125C415 260 290 295 225 240Z" fill="#A7B38A" stroke="#426B32" stroke-width="3" />
      <path d="M210 275L390 145M260 240L250 185M300 210L350 225M345 177L340 140" fill="none" stroke="#426B32" stroke-width="2" />

      <g stroke="#686B60" stroke-width="2" fill="none">
        <path d="M320 88V115L313 105M320 115L327 105" />
        <path d="M125 140L235 170L225 160M235 170L222 174" />
        <path d="M125 275L230 235L216 234M230 235L222 246" />
        <path d="M410 170L515 140L502 137M515 140L505 150" />
        <path d="M390 235L515 275L505 263M515 275L501 279" />
      </g>

      <circle cx="90" cy="140" r="35" fill="#A6A2C7" />
      <circle cx="90" cy="275" r="35" fill="#91B5C5" />
      <circle cx="550" cy="140" r="35" fill="#C6D875" />
      <circle cx="550" cy="275" r="35" fill="#BD765C" />

      <g fill="#22251F" font-size="18" text-anchor="middle">
        <text x="90" y="146">CO₂</text>
        <text x="90" y="281">H₂O</text>
        <text x="550" y="146">O₂</text>
        <text x="550" y="281">C</text>
      </g>
    </g>

    <g v-else-if="figure.id === 'roots'">
      <rect x="20" y="135" width="600" height="200" fill="#D8AC77" fill-opacity=".2" />
      <path d="M20 135H620" stroke="#956D42" stroke-width="2" />
      <path d="M220 30V335M420 30V335" stroke="#BDBFB1" stroke-dasharray="4 5" />

      <g v-for="x in [120,320,520]" :key="x" :transform="`translate(${x} 135)`" stroke="#426B32" stroke-width="2">
        <path d="M0 0V-95" fill="none" />
        <path d="M0 -40Q-70 -45 -65 -80Q-10 -85 0 -40Z" fill="#A7B38A" />
        <path d="M0 -65Q65 -60 60 -105Q15 -100 0 -65Z" fill="#C6D875" />
      </g>

      <g fill="none" stroke="#956D42" stroke-linecap="round">
        <path d="M120 135Q115 220 120 315" stroke-width="7" />
        <path d="M120 165Q80 185 65 230M120 195Q160 210 180 250M118 235Q85 260 85 295M120 270L150 300" stroke-width="3" />

        <path v-for="(x,i) in [245,270,295,320,345,370,395]" :key="i" :d="`M320 135Q${x} 220 ${x} ${290+(i%2)*25}`" stroke-width="3" />

        <path d="M520 135Q510 210 520 310" stroke-width="4" />
        <path d="M520 85Q455 145 465 260M520 105Q575 150 580 285M520 125Q480 170 490 300M520 115Q550 175 550 310" stroke-width="3" />
      </g>
    </g>

    <g v-else-if="figure.id === 'flower'" stroke-linejoin="round">
      <path d="M320 265V345" stroke="#426B32" stroke-width="16" />
      <path d="M320 270Q140 240 160 70Q260 70 320 270Z" fill="#A6A2C7" stroke="#81799F" stroke-width="2" />
      <path d="M320 270Q500 240 480 70Q380 70 320 270Z" fill="#A6A2C7" stroke="#81799F" stroke-width="2" />
      <path d="M320 275Q230 300 195 235Q275 230 320 275Z" fill="#A7B38A" stroke="#426B32" stroke-width="2" />
      <path d="M320 275Q410 300 445 235Q365 230 320 275Z" fill="#A7B38A" stroke="#426B32" stroke-width="2" />

      <g v-for="x in [260,380]" :key="x">
        <path :d="`M320 260Q${x} 190 ${x} 105`" fill="none" stroke="#956D42" stroke-width="5" />
        <ellipse :cx="x" cy="95" rx="14" ry="28" fill="#D8AC77" stroke="#956D42" stroke-width="2" />
      </g>

      <path d="M320 210V55" stroke="#426B32" stroke-width="14" />
      <ellipse cx="320" cy="55" rx="26" ry="12" fill="#BD765C" stroke="#80513E" stroke-width="2" />
      <ellipse cx="320" cy="240" rx="44" ry="46" fill="#C6D875" stroke="#426B32" stroke-width="3" />
      <ellipse cx="320" cy="240" rx="30" ry="32" fill="#F3F1E7" stroke="#426B32" />

      <g v-for="(p,i) in [[305,225],[335,225],[305,250],[335,250]]" :key="i">
        <ellipse :cx="p[0]" :cy="p[1]" rx="8" ry="10" fill="#BD765C" stroke="#80513E" />
      </g>
    </g>

    <g v-else-if="figure.id === 'leaf'">
      <rect x="70" y="60" width="500" height="12" rx="4" fill="#426B32" />

      <g v-for="i in 10" :key="i" stroke="#686B60" stroke-width=".8">
        <rect :x="70+(i-1)*50" y="72" width="50" height="40" rx="8" fill="#A7B38A" />
        <rect :x="70+(i-1)*50" y="112" width="48" height="78" rx="20" fill="#C6D875" />
        <rect v-if="i !== 5 && i !== 6" :x="70+(i-1)*50" y="275" width="50" height="32" rx="8" fill="#A7B38A" />
      </g>

      <g v-for="i in 8" :key="i">
        <ellipse :cx="95+(i-1)*62" :cy="215+(i%2)*35" rx="24" ry="17" fill="#A7B38A" stroke="#686B60" />
      </g>

      <ellipse cx="420" cy="205" rx="60" ry="43" fill="#DAD8CB" stroke="#686B60" stroke-width="2" />
      <ellipse cx="420" cy="190" rx="35" ry="15" fill="#91B5C5" stroke="#686B60" />
      <ellipse cx="420" cy="220" rx="35" ry="15" fill="#BD765C" stroke="#80513E" />

      <ellipse cx="302" cy="290" rx="16" ry="27" fill="#A6A2C7" stroke="#81799F" />
      <ellipse cx="338" cy="290" rx="16" ry="27" fill="#A6A2C7" stroke="#81799F" />
      <path d="M320 320V345" stroke="#686B60" stroke-width="2" stroke-dasharray="3 3" />
    </g>

    <g v-else-if="figure.id === 'generations'">
      <g fill="none" stroke="#686B60" stroke-width="2">
        <path d="M395 55Q465 55 480 83L470 76M480 83L480 70" />
        <path d="M500 140V210L493 199M500 210L507 199" />
        <path d="M480 280Q440 310 395 310L407 303M395 310L407 317" />
        <path d="M245 310Q180 310 160 280L170 286M160 280V293" />
        <path d="M140 220V150L133 161M140 150L147 161" />
        <path d="M160 83Q180 55 245 55L233 48M245 55L233 62" />
      </g>

      <g v-for="part in figure.parts" :key="part.id">
        <rect :x="part.x-75" :y="part.y-28" width="150" height="56" rx="3" :fill="part.color" stroke="#686B60" />
        <text :x="part.x" :y="part.y+4" text-anchor="middle" font-size="13" fill="#22251F">{{ part.name }}</text>
      </g>

      <text x="320" y="175" text-anchor="middle" font-size="15" fill="#686B60">Alternância</text>
      <text x="320" y="197" text-anchor="middle" font-size="15" fill="#686B60">de gerações</text>
    </g>

    <g v-else-if="figure.id === 'araceae'">
      <path d="M320 260V345" stroke="#426B32" stroke-width="15" />
      <path d="M320 280C80 245 135 45 320 25C510 85 480 245 320 280Z" fill="#A7B38A" stroke="#426B32" stroke-width="3" />
      <path d="M320 280Q215 155 320 25" fill="none" stroke="#426B32" stroke-width="2" />
      <rect x="310" y="65" width="50" height="185" rx="25" fill="#D8AC77" stroke="#956D42" stroke-width="2" />

      <g v-for="i in 12" :key="i">
        <circle v-for="x in [320,335,350]" :key="x" :cx="x" :cy="82+i*12" r="5" fill="#BD765C" stroke="#956D42" stroke-width=".8" />
      </g>
    </g>

    <g v-else-if="figure.id === 'asteraceae'" transform="translate(320 180)">
      <ellipse v-for="angle in 16" :key="`b${angle}`" cy="-95" rx="24" ry="70" fill="#A7B38A" stroke="#426B32" :transform="`rotate(${angle*22.5})`" />
      <ellipse v-for="angle in 16" :key="`p${angle}`" cy="-94" rx="18" ry="65" fill="#D8AC77" stroke="#956D42" :transform="`rotate(${angle*22.5})`" />
      <circle r="78" fill="#BD765C" stroke="#80513E" stroke-width="2" />

      <circle v-for="i in 110" :key="i" :cx="7*Math.sqrt(i)*Math.cos(i*2.39996)" :cy="7*Math.sqrt(i)*Math.sin(i*2.39996)" r="3.2" fill="#D8AC77" stroke="#80513E" stroke-width=".6" />
    </g>

    <g v-else-if="figure.id === 'succession'">
      <rect x="20" y="245" width="600" height="65" fill="#D8AC77" fill-opacity=".5" />
      <path d="M20 245H620" stroke="#956D42" stroke-width="2" />

      <g v-for="x in [160,320,480]" :key="x">
        <path :d="`M${x} 35V310`" stroke="#BDBFB1" stroke-dasharray="4 5" />
      </g>

      <g v-for="x in [50,90,130,185,220,255,290,350,390,440,510,580]" :key="x" :transform="`translate(${x} 245)`">
        <path d="M0 0Q-18 -20 -12 -35Q0 -25 0 0M0 0Q15 -35 20 -45Q25 -20 0 0" fill="#C6D875" stroke="#426B32" />
      </g>

      <g v-for="x in [365,430]" :key="x">
        <path :d="`M${x} 245V175`" stroke="#956D42" stroke-width="5" />
        <circle :cx="x" cy="165" r="38" fill="#A7B38A" stroke="#426B32" />
      </g>

      <g v-for="(x,i) in [510,560,600]" :key="x">
        <path :d="`M${x} 245V${95+i*18}`" stroke="#956D42" stroke-width="8" />
        <ellipse :cx="x" :cy="90+i*18" rx="38" ry="55" fill="#426B32" fill-opacity=".85" stroke="#426B32" />
      </g>
    </g>

    <g v-else-if="figure.id === 'fragmentation'">
      <rect x="30" y="25" width="580" height="145" fill="#D8AC77" fill-opacity=".35" stroke="#BDBFB1" />
      <rect x="30" y="200" width="580" height="145" fill="#D8AC77" fill-opacity=".35" stroke="#BDBFB1" />

      <g v-for="offset in [0,175]" :key="offset" :transform="`translate(0 ${offset})`">
        <path d="M65 65Q120 20 190 65L225 110Q170 160 85 145Z" fill="#426B32" />
        <path d="M415 55Q510 15 570 70L580 140Q480 170 410 115Z" fill="#426B32" />
      </g>

      <path d="M190 280Q300 215 430 275" fill="none" stroke="#A7B38A" stroke-width="42" />
      <path d="M190 280Q300 215 430 275" fill="none" stroke="#426B32" stroke-width="2" stroke-dasharray="5 5" />

      <text x="320" y="50" text-anchor="middle" font-size="13" fill="#686B60">Habitat fragmentado</text>
      <text x="320" y="225" text-anchor="middle" font-size="13" fill="#686B60">Conectividade ecológica</text>
    </g>

    <g
      v-for="(part,index) in figure.parts"
      :key="part.id"
      :transform="`translate(${part.x} ${part.y})`"
      class="diagram-marker"
      :class="{ active: selected === part.id }"
      role="button"
      tabindex="0"
      :aria-label="part.name"
      :aria-pressed="selected === part.id"
      @click="emit('select', part.id)"
      @keydown.enter.prevent="emit('select', part.id)"
      @keydown.space.prevent="emit('select', part.id)"
    >
      <circle r="19" class="marker-halo" />
      <circle r="13" class="marker-circle" />
      <text y="4" text-anchor="middle">{{ index + 1 }}</text>
    </g>
  </svg>
</template>

<style scoped lang="scss">
.scientific-diagram {
  display: block;
  width: 100%;
  height: auto;
  font-family: var(--font-body);
}

.diagram-marker {
  cursor: pointer;
  outline: none;

  .marker-halo {
    fill: #F3F1E7;
    opacity: .45;
  }

  .marker-circle {
    fill: #F3F1E7;
    stroke: #22251F;
    stroke-width: 1.5;
    transition: fill 180ms ease;
  }

  text {
    fill: #22251F;
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    pointer-events: none;
  }

  &.active,
  &:hover,
  &:focus-visible {
    .marker-circle {
      fill: #22251F;
    }

    text {
      fill: #F3F1E7;
    }

    .marker-halo {
      fill: #C6D875;
      opacity: .9;
    }
  }
}
</style>