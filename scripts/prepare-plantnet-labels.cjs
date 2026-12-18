const fs = require('node:fs')
const path = require('node:path')

const directory = 'public/models/plantnet-recognizer'

const original = JSON.parse(
  fs.readFileSync(
    path.join(directory, 'source-labels.json'),
    'utf8'
  )
)

const existing = JSON.parse(
  fs.readFileSync(
    'public/models/plant-recognizer/labels.json',
    'utf8'
  )
).labels

function normalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function canonical(entry) {
  const full = String(entry.species ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()

  const match = full.match(
    /^((?:×\s*)?[\p{L}-]+)\s+(?:(×)\s*)?([\p{Ll}][\p{L}-]+)(?=\s|$)/u
  )

  if (!match) return null

  const genus = match[1].replace(/^×\s*/, '×')

  const expectedGenus = String(entry.genus ?? '')
    .trim()
    .replace(/^×\s*/, '×')

  if (normalize(genus) !== normalize(expectedGenus)) {
    return null
  }

  const remainder = full.slice(match[0].length)

  if (/\b(?:subsp|ssp|var|forma)\.\s+/i.test(remainder)) {
    return null
  }

  if (/\b(?:agg|sensu lato|s\.l\.)\b/i.test(remainder)) {
    return null
  }

  return `${genus} ${match[2] ? '× ' : ''}${match[3]}`
}

const labels = original.map((entry, idx) => {
  const name = canonical(entry)

  if (!name) return null

  return {
    idx,
    name,
    fullScientificName: entry.species,
    sourceId: String(entry.species_id),
    family: entry.family ?? '',
    english: ''
  }
})

const occurrences = new Map()

for (const label of labels) {
  if (!label) continue

  const key = normalize(label.name)

  occurrences.set(key, (occurrences.get(key) ?? 0) + 1)
}

const validated = labels.map(label => {
  if (!label) return null

  return occurrences.get(normalize(label.name)) === 1
    ? label
    : null
})

const available = validated.filter(Boolean)

const currentNames = new Set(
  existing.map(label => normalize(label.name))
)

const newNames = new Set(
  available.map(label => normalize(label.name))
)

const shared = [...newNames].filter(
  name => currentNames.has(name)
)

const combined = new Set([
  ...currentNames,
  ...newNames
])

const configuration = {
  size: 512,
  mean: [0.485, 0.456, 0.406],
  std: [0.229, 0.224, 0.225],
  labels: validated
}

fs.writeFileSync(
  path.join(directory, 'labels.json'),
  JSON.stringify(configuration),
  'utf8'
)

console.log(JSON.stringify({
  originalClasses: original.length,
  usablePlantNetSpecies: available.length,
  ambiguousOrUnparsed: original.length - available.length,
  sharedScientificNames: shared.length,
  combinedUniqueScientificNames: combined.size,
  lavenders: available.filter(
    label => label.name.startsWith('Lavandula ')
  ).map(label => label.name)
}, null, 2))