import { taxonomicKey } from '../../core/api/wcvpApi'
import type { WcvpModelMap } from '../../core/api/wcvpApi'

import type { PlantLabel, PlantPrediction } from './plantRecognizer'

export type RecognitionSource = 'plantid' | 'plantnet'

export interface ModelRun {
  source: RecognitionSource
  views: PlantPrediction[][]
}

export interface ModelSummary {
  source: RecognitionSource
  views: number
}

export interface ModelEvidence {
  source: RecognitionSource
  score: number
  rank: number
  views: number
  topViews: number
  seenViews: number
  margin: number
}

export interface HybridPrediction extends PlantPrediction {
  source: RecognitionSource | 'bioclip' | 'manual' | 'plantnet-official'
  evidence: ModelEvidence[]
  consensus: boolean
  consistent: boolean
}

export interface HybridRecognition {
  predictions: HybridPrediction[]
  models: ModelSummary[]
  genusHint: string
}

interface AggregatedPrediction {
  species: PlantLabel
  score: number
  topViews: number
  seenViews: number
}

interface Candidate {
  species: PlantLabel
  evidence: ModelEvidence[]
}

function normalizeName(name: string): string {
  return name
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function genusOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? ''
}

function aggregateModel(run: ModelRun): AggregatedPrediction[] {
  const entries = new Map<string, AggregatedPrediction>()

  for (const view of run.views) {
    view.forEach((prediction, index) => {
      const key = identityKey(prediction.species)

      const entry = entries.get(key) ?? {
        species: prediction.species,
        score: 0,
        topViews: 0,
        seenViews: 0
      }

      entry.score += prediction.confidence

      if (index === 0) {
        entry.topViews++
      }

      if (index < 5) {
        entry.seenViews++
      }

      entries.set(key, entry)
    })
  }

  return [...entries.values()]
    .map(entry => ({
      ...entry,
      score: entry.score / run.views.length
    }))
    .sort((a, b) => b.score - a.score)
}

function evidenceWeight(evidence: ModelEvidence): number {
  const views = Math.max(1, evidence.views)

  const score = Math.max(0, Math.min(1, evidence.score))
  const rank = 1 / Math.max(1, evidence.rank)
  const stability = Math.min(1, evidence.seenViews / views)
  const leadership = Math.min(1, evidence.topViews / views)
  const margin = Math.max(0, Math.min(1, evidence.margin))

  const quality =
    score * 0.40 +
    rank * 0.25 +
    leadership * 0.15 +
    stability * 0.10 +
    margin * 0.10

  return quality * (0.5 + rank * 0.5)
}

function isStrongEvidence(evidence: ModelEvidence): boolean {
  return evidence.rank === 1 &&
    evidence.views >= 2 &&
    evidence.topViews === evidence.views &&
    evidence.score >= 0.6 &&
    evidence.margin >= 0.1
}

export function fuseRecognition(
  runs: ModelRun[],
  limit = 8
): HybridRecognition {
  const available = runs.filter(run => run.views.length > 0)

  const candidates = new Map<string, Candidate>()
  const leadingSpecies: string[] = []

  for (const run of available) {
    const ranked = aggregateModel(run)
    const leader = ranked[0]

    if (leader) {
      leadingSpecies.push(leader.species.name)
    }

    ranked.slice(0, 20).forEach((prediction, index) => {
      const key = identityKey(prediction.species)

      const candidate = candidates.get(key) ?? {
        species: prediction.species,
        evidence: []
      }

      candidate.evidence.push({
        source: run.source,
        score: prediction.score,
        rank: index + 1,
        views: run.views.length,
        topViews: prediction.topViews,
        seenViews: prediction.seenViews,
        margin: index === 0
          ? prediction.score - (ranked[1]?.score ?? 0)
          : 0
      })

      candidates.set(key, candidate)
    })
  }

  const predictions = [...candidates.values()]
    .map(candidate => {
      const evidence = [...candidate.evidence].sort(
        (a, b) => evidenceWeight(b) - evidenceWeight(a)
      )

      const primary = evidence[0]!

      const consensus =
        evidence.length === 2 &&
        evidence.every(item => item.rank === 1)

      const consistent =
        (consensus && evidence.every(isStrongEvidence)) ||
        (
          evidence.some(item =>
            isStrongEvidence(item) &&
            item.score >= 0.80 &&
            item.margin >= 0.20
          ) &&
          !available.some(run =>
            run.source !== primary.source &&
            aggregateModel(run).some((item, index) =>
              index === 0 &&
              identityKey(item.species) !== identityKey(candidate.species) &&
              item.score >= 0.50
            )
          )
        )

      const weight = evidence.reduce(
        (sum, item) => sum + evidenceWeight(item),
        0
      )

      return {
        species: candidate.species,
        confidence: primary.score,
        source: primary.source,
        evidence,
        consensus,
        consistent,
        weight
      }
    })
    .sort((a, b) =>
      b.weight - a.weight ||
      b.confidence - a.confidence ||
      a.species.name.localeCompare(b.species.name)
    )
    .slice(0, limit)
    .map(({ weight, ...prediction }) => prediction)

  const genera = leadingSpecies.map(genusOf)

  const genusHint =
    genera.length === 2 &&
    genera[0] === genera[1] &&
    leadingSpecies[0] !== leadingSpecies[1]
      ? genera[0] ?? ''
      : ''

  return {
    predictions,
    models: available.map(run => ({
      source: run.source,
      views: run.views.length
    })),
    genusHint
  }
}

function identityKey(species: PlantLabel): string {
  return species.wcvpId
    ? `wcvp:${species.wcvpId}`
    : `name:${normalizeName(species.name)}`
}

export function normalizeModelView(
  predictions: PlantPrediction[],
  mapping: WcvpModelMap
): PlantPrediction[] {
  const grouped = new Map<string, PlantPrediction>()

  for (const prediction of predictions) {
    const taxon = mapping[taxonomicKey(prediction.species.name)]

    const species: PlantLabel = taxon
      ? {
          ...prediction.species,
          originalName: prediction.species.name,
          wcvpId: taxon.id,
          name: taxon.name,
          family: taxon.family ?? prediction.species.family
        }
      : { ...prediction.species }

    const key = identityKey(species)
    const previous = grouped.get(key)

    if (previous) {
      previous.confidence = Math.min(
        1,
        previous.confidence + prediction.confidence
      )
    } else {
      grouped.set(key, {
        species,
        confidence: prediction.confidence
      })
    }
  }

  return [...grouped.values()].sort(
    (a, b) => b.confidence - a.confidence
  )
}
