export interface AtlasSpecies {
  key: number | null
  wcvpId?: string
  scientificName: string
  canonicalName: string
  commonName: string | null
  commonNames?: string[]
  family: string
  genus: string
  status: string
}

export interface AtlasCountry {
  code: string
  name: string
  occurrences: number
}

export interface AtlasStatistics {
  countryDistribution: AtlasCountry[]
  occurrences: number
  countries: number | null
}