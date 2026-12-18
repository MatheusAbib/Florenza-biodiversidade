export interface FloraBrasilProfile {
  id: string
  scientificName: string
  acceptedName: string
  authorship: string
  family: string
  genus: string
  synonyms: string[]
  commonNames: string[]
  origin: string[]
  endemism: string[]
  states: string[]
  domains: string[]
  lifeForms: string[]
  habitats: string[]
  vegetationTypes: string[]
  sourceUrl: string
}

export interface FloraBrasilNameMatch {
  scientificName: string
  commonName: string
}