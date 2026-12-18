export type PhenologyScope = 'world' | 'brazil'

export type PhenologyPhaseKey =
  | 'budding'
  | 'flowering'
  | 'fruiting'

export interface PhenologyPhase {
  key: PhenologyPhaseKey
  label: string
  termValueId: number
  color: string
  months: number[]
}

export interface PhenologyProfile {
  scientificName: string
  taxonId: number
  scope: PhenologyScope
  placeId: number | null
  phases: PhenologyPhase[]
  updatedAt: number
}