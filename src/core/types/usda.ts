export interface UsdaProfile {
  id: number
  symbol: string
  scientificName: string
  family: string
  traits: Record<string, string>
  retrievedAt: string
}

export interface UsdaDatabase {
  profiles: Record<string, UsdaProfile>
  index: Record<string, string>
}