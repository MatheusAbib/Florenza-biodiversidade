import { getBackendBotanicalProfile } from '../../core/api/backendBotanicalApi'
import type { HybridPrediction } from './recognitionFusion'

export async function recognizeOfficial(
  image: Blob,
  signal: AbortSignal
): Promise<HybridPrediction[]> {
  const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

  const response = await fetch(`${base}/recognition/plantnet-official`, {
    method: 'POST',
    headers: {
      'Content-Type': image.type || 'image/jpeg'
    },
    body: image,
    signal
  })

  if (!response.ok) {
    throw new Error(`Pl@ntNet oficial (${response.status})`)
  }

  const data = await response.json() as {
    predictions: {
      scientificName: string
      family: string
      score: number
    }[]
  }

  const rows = await Promise.all(
    data.predictions.slice(0, 8).map(async (row): Promise<HybridPrediction> => {
      const profile = await getBackendBotanicalProfile(
        row.scientificName
      ).catch(() => null)

      const taxon = profile?.taxon

      return {
        species: {
          idx: -1,
          ...(taxon ? { wcvpId: taxon.id } : {}),
          name: taxon?.scientific_name ?? row.scientificName,
          english: '',
          family: taxon?.family ?? row.family
        },
        source: 'plantnet-official',
        confidence: row.score,
        evidence: [],
        consensus: false,
        consistent: false
      }
    })
  )

  return rows.filter((row, index) =>
    rows.findIndex(other =>
      other.species.name.toLowerCase() ===
      row.species.name.toLowerCase()
    ) === index
  )
}