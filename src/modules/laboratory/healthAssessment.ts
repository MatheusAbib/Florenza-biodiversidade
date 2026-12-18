export interface HealthResult {
  version: number
  status: 'evaluated' | 'insufficient'
  coverage: number
  findings: { kind: 'yellow' | 'brown' | 'pale'; percent: number }[]
  overlay: string | null
}
export async function assessHealth(blob: Blob, signal: AbortSignal): Promise<HealthResult> {
  const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
  const response = await fetch(`${base}/recognition/plant-health`, { method: 'POST', body: blob, headers: { 'Content-Type': blob.type || 'image/jpeg' }, signal })
  if (!response.ok) throw new Error('Avaliação indisponível')
  return await response.json() as HealthResult
}
