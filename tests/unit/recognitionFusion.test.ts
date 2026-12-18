import { describe, expect, it } from 'vitest'
import { fuseRecognition } from '../../src/modules/laboratory/recognitionFusion'
import type { PlantPrediction } from '../../src/modules/laboratory/plantRecognizer'

function prediction(
  name: string,
  confidence: number
): PlantPrediction {
  return {
    species: {
      idx: 0,
      name,
      english: '',
      family: ''
    },
    confidence
  }
}

describe('Reconhecimento híbrido', () => {
  it('consolida a mesma espécie sem duplicação', () => {
    const sunflower = prediction('Helianthus annuus', 0.85)

    const result = fuseRecognition([
      {
        source: 'plantid',
        views: [[sunflower], [sunflower]]
      },
      {
        source: 'plantnet',
        views: [[sunflower], [sunflower]]
      }
    ])

    expect(result.predictions).toHaveLength(1)
    expect(result.predictions[0]?.consensus).toBe(true)
    expect(result.predictions[0]?.consistent).toBe(true)
    expect(result.predictions[0]?.evidence).toHaveLength(2)
  })

  it('mantém resultados divergentes como hipóteses', () => {
    const result = fuseRecognition([
      {
        source: 'plantid',
        views: [[prediction('Rhynchostylis retusa', 0.317)]]
      },
      {
        source: 'plantnet',
        views: [[prediction('Verbena incompta', 0.047)]]
      }
    ])

    expect(result.predictions).toHaveLength(2)
    expect(
      result.predictions.every(item => !item.consistent)
    ).toBe(true)
  })

  it('identifica concordância apenas no gênero', () => {
    const result = fuseRecognition([
      {
        source: 'plantid',
        views: [[prediction('Lavandula dentata', 0.7)]]
      },
      {
        source: 'plantnet',
        views: [[prediction('Lavandula angustifolia', 0.8)]]
      }
    ])

    expect(result.genusHint).toBe('Lavandula')
    expect(result.predictions).toHaveLength(2)
  })

  it('permite análise parcial sem fabricar concordância', () => {
    const result = fuseRecognition([
      {
        source: 'plantid',
        views: [
          [prediction('Epipremnum aureum', 0.8)],
          [prediction('Epipremnum aureum', 0.6)]
        ]
      }
    ])

    expect(result.models).toHaveLength(1)
    expect(result.predictions[0]?.confidence).toBeCloseTo(0.7)
    expect(result.predictions[0]?.consistent).toBe(false)
  })
})