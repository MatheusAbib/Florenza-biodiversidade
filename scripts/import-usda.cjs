const fs = require('node:fs')
const path = require('node:path')

const api = 'https://plantsservices.sc.egov.usda.gov/api'
const output = path.resolve('public/data/usda')
const filename = path.join(output, 'profiles.json')
const floraDirectory = path.resolve('public/data/flora-brasil')

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

const normalize = value => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase()

const read = filename => JSON.parse(
  fs.readFileSync(filename, 'utf8')
)

const allowedFields = new Set([
  'Active Growth Period',
  'Growth Rate',
  'Height, Mature (feet)',
  'Leaf Retention',
  'Flower Color',
  'Adapted to Coarse Textured Soils',
  'Adapted to Fine Textured Soils',
  'Adapted to Medium Textured Soils',
  'Anaerobic Tolerance',
  'CaCO3 Tolerance',
  'Drought Tolerance',
  'Fertility Requirement',
  'Frost Free Days, Minimum',
  'Moisture Use',
  'pH, Maximum',
  'pH, Minimum',
  'Root Depth, Minimum (inches)',
  'Salinity Tolerance',
  'Shade Tolerance',
  'Temperature, Minimum (°F)',
  'Bloom Period',
  'Fruit/Seed Period Begin',
  'Fruit/Seed Period End',
  'Propagated by Bare Root',
  'Propagated by Bulb',
  'Propagated by Container',
  'Propagated by Corm',
  'Propagated by Cuttings',
  'Propagated by Seed',
  'Propagated by Sod',
  'Propagated by Sprigs',
  'Propagated by Tubers'
])

async function request(endpoint) {
  const response = await fetch(`${api}/${endpoint}`, {
    signal: AbortSignal.timeout(20000)
  })

  if (response.status === 429) {
    const error = new Error('Limite de consultas atingido.')
    error.rateLimited = true
    throw error
  }

  if (!response.ok) {
    throw new Error(`Falha HTTP ${response.status}`)
  }

  return response.json()
}

const floraCache = new Map()

function floraFile(name) {
  if (floraCache.has(name)) {
    return floraCache.get(name)
  }

  const file = path.join(floraDirectory, name)

  if (!fs.existsSync(file)) return null

  const data = read(file)

  floraCache.set(name, data)

  return data
}

function resolveBrazilianName(name) {
  const key = normalize(name)
  const letter = key[0]

  if (!letter) return null

  const index = floraFile(`index-${letter}.json`)
  const references = index?.[key]

  if (!Array.isArray(references) || references.length !== 1) {
    return null
  }

  const reference = references[0]
  const profiles = floraFile(`${reference.letter}.json`)

  return profiles?.find(
    item => String(item.id) === String(reference.id)
  )?.scientificName ?? null
}

async function main() {
  fs.mkdirSync(output, { recursive: true })

  console.log('Consultando catálogo USDA PLANTS...')

  const response = await request('characteristicSearchResults')

  const catalog = Array.isArray(response)
    ? response
    : response.value ?? response.results ?? []

  if (!Array.isArray(catalog) || !catalog.length) {
    throw new Error('Catálogo USDA vazio ou inválido.')
  }

  const byName = new Map()

  for (const item of catalog) {
    if (item.isSynonym) continue

    const key = normalize(item.scientificNameWithoutAuthor)

    if (!key || !item.id || !item.symbol) continue

    const entries = byName.get(key) ?? new Map()

    entries.set(item.id, item)
    byName.set(key, entries)
  }

  const labels = read(
    'public/models/plant-recognizer/labels.json'
  ).labels

  const selected = new Map()
  const index = Object.create(null)

  function findExact(name) {
    const entries = byName.get(normalize(name))

    if (!entries || entries.size !== 1) return null

    return [...entries.values()][0]
  }

  for (const label of labels) {
    let item = findExact(label.name)

    if (!item) {
      const acceptedName = resolveBrazilianName(label.name)

      if (acceptedName) {
        item = findExact(acceptedName)
      }
    }

    if (!item) continue

    if (
      label.family &&
      item.familyName &&
      normalize(label.family) !== normalize(item.familyName)
    ) {
      continue
    }

    selected.set(item.id, item)

    index[normalize(label.name)] = String(item.id)
    index[normalize(item.scientificNameWithoutAuthor)] = String(item.id)
  }

  const previous = fs.existsSync(filename)
    ? read(filename)
    : {}

  const profiles = previous.profiles ?? {}

  const modelMatches = labels.filter(
    label => Boolean(index[normalize(label.name)])
  )

  console.log(JSON.stringify({
    catalogEntries: catalog.length,
    modelSpecies: labels.length,
    matchedSpecies: modelMatches.length,
    uniqueProfiles: selected.size,
    previouslyDownloaded: Object.keys(profiles).length
  }, null, 2))

  const startedAt = new Date().toISOString()

  function save() {
    const availableIndex = Object.fromEntries(
      Object.entries(index).filter(
        ([, id]) => Boolean(profiles[id])
      )
    )

    const selectedProfiles = Object.fromEntries(
      Object.entries(profiles).filter(
        ([id]) => selected.has(Number(id))
      )
    )

    const data = {
      source: 'USDA NRCS PLANTS Database',
      sourceUrl: 'https://plants.sc.egov.usda.gov/',
      generatedAt: startedAt,
      catalogEntries: catalog.length,
      modelSpecies: labels.length,
      matchedSpecies: modelMatches.length,
      availableModelSpecies: labels.filter(
        label => Boolean(availableIndex[normalize(label.name)])
      ).length,
      profiles: selectedProfiles,
      index: availableIndex
    }

    const temporary = `${filename}.tmp`

    fs.writeFileSync(temporary, JSON.stringify(data), 'utf8')
    fs.renameSync(temporary, filename)
  }

  let completed = 0
  let consecutiveFailures = 0

  save()

  for (const item of selected.values()) {
    const id = String(item.id)

    completed++

    if (profiles[id]) {
      console.log(
        `[${completed}/${selected.size}] ${item.scientificNameWithoutAuthor} - local`
      )
      continue
    }

    try {
      await delay(1500)

      const response = await request(`PlantCharacteristics/${id}`)

      const entries = Array.isArray(response)
        ? response
        : response.value ?? []

      const candidates = new Map()

      for (const entry of entries) {
        if (entry.CultivarName || entry.SynonymName) continue

        const name = entry.PlantCharacteristicName
        const value = String(entry.PlantCharacteristicValue ?? '').trim()

        if (!allowedFields.has(name) || !value) continue

        const values = candidates.get(name) ?? new Set()

        values.add(value)
        candidates.set(name, values)
      }

      const traits = Object.create(null)

      for (const [name, values] of candidates) {
        if (values.size === 1) {
          traits[name] = [...values][0]
        }
      }

      if (!Object.keys(traits).length) {
        console.log(`[${completed}/${selected.size}] Sem características úteis`)
        continue
      }

      profiles[id] = {
        id: item.id,
        symbol: item.symbol,
        scientificName: item.scientificNameWithoutAuthor,
        family: item.familyName,
        traits,
        retrievedAt: new Date().toISOString()
      }

      consecutiveFailures = 0

      save()

      console.log(
        `[${completed}/${selected.size}] ${item.scientificNameWithoutAuthor} - OK`
      )
    } catch (error) {
      consecutiveFailures++

      console.warn(
        `[${completed}/${selected.size}] ${item.scientificNameWithoutAuthor}: ${error.message}`
      )

      if (error.rateLimited || consecutiveFailures >= 3) {
        save()
        throw new Error(
          'Importação pausada. Execute o script novamente para continuar.'
        )
      }

      await delay(3000)
    }
  }

  save()

  const finalData = read(filename)

  console.log(JSON.stringify({
    availableProfiles: Object.keys(finalData.profiles).length,
    availableModelSpecies: finalData.availableModelSpecies,
    modelSpecies: finalData.modelSpecies,
    coverage: Number(
      (
        finalData.availableModelSpecies /
        finalData.modelSpecies * 100
      ).toFixed(2)
    )
  }, null, 2))
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})