import * as ort from 'onnxruntime-web'

import type {
  PlantLabel,
  PlantPrediction,
  RecognitionProgress
} from './plantRecognizer'

interface PlantNetConfig {
  size: number
  mean: number[]
  std: number[]
  labels: (PlantLabel | null)[]
}

const base = `${import.meta.env.BASE_URL}models/plantnet-recognizer/`

let sessionPromise: Promise<ort.InferenceSession> | null = null
let configPromise: Promise<PlantNetConfig> | null = null

function loadConfig(): Promise<PlantNetConfig> {
  configPromise ??= fetch(`${base}labels.json`)
    .then(response => {
      if (!response.ok) {
        throw new Error('Não foi possível carregar as espécies do Pl@ntNet.')
      }

      return response.json() as Promise<PlantNetConfig>
    })
    .catch(error => {
      configPromise = null
      throw error
    })

  return configPromise
}

function loadSession(): Promise<ort.InferenceSession> {
  sessionPromise ??= ort.InferenceSession.create(
    `${base}model.onnx`,
    {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all'
    }
  ).catch(error => {
    sessionPromise = null
    throw error
  })

  return sessionPromise
}

async function prepareTensor(
  image: Blob,
  config: PlantNetConfig
): Promise<ort.Tensor> {
  const bitmap = await createImageBitmap(image)

  try {
    const canvas = document.createElement('canvas')

    canvas.width = config.size
    canvas.height = config.size

    const context = canvas.getContext('2d', {
      willReadFrequently: true
    })

    if (!context) {
      throw new Error('Não foi possível preparar a fotografia.')
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, config.size, config.size)

    context.drawImage(
      bitmap,
      0,
      0,
      config.size,
      config.size
    )

    const pixels = context.getImageData(
      0,
      0,
      config.size,
      config.size
    ).data

    const area = config.size * config.size
    const values = new Float32Array(area * 3)

    for (let channel = 0; channel < 3; channel++) {
      for (let pixel = 0; pixel < area; pixel++) {
        values[channel * area + pixel] =
          (
            pixels[pixel * 4 + channel]! / 255 -
            config.mean[channel]!
          ) / config.std[channel]!
      }
    }

    return new ort.Tensor(
      'float32',
      values,
      [1, 3, config.size, config.size]
    )
  } finally {
    bitmap.close()
  }
}

function softmax(values: number[]): number[] {
  if (
    !values.length ||
    values.some(value => !Number.isFinite(value))
  ) {
    throw new Error('O modelo retornou pontuações inválidas.')
  }

  const maximum = values.reduce(
    (previous, value) => Math.max(previous, value),
    -Infinity
  )

  const exponential = values.map(
    value => Math.exp(value - maximum)
  )

  const total = exponential.reduce(
    (sum, value) => sum + value,
    0
  )

  return exponential.map(value => value / total)
}

export async function recognizeWithPlantNet(
  image: Blob,
  onProgress?: RecognitionProgress,
  limit = 5
): Promise<PlantPrediction[]> {
  onProgress?.('Carregando modelo botânico ampliado')

  const [config, session] = await Promise.all([
    loadConfig(),
    loadSession()
  ])

  onProgress?.('Preparando fotografia em alta resolução')

  const tensor = await prepareTensor(image, config)

  try {
    onProgress?.('Comparando características entre milhares de espécies')

    const outputs = await session.run({
      pixel_values: tensor
    })

    try {
      const output = outputs.logits

      if (!output) {
        throw new Error('O Pl@ntNet não retornou classificações.')
      }

      const scores = Array.from(
        output.data as Float32Array
      )

      if (scores.length !== config.labels.length) {
        throw new Error('Saída incompatível com o catálogo Pl@ntNet.')
      }

      const probabilities = softmax(scores)

      const predictions: PlantPrediction[] = []

      config.labels.forEach((species, index) => {
        if (!species) return

        predictions.push({
          species,
          confidence: probabilities[index] ?? 0
        })
      })

      return predictions
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, limit)
    } finally {
      Object.values(outputs).forEach(output => output.dispose())
    }
  } finally {
    tensor.dispose()
  }
}