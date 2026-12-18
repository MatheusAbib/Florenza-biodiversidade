import { onBeforeUnmount, ref } from 'vue'
import {
  getAtlasSpecies,
  getAtlasTaxon,
  getAtlasStatistics
} from '../../../core/api/atlasApi'
import type {
  AtlasSpecies,
  AtlasStatistics
} from '../../../core/types/atlas'

export function useAtlas() {
  const species = ref<AtlasSpecies | null>(null)
  const statistics = ref<AtlasStatistics | null>(null)
  const loading = ref(false)
  const error = ref('')

  let controller: AbortController | null = null

  function clearSpecies() {
    controller?.abort()
    controller = null
    species.value = null
    statistics.value = null
    loading.value = false
    error.value = ''
  }

  async function selectSpecies(
    selection: AtlasSpecies | number | string
  ) {
    controller?.abort()

    const current = new AbortController()

    controller = current
    statistics.value = null
    error.value = ''
    loading.value = true

    species.value =
      typeof selection === 'object' ? selection : null

    try {
      const item = typeof selection === 'number'
        ? await getAtlasSpecies(selection, current.signal)
        : typeof selection === 'string'
          ? await getAtlasTaxon(selection, current.signal)
          : selection

      if (current.signal.aborted) return

      species.value = item

      if (item.key === null) return

      const result = await getAtlasStatistics(
        item.key,
        current.signal
      )

      if (current.signal.aborted) return

      statistics.value = result
    } catch {
      if (!current.signal.aborted) {
        error.value =
          'Não foi possível carregar todos os dados da espécie.'
      }
    } finally {
      if (controller === current) {
        loading.value = false
      }
    }
  }

  onBeforeUnmount(() => controller?.abort())

  return {
    species,
    statistics,
    loading,
    error,
    selectSpecies,
    clearSpecies
  }
}