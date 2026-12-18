import { loadWcvpModelMap } from '../../core/api/wcvpApi'
import { recognizePlant } from './plantRecognizer'

import type {
  PlantPrediction,
  RecognitionProgress
} from './plantRecognizer'

import { fuseRecognition, normalizeModelView } from './recognitionFusion'

import type {
  HybridRecognition,
  ModelRun,
  RecognitionSource
} from './recognitionFusion'

async function prepareAdditionalView(
  image: Blob,
  source: RecognitionSource
): Promise<Blob> {
  const bitmap = await createImageBitmap(image)

  try {
    const size = 512
    const canvas = document.createElement('canvas')

    canvas.width = size
    canvas.height = size

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Não foi possível preparar o enquadramento.')
    }

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, size, size)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    const ratio = Math.max(bitmap.width, bitmap.height) /
      Math.min(bitmap.width, bitmap.height)

    if (source === 'plantid' && ratio > 1.15) {
      const scale = Math.min(
        size / bitmap.width,
        size / bitmap.height
      )

      const width = bitmap.width * scale
      const height = bitmap.height * scale

      context.drawImage(
        bitmap,
        (size - width) / 2,
        (size - height) / 2,
        width,
        height
      )
    } else {
      const cropSize =
        Math.min(bitmap.width, bitmap.height) * 0.8

      const x = (bitmap.width - cropSize) / 2
      const y = (bitmap.height - cropSize) / 2

      context.drawImage(
        bitmap,
        x,
        y,
        cropSize,
        cropSize,
        0,
        0,
        size,
        size
      )
    }

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        blob => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Não foi possível gerar o enquadramento.'))
          }
        },
        'image/jpeg',
        0.96
      )
    })
  } finally {
    bitmap.close()
  }
}

function sourceName(source: RecognitionSource): string {
  return source === 'plantid' ? 'PlantID' : 'Pl@ntNet'
}

async function runModel(
  source: RecognitionSource,
  getImage: () => Promise<Blob>,
  timeout: number,
  onProgress?: RecognitionProgress,
  isCurrent: () => boolean = () => true
): Promise<PlantPrediction[]> {
  let accepting = true
  let timer: ReturnType<typeof setTimeout> | undefined

  const progress = (message: string) => {
    if (accepting && isCurrent()) {
      onProgress?.(`${sourceName(source)} · ${message}`)
    }
  }

  const execute = async () => {
    const image = await getImage()

    if (!accepting || !isCurrent()) {
      throw new Error('Análise interrompida.')
    }

    if (source === 'plantid') {
      return recognizePlant(
        image,
        progress,
        Number.MAX_SAFE_INTEGER
      )
    }

    progress('Carregando reconhecedor')

    const { recognizeWithPlantNet } =
      await import('./plantNetRecognizer')

    if (!accepting || !isCurrent()) {
      throw new Error('Análise interrompida.')
    }

    return recognizeWithPlantNet(
      image,
      progress,
      Number.MAX_SAFE_INTEGER
    )
  }

  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new Error(
          `${sourceName(source)} excedeu o tempo de espera.`
        )
      )
    }, timeout)
  })

  try {
    return await Promise.race([
      execute(),
      deadline
    ])
  } finally {
    accepting = false

    if (timer !== undefined) {
      clearTimeout(timer)
    }
  }
}

export async function recognizeHybrid(
  image: Blob,
  onProgress?: RecognitionProgress,
  isCurrent: () => boolean = () => true
): Promise<HybridRecognition> {
  const runs: ModelRun[] = []
  const failures: string[] = []

  const sources: RecognitionSource[] = [
    'plantid',
    'plantnet'
  ]

  const deadline = performance.now() + 45000

  function ensureCurrent() {
    if (!isCurrent()) {
      throw new Error('Análise interrompida.')
    }
  }

  for (const source of sources) {
    ensureCurrent()

    try {
      onProgress?.(
        `${sourceName(source)} · Iniciando identificação`
      )

      const predictions = await runModel(
        source,
        async () => image,
        20000,
        onProgress,
        isCurrent
      )

      ensureCurrent()

      if (predictions.length) {
        runs.push({
          source,
          views: [predictions]
        })
      }
    } catch (cause) {
      ensureCurrent()

      const message = cause instanceof Error
        ? cause.message
        : String(cause)

      failures.push(message)

      console.warn(
        `Falha no reconhecimento ${sourceName(source)}:`,
        cause
      )
    }
  }

  ensureCurrent()

  if (!runs.length) {
    throw new Error(
      'Não foi possível executar os modelos. ' +
      failures.join(' ')
    )
  }


  for (const run of runs) {
    ensureCurrent()

    const remaining = deadline - performance.now()

    if (remaining < 2000) {
      break
    }

    try {
      onProgress?.(
        `${sourceName(run.source)} · Preparando enquadramento adicional`
      )

      const predictions = await runModel(
        run.source,
        () => prepareAdditionalView(image, run.source),
        Math.min(remaining, 10000),
        onProgress,
        isCurrent
      )

      ensureCurrent()

      if (predictions.length) {
        run.views.push(predictions)
      }
    } catch (cause) {
      ensureCurrent()

      console.warn(
        `Enquadramento adicional indisponível: ${run.source}`,
        cause
      )
    }
  }

  ensureCurrent()

  onProgress?.('Consolidando evidências botânicas')

  const mapping = await loadWcvpModelMap()
    .catch(() => ({}))

  ensureCurrent()

  const normalizedRuns = runs.map(run => ({
    ...run,
    views: run.views.map(view =>
      normalizeModelView(view, mapping)
    )
  }))

  const result = fuseRecognition(normalizedRuns, 40)

  if (!result.predictions.length) {
    throw new Error(
      'Não foram encontradas hipóteses de identificação.'
    )
  }

  return result
}
