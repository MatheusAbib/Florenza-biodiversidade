const fs = require('node:fs')
const path = require('node:path')
const readline = require('node:readline')

const root = path.join(
  process.env.LOCALAPPDATA,
  'Florenza',
  'data-sources',
  'wcvp'
)

const source = path.join(
  root,
  'extracted',
  'wcvp_names.csv'
)

const output = path.join(root, 'prepared')

function key(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/\s*×\s*/gu, ' × ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function readLabels(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))

  return data.labels
    .filter(label => label && label.name)
    .map(label => label.name)
}

function addToMap(map, name, value) {
  if (!map.has(name)) {
    map.set(name, new Set())
  }

  map.get(name).add(value)
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value), 'utf8')
}

async function scanNames(visit) {
  const stream = fs.createReadStream(source, {
    encoding: 'utf8'
  })

  const reader = readline.createInterface({
    input: stream,
    crlfDelay: Infinity
  })

  let columns = null
  let headerLength = 0
  let rows = 0
  let malformed = 0
  let speciesRows = 0

  for await (const line of reader) {
    if (!line.trim()) continue

    if (!columns) {
      const headers = line
        .replace(/^\uFEFF/, '')
        .split('|')

      columns = Object.fromEntries(
        headers.map((header, index) => [header, index])
      )

      headerLength = headers.length

      for (const required of [
        'plant_name_id',
        'taxon_rank',
        'taxon_status',
        'taxon_name',
        'accepted_plant_name_id'
      ]) {
        if (!(required in columns)) {
          throw new Error(`Coluna ausente: ${required}`)
        }
      }

      continue
    }

    rows++

    const fields = line.split('|')

    if (fields.length !== headerLength) {
      malformed++
      continue
    }

    const get = name =>
      fields[columns[name]]?.trim() ?? ''

    if (get('taxon_rank').toLowerCase() !== 'species') {
      continue
    }

    speciesRows++

    const status = get('taxon_status').toLowerCase()
    const id = get('plant_name_id')
    const name = get('taxon_name')

    if (
      !id ||
      !name ||
      !['accepted', 'synonym'].includes(status)
    ) continue

    const acceptedId = status === 'accepted'
      ? id
      : get('accepted_plant_name_id')

    if (!acceptedId) continue

    visit({
      id,
      acceptedId,
      name,
      status,
      family: get('family'),
      genus: get('genus'),
      authors: get('taxon_authors'),
      powoId: get('powo_id') || get('ipni_id'),
      lifeForm: get('lifeform_description'),
      climate: get('climate_description'),
      geographicArea: get('geographic_area')
    })
  }

  if (!columns) {
    throw new Error('Arquivo WCVP vazio.')
  }

  if (malformed > rows * 0.01) {
    throw new Error(
      `Estrutura inesperada: ${malformed} linhas inválidas.`
    )
  }

  return {
    rows,
    speciesRows,
    malformed
  }
}

function nameBucket(name) {
  const first = name[0] ?? ''

  return /^[a-z]$/.test(first)
    ? first
    : 'other'
}

function taxonBucket(id) {
  return String(Number(id) % 32).padStart(2, '0')
}

async function main() {
  if (!fs.existsSync(source)) {
    throw new Error(`Base WCVP não localizada: ${source}`)
  }

  const plantIdNames = readLabels(
    'public/models/plant-recognizer/labels.json'
  )

  const plantNetNames = readLabels(
    'public/models/plantnet-recognizer/labels.json'
  )

  const modelNames = new Map()

  for (const name of [...plantIdNames, ...plantNetNames]) {
    modelNames.set(key(name), name)
  }

  const modelTargets = new Map()

  console.log('Etapa 1/3: relacionando espécies dos modelos...')

  const sourceStats = await scanNames(row => {
    const normalized = key(row.name)

    if (modelNames.has(normalized)) {
      addToMap(
        modelTargets,
        normalized,
        row.acceptedId
      )
    }
  })

  const selectedIds = new Set()

  for (const targets of modelTargets.values()) {
    if (targets.size === 1) {
      selectedIds.add([...targets][0])
    }
  }

  const profiles = new Map()
  const aliasTargets = new Map()
  const namesByTaxon = new Map()

  console.log('Etapa 2/3: coletando nomes aceitos e sinônimos...')

  await scanNames(row => {
    if (!selectedIds.has(row.acceptedId)) return

    addToMap(
      aliasTargets,
      key(row.name),
      row.acceptedId
    )

    addToMap(
      namesByTaxon,
      row.acceptedId,
      row.name
    )

    if (row.status === 'accepted') {
      profiles.set(row.id, {
        id: row.id,
        scientificName: row.name,
        authors: row.authors || null,
        family: row.family || null,
        genus: row.genus || null,
        powoId: row.powoId || null,
        lifeForm: row.lifeForm || null,
        climate: row.climate || null,
        geographicArea: row.geographicArea || null,
        synonyms: []
      })
    }
  })

  console.log('Etapa 3/3: verificando nomes ambíguos...')

  await scanNames(row => {
    const normalized = key(row.name)

    if (aliasTargets.has(normalized)) {
      addToMap(
        aliasTargets,
        normalized,
        row.acceptedId
      )
    }
  })

  const aliases = new Map()
  const ambiguous = []

  for (const [name, targets] of aliasTargets) {
    if (targets.size !== 1) {
      ambiguous.push(name)
      continue
    }

    const id = [...targets][0]

    if (profiles.has(id)) {
      aliases.set(name, id)
    }
  }

  for (const [id, profile] of profiles) {
    const names = namesByTaxon.get(id) ?? new Set()

    profile.synonyms = [...names]
      .filter(name =>
        key(name) !== key(profile.scientificName) &&
        aliases.get(key(name)) === id
      )
      .sort((a, b) => a.localeCompare(b))
  }

  const modelIndex = Object.create(null)
  const unmatched = []
  const resolvedIds = new Set()

  let synonymMatches = 0

  for (const [normalized, original] of modelNames) {
    const id = aliases.get(normalized)
    const profile = id ? profiles.get(id) : null

    if (!profile) {
      unmatched.push({
        name: original,
        reason: modelTargets.get(normalized)?.size > 1
          ? 'ambiguous'
          : 'unresolved'
      })

      continue
    }

    resolvedIds.add(id)

    modelIndex[normalized] = {
      id,
      name: profile.scientificName,
      family: profile.family
    }

    if (normalized !== key(profile.scientificName)) {
      synonymMatches++
    }
  }

  const aliasBuckets = new Map()

  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    aliasBuckets.set(letter, Object.create(null))
  }

  aliasBuckets.set('other', Object.create(null))

  for (const [name, id] of aliases) {
    aliasBuckets.get(nameBucket(name))[name] = id
  }

  for (const [bucket, records] of aliasBuckets) {
    writeJson(
      path.join(output, 'aliases', `${bucket}.json`),
      records
    )
  }

  const taxonBuckets = new Map()

  for (let index = 0; index < 32; index++) {
    taxonBuckets.set(
      String(index).padStart(2, '0'),
      Object.create(null)
    )
  }

  for (const [id, profile] of profiles) {
    taxonBuckets.get(taxonBucket(id))[id] = profile
  }

  for (const [bucket, records] of taxonBuckets) {
    writeJson(
      path.join(output, 'taxa', `${bucket}.json`),
      records
    )
  }

  writeJson(
    path.join(output, 'model-map.json'),
    modelIndex
  )

  writeJson(
    path.join(output, 'metadata.json'),
    {
      source: 'World Checklist of Vascular Plants',
      institution: 'Royal Botanic Gardens, Kew',
      version: '16',
      release: '2026-06-04',
      license: 'CC BY 3.0',
      doi: '10.34885/egs6-cp24',
      scope: 'Model species and associated synonyms',
      taxaBuckets: 32,
      generatedAt: new Date().toISOString()
    }
  )

  const matchedNames = Object.keys(modelIndex).length

  const examples = [
    'Sansevieria trifasciata',
    'Dracaena trifasciata',
    'Dypsis lutescens',
    'Chrysalidocarpus lutescens',
    'Epipremnum aureum',
    'Helianthus annuus',
    'Lavandula angustifolia',
    'Monstera deliciosa',
    'Zamioculcas zamiifolia'
  ].map(name => {
    const id = aliases.get(key(name))
    const profile = id ? profiles.get(id) : null

    return {
      input: name,
      acceptedName: profile?.scientificName ?? null,
      id: id ?? null,
      family: profile?.family ?? null,
      synonyms: profile?.synonyms.length ?? 0
    }
  })

  const report = {
    source: sourceStats,
    modelCoverage: {
      originalUniqueNames: modelNames.size,
      matchedNames,
      unresolvedNames: unmatched.length,
      coveragePercentage: Number(
        (matchedNames / modelNames.size * 100).toFixed(2)
      ),
      acceptedUniqueSpecies: resolvedIds.size,
      namesResolvedThroughSynonym: synonymMatches,
      plantIdMatched: plantIdNames.filter(
        name => modelIndex[key(name)]
      ).length,
      plantNetMatched: plantNetNames.filter(
        name => modelIndex[key(name)]
      ).length
    },
    generatedIndex: {
      acceptedProfiles: profiles.size,
      acceptedNamesAndSynonyms: aliases.size,
      ambiguousNamesExcluded: ambiguous.length
    },
    examples,
    unmatchedExamples: unmatched.slice(0, 30),
    ambiguousExamples: ambiguous.slice(0, 20)
  }

  fs.mkdirSync('reports', { recursive: true })

  fs.writeFileSync(
    'reports/wcvp-coverage.json',
    JSON.stringify(report, null, 2),
    'utf8'
  )

  console.log(JSON.stringify(report, null, 2))
  console.log(`Índice preparado: ${output}`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})