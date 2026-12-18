export interface EnvironmentalRange {
  min: number
  max: number
}

export interface EnvironmentalProfile {
  scientificName: string
  optimalTemperature: EnvironmentalRange | null
  toleratedTemperature: EnvironmentalRange | null
  optimalRainfall: EnvironmentalRange | null
  toleratedRainfall: EnvironmentalRange | null
  optimalPh: EnvironmentalRange | null
  toleratedPh: EnvironmentalRange | null
  maximumAltitude: number | null
  light: string | null
  drainage: string | null
  fertility: string | null
  soilTexture: string | null
  lifeCycle: string | null
  source: string
  sourceUrl: string
}