import { getBackendBotanicalProfile } from './backendBotanicalApi'

export interface ExpandedUsdaAttribute {
  key: string
  label: string
  value: string
  group: 'botanical' | 'environment' | 'cultivation'
}

const definitions = [
  { key: 'plantHabit', label: 'Hábito vegetal', group: 'botanical' },
  { key: 'lifeCycle', label: 'Ciclo de vida', group: 'botanical' },
  { key: 'growthForm', label: 'Forma de crescimento', group: 'botanical' },
  { key: 'heightM', label: 'Altura registrada', group: 'botanical', unit: 'm' },
  { key: 'soilPh', label: 'pH do solo registrado', group: 'environment' },
  { key: 'temperatureToleranceC', label: 'Temperatura de tolerância registrada', group: 'environment', unit: '°C' },
  { key: 'precipitationMm', label: 'Precipitação registrada', group: 'environment', unit: 'mm' },
  { key: 'soilDepthCm', label: 'Profundidade do solo registrada', group: 'environment', unit: 'cm' },
  { key: 'frostFreeDays', label: 'Período sem geadas registrado', group: 'environment', unit: 'dias' },
  { key: 'soilTexture', label: 'Texturas de solo compatíveis', group: 'cultivation' },
  { key: 'propagationMethods', label: 'Métodos de propagação', group: 'cultivation' }
] as const

const numberFormat = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 2
})

export async function getExpandedUsdaProfile(scientificName: string) {
  const backend = await getBackendBotanicalProfile(scientificName)
  const profile = backend?.usdaExpanded

  if (!profile) return null

  const attributes: ExpandedUsdaAttribute[] = []

  for (const definition of definitions) {
    const values = profile.traits[definition.key]

    if (!Array.isArray(values) || !values.length) continue

    const formatted = values.map(value =>
      typeof value === 'number'
        ? numberFormat.format(value)
        : value
    )

    const unit = 'unit' in definition
      ? ` ${definition.unit}`
      : ''

    const separator = values.every(value => typeof value === 'number')
      ? ' / '
      : ', '

    attributes.push({
      key: definition.key,
      label: definition.label,
      value: formatted.join(separator) + unit,
      group: definition.group
    })
  }

  if (!attributes.length) return null

  return {
    scientificName: profile.scientificName,
    source: profile.source,
    sourceUrl: profile.sourceUrl,
    datasetUrl: profile.datasetUrl,
    datasetVersion: profile.datasetVersion,
    attributes
  }
}