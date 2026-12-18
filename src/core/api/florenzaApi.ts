const base = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '')

export class FlorenzaApiError extends Error {
  public readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'FlorenzaApiError'
    this.status = status
  }
}

export async function florenzaRequest<T>(
  path: string,
  params: Record<string, string | number | boolean> = {},
  signal?: AbortSignal
): Promise<T> {
  const query = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    query.set(key, String(value))
  }

  const suffix = query.size ? `?${query}` : ''
  const controller = new AbortController()

  const abort = () => controller.abort()

  if (signal?.aborted) controller.abort()

  signal?.addEventListener('abort', abort, { once: true })

  const timeout = setTimeout(abort, 20000)

  try {
    const response = await fetch(
      `${base}/${path.replace(/^\/+/, '')}${suffix}`,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/json'
        }
      }
    )

    if (!response.ok) {
      throw new FlorenzaApiError(
        response.status,
        `Falha na consulta: ${response.status}`
      )
    }

    return await response.json() as T
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}

export interface FlorenzaHealth {
  status: string
  application: string
  version: string
  environment: string
}

export function getFlorenzaHealth() {
  return florenzaRequest<FlorenzaHealth>('/health')
}