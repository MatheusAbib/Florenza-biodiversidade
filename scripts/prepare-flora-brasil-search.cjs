const fs = require('node:fs')
const path = require('node:path')

const directory = path.resolve('public/data/flora-brasil')

const read = filename => JSON.parse(
  fs.readFileSync(path.join(directory, filename), 'utf8')
)

const normalize = value => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[-\u2010-\u2015]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase()

const metadata = read('metadata.json')
const popular = new Map()
const speciesIds = new Map()
const profiles = {}

let speciesCount = 0
let referenceCount = 0

for (const filename of fs.readdirSync(directory)) {
  const match = filename.match(/^([a-z\u00d7])\.json$/i)

  if (!match) continue

  const letter = match[1]
  const records = read(filename)

  if (!Array.isArray(records)) {
    throw new Error(`Formato inesperado: ${filename}`)
  }

  profiles[letter] = filename

  const ids = new Set()

  for (const record of records) {
    if (!record.id || !record.scientificName) {
      throw new Error(`Registro inválido em ${filename}`)
    }

    ids.add(String(record.id))
    speciesCount++

    for (const commonName of record.commonNames ?? []) {
      const key = normalize(commonName)

      if (!key || !/^[a-z]/.test(key)) continue

      const entries = popular.get(key) ?? new Map()

      entries.set(record.scientificName, {
        scientificName: record.scientificName,
        commonName
      })

      popular.set(key, entries)
    }
  }

  speciesIds.set(letter, ids)
}

if (speciesCount !== metadata.species) {
  throw new Error(
    `Esperadas ${metadata.species} espécies, encontradas ${speciesCount}`
  )
}

for (const filename of fs.readdirSync(directory)) {
  if (!/^index-.+\.json$/i.test(filename)) continue

  const entries = read(filename)

  for (const references of Object.values(entries)) {
    for (const reference of references) {
      if (!speciesIds.get(reference.letter)?.has(String(reference.id))) {
        throw new Error(`Referência inválida em ${filename}`)
      }

      referenceCount++
    }
  }
}

const groups = Object.create(null)

for (const [name, entries] of popular) {
  const letter = name[0]

  groups[letter] ??= Object.create(null)
  groups[letter][name] = [...entries.values()]
}

for (const [letter, entries] of Object.entries(groups)) {
  fs.writeFileSync(
    path.join(directory, `popular-${letter}.json`),
    JSON.stringify(entries),
    'utf8'
  )
}

const manifest = {
  profiles,
  popularLetters: Object.keys(groups),
  speciesCount,
  popularNames: popular.size,
  referenceCount
}

fs.writeFileSync(
  path.join(directory, 'lookup-manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf8'
)

console.log(JSON.stringify(manifest, null, 2))