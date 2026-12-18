export interface BotanicalProfile {
  scientificName: string
  commonName: string | null
  commonNames: string[]
  description: string | null
  kingdom: string | null
  phylum: string | null
  className: string | null
  order: string | null
  family: string | null
  genus: string | null
  gbifKey: number | null
  wikipediaUrl: string | null
  wikidataUrl: string | null
  occurrenceCount: number | null
  updatedAt: number
}