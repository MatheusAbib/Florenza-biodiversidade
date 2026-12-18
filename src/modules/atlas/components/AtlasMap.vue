<script setup lang="ts">
import {
  onMounted,
  onBeforeUnmount,
  ref,
  watch
} from 'vue'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { Map as MapInstance } from 'maplibre-gl'
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from 'geojson'
import { bbox } from '@turf/turf'
import {
  Plus,
  Minus,
  Globe,
  Layers,
  Maximize,
  Minimize,
  LoaderCircle,
  Info
} from '@lucide/vue'
import { getOccurrenceTiles } from '../../../core/api/atlasApi'
import 'maplibre-gl/dist/maplibre-gl.css'

maplibregl.setWorkerUrl(workerUrl)

const props = defineProps<{
  taxonKey: number | null
}>()

const emit = defineEmits<{
  reset: []
}>()

const container = ref<HTMLDivElement | null>(null)
const countryError = ref('')

type CountryFeature = Feature<Polygon | MultiPolygon>

let countryData: FeatureCollection<Polygon | MultiPolygon> | null = null
let countryRequest = 0

const countrySource = 'selected-country'
const countryFill = 'selected-country-fill'
const countryOutline = 'selected-country-outline'

async function loadCountries() {
  if (countryData) return countryData

  const response = await fetch(
    `${import.meta.env.BASE_URL}data/world-countries.geojson`
  )

  if (!response.ok) {
    throw new Error('Falha ao carregar limites geográficos.')
  }

  countryData = await response.json() as FeatureCollection<Polygon | MultiPolygon>

  return countryData
}

function clearCountry() {
  countryRequest++
  countryError.value = ''

  if (!map) return

  if (map.getLayer(countryOutline)) map.removeLayer(countryOutline)
  if (map.getLayer(countryFill)) map.removeLayer(countryFill)
  if (map.getSource(countrySource)) map.removeSource(countrySource)
}

async function focusCountry(code: string): Promise<boolean> {
  clearCountry()

  const request = countryRequest

  if (!map || !ready.value) {
    countryError.value = 'Aguarde o carregamento do mapa.'
    return false
  }

  try {
    const data = await loadCountries()

    if (request !== countryRequest || !map) return false

    const feature = data.features.find(item => {
      const properties = item.properties ?? {}

      return [
        properties.ISO_A2,
        properties.ISO_A2_EH,
        properties.WB_A2
      ].includes(code)
    })

    if (!feature) {
      countryError.value =
        'Os limites deste país ou território não estão disponíveis.'
      return false
    }

    let geometry: CountryFeature = feature

    if (feature.geometry.type === 'MultiPolygon') {
      const polygons = feature.geometry.coordinates

      const largest = [...polygons].sort((a, b) => {
        const first = bbox({
          type: 'Polygon',
          coordinates: a
        })

        const second = bbox({
          type: 'Polygon',
          coordinates: b
        })

        const size = (bounds: number[]) =>
          ((bounds[2] ?? 0) - (bounds[0] ?? 0)) *
          ((bounds[3] ?? 0) - (bounds[1] ?? 0))

        return size(second) - size(first)
      })[0]

      if (largest) {
        geometry = {
          ...feature,
          geometry: {
            type: 'Polygon',
            coordinates: largest
          }
        }
      }
    }

    const bounds = bbox(geometry)

    const west = bounds[0]
    const south = bounds[1]
    const east = bounds[2]
    const north = bounds[3]

    if (
      west === undefined ||
      south === undefined ||
      east === undefined ||
      north === undefined ||
      !bounds.every(Number.isFinite)
    ) {
      throw new Error('Limites geográficos inválidos.')
    }

    map.addSource(countrySource, {
      type: 'geojson',
      data: feature
    })

    map.addLayer({
      id: countryFill,
      type: 'fill',
      source: countrySource,
      paint: {
        'fill-color': '#C6D875',
        'fill-opacity': 0.12
      }
    }, map.getLayer(occurrenceLayer) ? occurrenceLayer : undefined)

    map.addLayer({
      id: countryOutline,
      type: 'line',
      source: countrySource,
      paint: {
        'line-color': '#426B32',
        'line-width': 2,
        'line-opacity': 0.9
      }
    })

    map.fitBounds(
      [[west, south], [east, north]],
      {
        padding: 50,
        maxZoom: 8,
        duration: 900
      }
    )

    return true
  } catch {
    if (request === countryRequest) {
      countryError.value =
        'Não foi possível localizar este território no mapa.'
    }

    return false
  }
}

defineExpose({
  focusCountry,
  resetMap
})
const ready = ref(false)
const error = ref('')
const visible = ref(true)
const expanded = ref(false)
const zoom = ref(1.3)

let map: MapInstance | null = null
let observer: ResizeObserver | null = null

const occurrenceSource = 'gbif-occurrences'
const occurrenceLayer = 'gbif-distribution'

function updateOccurrenceLayer() {
  if (!map || !ready.value) return

  if (map.getLayer(occurrenceLayer)) {
    map.removeLayer(occurrenceLayer)
  }

  if (map.getSource(occurrenceSource)) {
    map.removeSource(occurrenceSource)
  }

  if (!props.taxonKey) return

  map.addSource(occurrenceSource, {
    type: 'raster',
    tiles: [getOccurrenceTiles(props.taxonKey)],
    tileSize: 256,
    maxzoom: 8,
    attribution: '<a href="https://www.gbif.org/" target="_blank" rel="noopener noreferrer">GBIF</a>'
  })

  map.addLayer({
    id: occurrenceLayer,
    type: 'raster',
    source: occurrenceSource,
    layout: {
      visibility: visible.value ? 'visible' : 'none'
    },
    paint: {
      'raster-opacity': 1,
      'raster-contrast': 0.35,
      'raster-saturation': 0.25,
      'raster-fade-duration': 0,
      'raster-resampling': 'nearest'
    }
  })
}

function toggleOccurrences() {
  visible.value = !visible.value

  if (map?.getLayer(occurrenceLayer)) {
    map.setLayoutProperty(
      occurrenceLayer,
      'visibility',
      visible.value ? 'visible' : 'none'
    )
  }
}

function resetMap() {
  clearCountry()
  emit('reset')

  map?.easeTo({
    center: [0, 15],
    zoom: 1.3,
    bearing: 0,
    pitch: 0,
    duration: 500
  })
}

function toggleExpanded() {
  expanded.value = !expanded.value

  requestAnimationFrame(() => map?.resize())
}

function handleKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && expanded.value) {
    toggleExpanded()
  }
}

watch(() => props.taxonKey, () => {
  clearCountry()
  visible.value = true
  updateOccurrenceLayer()
})

onMounted(() => {
  if (!container.value) return

  try {
    const instance = new maplibregl.Map({
      container: container.value,
      center: [0, 15],
      zoom: 1.3,
      minZoom: 1,
      maxZoom: 18,
      renderWorldCopies: true,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      style: 'https://tiles.openfreemap.org/styles/positron'
    })

    map = instance

    instance.addControl(
      new maplibregl.AttributionControl({
        compact: true
      }),
      'bottom-right'
    )

    instance.addControl(
      new maplibregl.ScaleControl({
        maxWidth: 100,
        unit: 'metric'
      }),
      'bottom-left'
    )

    instance.touchZoomRotate.disableRotation()

    instance.on('load', () => {
      ready.value = true
      error.value = ''
      updateOccurrenceLayer()
    })

    instance.on('zoom', () => {
      zoom.value = map?.getZoom() ?? 1.3
    })

    instance.on('error', event => {
      console.error(event.error)

      error.value =
        'Alguns dados cartográficos não puderam ser carregados.'
    })

    observer = new ResizeObserver(() => {
      map?.resize()
    })

    observer.observe(container.value)

    window.addEventListener('keydown', handleKey)
  } catch {
    error.value =
      'Não foi possível inicializar o mapa neste dispositivo.'
  }
})

onBeforeUnmount(() => {
  countryRequest++
  observer?.disconnect()
  window.removeEventListener('keydown', handleKey)
  map?.remove()
  map = null
})
</script>

<template>
  <div
    class="atlas-map"
    :class="{ expanded }"
  >
    <header class="map-header">
      <div>
        <Globe :size="18" :stroke-width="1.5" />
        <span>Mapa de ocorrências</span>
      </div>

      <button
        type="button"
        :aria-label="expanded ? 'Reduzir mapa' : 'Expandir mapa'"
        @click="toggleExpanded"
      >
        <Minimize v-if="expanded" :size="19" />
        <Maximize v-else :size="19" />
      </button>
    </header>

    <div class="map-viewport">
      <div
        ref="container"
        class="map-container"
        aria-label="Mapa interativo da biodiversidade vegetal"
      />

      <div v-if="!ready && !error" class="map-loading">
        <LoaderCircle :size="26" class="spinner" />
        <span>Carregando cartografia</span>
      </div>

      <div v-if="ready" class="map-controls">
        <button
          type="button"
          aria-label="Aproximar mapa"
          @click="map?.zoomIn()"
        >
          <Plus :size="22" />
        </button>

        <button
          type="button"
          aria-label="Afastar mapa"
          @click="map?.zoomOut()"
        >
          <Minus :size="22" />
        </button>

        <button
          type="button"
          aria-label="Restaurar visão mundial"
          @click="resetMap"
        >
          <Globe :size="20" />
        </button>
      </div>

      <div
        v-if="ready && taxonKey && visible"
        class="map-legend"
      >
        <span class="legend-dot" />
        <span>Ocorrências documentadas</span>
      </div>
    </div>

    <footer class="map-footer">
      <button
        type="button"
        :disabled="!taxonKey || !ready"
        :aria-pressed="visible"
        :class="{ active: taxonKey && visible }"
        @click="toggleOccurrences"
      >
        <Layers :size="17" />
        Ocorrências
      </button>

      <span>Nível {{ zoom.toFixed(1) }}</span>
    </footer>

    <div v-if="countryError" class="map-error" role="status">
      <Info :size="17" />
      {{ countryError }}
    </div>

    <div v-if="error" class="map-error" role="status">
      <Info :size="17" />
      {{ error }}
    </div>
  </div>
</template>

<style scoped lang="scss">
.atlas-map {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--color-ink);
  background: var(--color-surface);

  &.expanded {
    position: fixed;
    inset: 0;
    z-index: 500;
    padding-top: env(safe-area-inset-top, 0px);
    padding-bottom: env(safe-area-inset-bottom, 0px);

    .map-viewport {
      flex: 1;
      height: auto;
      min-height: 0;
    }
  }
}

.map-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 46px;
  padding-left: 14px;
  background: var(--color-ink);
  color: var(--color-canvas);

  > div {
    display: flex;
    align-items: center;
    gap: 9px;
    font-family: var(--font-mono);
    font-size: 10px;
    text-transform: uppercase;
  }

  button {
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    border: 0;
    border-left: 1px solid var(--color-muted);
    background: transparent;
    color: inherit;
  }
}

.map-viewport {
  position: relative;
  height: clamp(340px, 58vh, 620px);
  overflow: hidden;
  background: var(--color-mineral);
}

.map-container {
  position: absolute;
  inset: 0;
}

.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  background: var(--color-mineral);
  font-family: var(--font-mono);
  font-size: 11px;
}

.map-controls {
  position: absolute;
  top: 12px;
  right: 12px;
  display: grid;
  border: 1px solid var(--color-line);
  background: var(--color-surface);

  button {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--color-ink);

    &:not(:last-child) {
      border-bottom: 1px solid var(--color-line);
    }
  }
}

.map-legend {
  position: absolute;
  bottom: 38px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  font-size: 10px;
  pointer-events: none;
}

.legend-dot {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  border: 1px solid #234d2b;
  border-radius: 50%;
  background: #397b40;
}

.map-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border-top: 1px solid var(--color-line);

  button {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 38px;
    padding: 8px 12px;
    border: 1px solid var(--color-line);
    background: transparent;
    font-size: 12px;

    &.active {
      background: var(--color-primary);
      border-color: var(--color-ink);
    }
  }

  > span {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--color-muted);
  }
}

.map-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border-top: 1px solid var(--color-terracotta);
  font-size: 11px;
  line-height: 1.5;

  svg {
    flex-shrink: 0;
  }
}

:deep(.maplibregl-ctrl-attrib) {
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: 10px;
}

:deep(.maplibregl-ctrl-scale) {
  background: var(--color-surface);
  color: var(--color-ink);
  border-color: var(--color-ink);
  font-family: var(--font-mono);
  font-size: 10px;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (hover: hover) {
  .map-controls button:hover {
    background: var(--color-primary);
  }
}
</style>
