const fs = require('node:fs')
const path = require('node:path')

const read = filename => JSON.parse(
  fs.readFileSync(filename, 'utf8')
)

const floraDirectory = 'public/data/flora-brasil'

const ecocrop = read('public/data/ecocrop.json')

const labels = read(
  'public/models/plant-recognizer/labels.json'
).labels

const cache = new Map()

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function ecoKey(value) {
  return String(value ?? '').trim().toLowerCase()
}

function getFloraId(name) {
  const key = normalize(name)
  const letter = key[0]

  if (!letter || !/^[a-z\u00d7]$/.test(letter)) {
    return null
  }

  if (!cache.has(letter)) {
    const filename = path.join(
      floraDirectory,
      `index-${letter}.json`
    )

    cache.set(
      letter,
      fs.existsSync(filename) ? read(filename) : {}
    )
  }

  const index = cache.get(letter)

  const references = Object.prototype.hasOwnProperty.call(index, key)
    ? index[key]
    : null

  if (!Array.isArray(references) || references.length !== 1) {
    return null
  }

  return String(references[0].id)
}

const byAcceptedId = new Map()
const directNames = new Set()

for (const entry of ecocrop) {
  directNames.add(ecoKey(entry.ScientificName))

  const id = getFloraId(entry.ScientificName)

  if (!id) continue

  const entries = byAcceptedId.get(id) ?? []

  entries.push(entry)
  byAcceptedId.set(id, entries)
}

const aliases = Object.create(null)
const confirmed = []

for (const label of labels) {
  const key = ecoKey(label.name)

  if (directNames.has(key)) continue

  const id = getFloraId(label.name)

  if (!id) continue

  const candidates = byAcceptedId.get(id)

  if (!candidates || candidates.length !== 1) continue

  const entry = candidates[0]

  if (!entry.ScientificName) continue

  aliases[key] = entry.ScientificName

  confirmed.push({
    modelName: label.name,
    ecoCropName: entry.ScientificName,
    floraId: id
  })
}

fs.writeFileSync(
  'public/data/ecocrop-aliases.json',
  JSON.stringify(aliases),
  'utf8'
)

console.log(JSON.stringify({
  confirmedAliases: confirmed.length,
  matches: confirmed
}, null, 2))