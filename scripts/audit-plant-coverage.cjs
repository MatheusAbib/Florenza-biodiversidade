const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

const root = process.cwd()
const publicDirectory = path.resolve(root, 'public')

const moduleCache = new Map()
const jsonCache = new Map()

global.window = global

global.fetch = async input => {
  const url = new URL(String(input), 'https://florenza.local/')

  if (url.origin !== 'https://florenza.local') {
    throw new Error(`Consulta externa bloqueada: ${url.href}`)
  }

  const filename = path.resolve(
    publicDirectory,
    `.${decodeURIComponent(url.pathname)}`
  )

  const relative = path.relative(publicDirectory, filename)

  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Caminho inválido.')
  }

  if (!fs.existsSync(filename)) {
    return {
      ok: false,
      status: 404
    }
  }

  if (!jsonCache.has(filename)) {
    jsonCache.set(
      filename,
      JSON.parse(fs.readFileSync(filename, 'utf8'))
    )
  }

  return {
    ok: true,
    status: 200,
    json: async () => jsonCache.get(filename)
  }
}

function loadModule(filename) {
  const fullPath = path.resolve(root, filename)

  if (moduleCache.has(fullPath)) {
    return moduleCache.get(fullPath).exports
  }

  const source = fs.readFileSync(fullPath, 'utf8')
    .replace(/import\.meta\.env\.BASE_URL/g, '"/"')

  const result = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS
    },
    fileName: fullPath
  })

  const module = { exports: {} }

  moduleCache.set(fullPath, module)

  function localRequire(specifier) {
    if (!specifier.startsWith('.')) {
      throw new Error(`Dependência inesperada: ${specifier}`)
    }

    const resolved = path.resolve(
      path.dirname(fullPath),
      specifier
    )

    return loadModule(
      resolved.endsWith('.ts') ? resolved : `${resolved}.ts`
    )
  }

  const execute = new Function(
    'require',
    'module',
    'exports',
    result.outputText
  )

  execute(localRequire, module, module.exports)

  return module.exports
}

const { getPlantCare } = loadModule(
  'src/core/api/plantCareApi.ts'
)

const { getEnvironmentalProfile } = loadModule(
  'src/core/api/environmentalApi.ts'
)

const { getUsdaProfile } = loadModule(
  'src/core/api/usdaApi.ts'
)

const plantIdLabels = JSON.parse(
  fs.readFileSync(
    'public/models/plant-recognizer/labels.json',
    'utf8'
  )
).labels

const plantNetLabels = JSON.parse(
  fs.readFileSync(
    'public/models/plantnet-recognizer/labels.json',
    'utf8'
  )
).labels

const wcvp = JSON.parse(
  fs.readFileSync(
    'public/data/wcvp/model-map.json',
    'utf8'
  )
)

const rawLabels = [
  ...plantIdLabels,
  ...plantNetLabels
]

const labels = rawLabels.filter(
  label => label && label.name
)

const normalize = value => value
  .normalize('NFKC')
  .replace(/\s*×\s*/gu, ' × ')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase()

const unique = new Map()

for (const label of labels) {
  const normalized = normalize(label.name)
  const resolved = wcvp[normalized]

  const key = resolved
    ? `wcvp:${resolved.id}`
    : `name:${normalized}`

  if (!unique.has(key)) {
    unique.set(key, resolved
      ? {
          ...label,
          name: resolved.name,
          family: resolved.family ?? label.family,
          wcvpId: resolved.id
        }
      : label
    )
  }
}

const species = [...unique.values()]
const domesticKeys = new Set([
  'light',
  'humidity',
  'temperature',
  'watering',
  'drainage',
  'ph'
])

const cultivationKeys = new Set([
  ...domesticKeys,
  'growth',
  'propagation'
])

const environmentalKeys = [
  'optimalTemperature',
  'optimalRainfall',
  'optimalPh',
  'maximumAltitude',
  'light',
  'drainage',
  'fertility',
  'soilTexture',
  'lifeCycle'
]

const usdaTranslations = new Set([
  'very high',
  'high',
  'medium',
  'moderate',
  'low',
  'very low',
  'none',
  'yes',
  'no',
  'rapid',
  'slow',
  'spring',
  'summer',
  'fall',
  'autumn',
  'winter',
  'year round'
])

const usdaTranslatedFields = [
  'Shade Tolerance',
  'Drought Tolerance',
  'Moisture Use',
  'Fertility Requirement',
  'Salinity Tolerance',
  'Growth Rate',
  'Leaf Retention',
  'Active Growth Period',
  'Bloom Period'
]

function numeric(value) {
  if (typeof value !== 'string' || !value.trim()) return null

  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : null
}

function getUsdaAttributes(profile) {
  const traits = profile?.traits

  if (!traits) return []

  const keys = usdaTranslatedFields.filter(key =>
    usdaTranslations.has(
      String(traits[key] ?? '').trim().toLowerCase()
    )
  )

  for (const key of [
    'Temperature, Minimum (°F)',
    'Root Depth, Minimum (inches)',
    'Height, Mature (feet)'
  ]) {
    if (numeric(traits[key]) !== null) {
      keys.push(key)
    }
  }

  const phMin = numeric(traits['pH, Minimum'])
  const phMax = numeric(traits['pH, Maximum'])

  if (
    phMin !== null &&
    phMax !== null &&
    phMin <= phMax
  ) {
    keys.push('pH Range')
  }

  for (const [key, value] of Object.entries(traits)) {
    if (
      (
        key.startsWith('Adapted to ') ||
        key.startsWith('Propagated by ')
      ) &&
      value.toLowerCase() === 'yes'
    ) {
      keys.push(key)
    }
  }

  return keys
}

const percentage = count =>
  Number((count / species.length * 100).toFixed(2))

function metric(count) {
  return {
    count,
    percentage: percentage(count)
  }
}

async function main() {
  const results = []
  const errors = []

  for (const label of species) {
    const sources = await Promise.allSettled([
      getPlantCare(label.name),
      getEnvironmentalProfile(label.name),
      getUsdaProfile(label.name)
    ])

    const [careResult, environmentalResult, usdaResult] = sources

    sources.forEach((result, index) => {
      if (result.status === 'rejected') {
        errors.push({
          scientificName: label.name,
          source: ['Plantfolio', 'EcoCrop', 'USDA'][index],
          error: String(result.reason)
        })
      }
    })

    const care = careResult.status === 'fulfilled'
      ? careResult.value
      : null

    const environment = environmentalResult.status === 'fulfilled'
      ? environmentalResult.value
      : null

    const usda = usdaResult.status === 'fulfilled'
      ? usdaResult.value
      : null

    const careAttributes = (care?.attributes ?? [])
      .filter(attribute => cultivationKeys.has(attribute.key))
      .map(attribute => attribute.key)

    const domesticAttributes = careAttributes.filter(
      key => domesticKeys.has(key)
    )

    const environmentAttributes = environmentalKeys.filter(
      key => environment?.[key] !== null &&
             environment?.[key] !== undefined
    )

    const usdaAttributes = getUsdaAttributes(usda)

    const plantfolio = careAttributes.length > 0
    const ecocrop = environmentAttributes.length > 0
    const usdaAvailable = usdaAttributes.length > 0

    const sourceNames = [
      plantfolio ? 'Plantfolio' : null,
      ecocrop ? 'EcoCrop' : null,
      usdaAvailable ? 'USDA' : null
    ].filter(Boolean)

    const coreCare =
      domesticAttributes.includes('light') &&
      domesticAttributes.includes('watering') &&
      (
        domesticAttributes.includes('drainage') ||
        domesticAttributes.includes('ph')
      )

    results.push({
      scientificName: label.name,
      family: label.family,
      sources: sourceNames,
      hasCultivationData: sourceNames.length > 0,
      hasDomesticCare: domesticAttributes.length > 0,
      hasCoreCareAttributes: coreCare,
      careAttributes,
      domesticAttributes,
      environmentAttributes,
      usdaAttributes
    })
  }

  const plantfolio = results.filter(item =>
    item.sources.includes('Plantfolio')
  ).length

  const ecocrop = results.filter(item =>
    item.sources.includes('EcoCrop')
  ).length

  const usda = results.filter(item =>
    item.sources.includes('USDA')
  ).length

  const covered = results.filter(
    item => item.hasCultivationData
  )

  const domestic = results.filter(
    item => item.hasDomesticCare
  )

  const coreCare = results.filter(
    item => item.hasCoreCareAttributes
  )

  const environmentalOnly = results.filter(item =>
    !item.sources.includes('Plantfolio') &&
    (
      item.sources.includes('EcoCrop') ||
      item.sources.includes('USDA')
    )
  )

  const missing = results.filter(
    item => !item.hasCultivationData
  )

  const overlaps = {}

  for (const item of results) {
    const key = item.sources.length
      ? item.sources.join(' + ')
      : 'Nenhuma'

    overlaps[key] = (overlaps[key] ?? 0) + 1
  }

  const families = {}

  for (const item of missing) {
    const family = item.family ?? 'Desconhecida'

    families[family] = (families[family] ?? 0) + 1
  }

  const missingFamilies = Object.entries(families)
    .sort((a, b) => b[1] - a[1])
    .map(([family, count]) => ({ family, count }))

  const summary = {
    modelClasses: rawLabels.length,
    usableModelLabels: labels.length,
    excludedModelLabels: rawLabels.length - labels.length,
    unresolvedTaxonomicNames: species.filter(
      label => !label.wcvpId
    ).length,
    uniqueSpecies: species.length,
    duplicateLabels: labels.length - species.length,
    sourceCoverage: {
      Plantfolio: metric(plantfolio),
      EcoCrop: metric(ecocrop),
      USDA: metric(usda)
    },
    combinedCoverage: metric(covered.length),
    domesticCare: metric(domestic.length),
    coreCareAttributes: metric(coreCare.length),
    environmentalOnly: metric(environmentalOnly.length),
    noCultivationData: metric(missing.length),
    overlappingSources: overlaps,
    missingFamilies: missingFamilies.slice(0, 15),
    missingSpeciesExamples: missing.slice(0, 25).map(item => ({
      scientificName: item.scientificName,
      family: item.family
    })),
    auditErrors: errors.length
  }

  const output = path.resolve(root, 'reports')

  fs.mkdirSync(output, { recursive: true })

  fs.writeFileSync(
    path.join(output, 'plant-coverage.json'),
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      summary,
      species: results,
      errors
    }, null, 2),
    'utf8'
  )

  console.log(JSON.stringify(summary, null, 2))

  if (errors.length) {
    console.warn('A auditoria apresentou erros. Consulte o relatório.')
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})