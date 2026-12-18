import { ref, shallowRef, onBeforeUnmount } from 'vue'

export function useCamera() {
  const video = ref<HTMLVideoElement | null>(null)
  const stream = shallowRef<MediaStream | null>(null)
  const active = ref(false)
  const loading = ref(false)
  const error = ref('')

  let requestId = 0

  function stop() {
    requestId++

    stream.value?.getTracks().forEach((track) => track.stop())

    if (video.value) {
      video.value.srcObject = null
    }

    stream.value = null
    active.value = false
    loading.value = false
  }

  async function start() {
    stop()
    error.value = ''

    if (!navigator.mediaDevices?.getUserMedia) {
      error.value = 'A câmera requer uma conexão segura ou um navegador compatível.'
      return
    }

    const currentRequest = requestId
    loading.value = true

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1440 }
        }
      })

      if (currentRequest !== requestId) {
        mediaStream.getTracks().forEach((track) => track.stop())
        return
      }

      stream.value = mediaStream

      if (!video.value) {
        stop()
        return
      }

      video.value.srcObject = mediaStream
      await video.value.play()

      if (currentRequest === requestId) {
        active.value = true
      }
    } catch (cause) {
      if (currentRequest !== requestId) return

      stop()

      if (cause instanceof DOMException && cause.name === 'NotAllowedError') {
        error.value = 'O acesso à câmera não foi autorizado.'
      } else {
        error.value = 'Não foi possível acessar a câmera. Tente importar uma fotografia.'
      }
    } finally {
      if (currentRequest === requestId) {
        loading.value = false
      }
    }
  }

  async function capture(): Promise<Blob> {
    const element = video.value

    if (!element || !active.value || !element.videoWidth) {
      throw new Error('A câmera ainda não está disponível.')
    }

    const canvas = document.createElement('canvas')
    canvas.width = element.videoWidth
    canvas.height = element.videoHeight

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Não foi possível capturar a fotografia.')
    }

    context.drawImage(element, 0, 0)

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Não foi possível capturar a fotografia.'))
          }
        },
        'image/jpeg',
        0.95
      )
    })
  }

  onBeforeUnmount(stop)

  return {
    video,
    active,
    loading,
    error,
    start,
    stop,
    capture
  }
}