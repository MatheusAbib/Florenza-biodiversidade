export interface CareAttribute {
  key: string
  label: string
  value: string
  detail?: string
}

export interface PlantCareProfile {
  scientificName: string
  attributes: CareAttribute[]
  source: string
  sourceUrl: string
  license: string
  updatedAt: number
}