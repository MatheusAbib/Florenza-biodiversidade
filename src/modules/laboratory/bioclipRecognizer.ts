export interface BioCLIPPrediction {
  rank: number
  taxonId: string
  scientificName: string
  family: string | null
  genus: string | null
  similarity: number
}

export interface BioCLIPResult {
  model: string
  indexedSpecies: number
  scope: string
  durationMs: number
  predictions: BioCLIPPrediction[]
  directedPredictions?: { scientificName: string; similarity: number; rank: number }[]
}

const baseURL = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '')

export async function recognizeBioCLIP(
  image: Blob,
  signal?: AbortSignal,
  candidates: string[] = []
): Promise<BioCLIPResult> {
  const controller = new AbortController()

  const abort = () => controller.abort()

  if (signal?.aborted) {
    controller.abort()
  }

  signal?.addEventListener('abort', abort, { once: true })

  const timeout = setTimeout(abort, 95000)

  try {
    const response = await fetch(
      `${baseURL}/recognition/bioclip?${new URLSearchParams({ candidates: JSON.stringify([...new Set(candidates)].slice(0, 40)) })}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': image.type || 'image/jpeg'
        },
        body: image,
        signal: controller.signal
      }
    )

    if (!response.ok) {
      throw new Error(`BioCLIP indisponível (${response.status}).`)
    }

    return await response.json() as BioCLIPResult
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
