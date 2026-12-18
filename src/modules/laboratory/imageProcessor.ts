export interface PreparedImage {
  blob: Blob
  width: number
  height: number
  originalWidth: number
  originalHeight: number
  originalSize: number
  processedSize: number
}

export async function prepareImage(
  file: Blob,
  maxDimension = 1600
): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione uma imagem válida.')
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error('A imagem deve possuir até 25 MB.')
  }

  const bitmap = await createImageBitmap(file)

  try {
    const originalWidth = bitmap.width
    const originalHeight = bitmap.height

    const scale = Math.min(
      1,
      maxDimension / Math.max(originalWidth, originalHeight)
    )

    const width = Math.max(1, Math.round(originalWidth * scale))
    const height = Math.max(1, Math.round(originalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Não foi possível processar a imagem.')
    }

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result)
          } else {
            reject(new Error('Não foi possível preparar a fotografia.'))
          }
        },
        'image/jpeg',
        0.9
      )
    })

    return {
      blob,
      width,
      height,
      originalWidth,
      originalHeight,
      originalSize: file.size,
      processedSize: blob.size
    }
  } finally {
    bitmap.close()
  }
}