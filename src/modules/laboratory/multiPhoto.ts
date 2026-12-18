import type { HybridPrediction } from './recognitionFusion'

export function combinePhotographs(photos: HybridPrediction[][]): HybridPrediction[] {
  if (photos.length <= 1) return photos[0] ?? []
  const entries = new Map<string, { prediction: HybridPrediction; weight: number; count: number }>()
  for (const photo of photos) {
    const seen = new Set<string>()
    photo.forEach((prediction, index) => {
      const key = prediction.species.wcvpId || prediction.species.name.normalize('NFKC').toLowerCase().trim()
      if (seen.has(key)) return
      seen.add(key)
      const entry = entries.get(key) ?? { prediction, weight: 0, count: 0 }
      entry.weight += 1 / (index + 1)
      entry.count++
      entries.set(key, entry)
    })
  }
  return [...entries.values()].sort((a, b) => b.weight - a.weight).slice(0, 12).map(({ prediction, count }) => ({ ...prediction, consistent: prediction.consistent && count === photos.length }))
}

