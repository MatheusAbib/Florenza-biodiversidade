import * as ort from 'onnxruntime-web'

export interface PlantLabel {
  wcvpId?: string
  originalName?: string
  idx: number
  id?: number
  name: string
  english: string
  family: string
  safety?: boolean
}

interface ModelConfig {
  size: number
  mean: number[]
  std: number[]
  labels: PlantLabel[]
}

export interface PlantPrediction {
  species: PlantLabel
  confidence: number
}

export type RecognitionProgress = (message: string) => void

const modelBase = `${import.meta.env.BASE_URL}models/plant-recognizer/`

let sessionPromise: Promise<ort.InferenceSession> | null = null
let configPromise: Promise<ModelConfig> | null = null

ort.env.wasm.numThreads = 1

function loadConfig(): Promise<ModelConfig> {
  if (!configPromise) {
    configPromise = fetch(`${modelBase}labels.json`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Não foi possível carregar as classificações.')
        }

        return await response.json() as ModelConfig
      })
      .catch((error) => {
        configPromise = null
        throw error
      })
  }

  return configPromise
}

function loadSession(): Promise<ort.InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create(
      `${modelBase}plant-recognizer.onnx`,
      {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all'
      }
    ).catch((error) => {
      sessionPromise = null
      throw error
    })
  }

  return sessionPromise
}

async function createTensor(
  image: Blob,
  config: ModelConfig
): Promise<ort.Tensor> {
  const bitmap = await createImageBitmap(image)

  try {
    const size = config.size
    const canvas = document.createElement('canvas')

    canvas.width = size
    canvas.height = size

    const context = canvas.getContext('2d', {
      willReadFrequently: true
    })

    if (!context) {
      throw new Error('Não foi possível preparar a entrada do modelo.')
    }

    const cropSize = Math.min(bitmap.width, bitmap.height)
    const sourceX = (bitmap.width - cropSize) / 2
    const sourceY = (bitmap.height - cropSize) / 2

    context.drawImage(
      bitmap,
      sourceX,
      sourceY,
      cropSize,
      cropSize,
      0,
      0,
      size,
      size
    )

    const pixels = context.getImageData(0, 0, size, size).data
    const area = size * size
    const values = new Float32Array(area * 3)

    for (let channel = 0; channel < 3; channel++) {
      for (let pixel = 0; pixel < area; pixel++) {
        const value = pixels[pixel * 4 + channel]! / 255

        values[channel * area + pixel] =
          (value - config.mean[channel]!) / config.std[channel]!
      }
    }

    return new ort.Tensor('float32', values, [1, 3, size, size])
  } finally {
    bitmap.close()
  }
}

function normalizeScores(values: number[]): number[] {
  if (!values.length || values.some((value) => !Number.isFinite(value))) {
    throw new Error('O modelo retornou pontuações inválidas.')
  }

  const total = values.reduce((sum, value) => sum + value, 0)

  const alreadyNormalized =
    values.every((value) => value >= 0 && value <= 1) &&
    Math.abs(total - 1) < 0.001

  if (alreadyNormalized) {
    return values
  }

  const maximum = Math.max(...values)
  const exponentials = values.map((value) => Math.exp(value - maximum))
  const denominator = exponentials.reduce((sum, value) => sum + value, 0)

  return exponentials.map((value) => value / denominator)
}

export async function recognizePlant(
  image: Blob,
  onProgress?: RecognitionProgress,
  limit = 5
): Promise<PlantPrediction[]> {
  onProgress?.('Carregando modelo botânico')

  const [config, session] = await Promise.all([
    loadConfig(),
    loadSession()
  ])

  onProgress?.('Preparando entrada neural')

  const tensor = await createTensor(image, config)

  try {
    onProgress?.('Analisando características vegetais')

    const inputName = session.inputNames[0]
    const outputName = session.outputNames[0]

    if (!inputName || !outputName) {
      throw new Error('A estrutura do modelo não é compatível.')
    }

    const outputs = await session.run({
      [inputName]: tensor
    })

    try {
      const output = outputs[outputName]

      if (!output) {
        throw new Error('O modelo não retornou classificações.')
      }

      const scores = Array.from(output.data as Float32Array)

      if (scores.length !== config.labels.length) {
        throw new Error('As classificações não correspondem à saída do modelo.')
      }

      const probabilities = normalizeScores(scores)

      return config.labels
        .map((species) => ({
          species,
          confidence: probabilities[species.idx] ?? 0
        }))
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, limit)
    } finally {
      Object.values(outputs).forEach((output) => output.dispose())
    }
  } finally {
    tensor.dispose()
  }
}