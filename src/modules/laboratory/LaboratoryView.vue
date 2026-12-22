<script setup lang="ts">
import BotanicalToxicity from '../../shared/components/BotanicalToxicity.vue'
import WcvpTaxonomy from '../../shared/components/WcvpTaxonomy.vue'
import BotanicalReferences from '../../shared/components/BotanicalReferences.vue'
import BrazilianFlora from '../../shared/components/BrazilianFlora.vue'
import { Bookmark, BookmarkCheck } from '@lucide/vue'
import { saveDiscovery } from '../../core/database/discoveriesDatabase'
import type { Discovery } from '../../core/types/discovery'
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import {
  ChevronDown,
  Search,
  Camera,
  ImagePlus,
  ScanLine,
  X,
  ArrowLeft,
  ArrowUpRight,
  Focus,
  LoaderCircle,
  Check,
  Info
} from '@lucide/vue'
import { useCamera } from './useCamera'
import HealthAssessment from './HealthAssessment.vue'
import { assessHealth, type HealthResult } from './healthAssessment'
import BotanicalNotebook from './BotanicalNotebook.vue'
import AnalysisOverlay from './AnalysisOverlay.vue'
import { prepareImage } from './imageProcessor'
import type { PreparedImage } from './imageProcessor'
import { searchBackendTaxa, type TaxonMatch } from '../../core/api/backendBotanicalApi'
import { resolvePlantNames, searchPlantNames } from '../../core/botanical/plantNames'
import { recognizeOfficial } from './officialRecognizer'
import { recognizeHybrid } from './hybridRecognizer'
import { recognizeBioCLIP } from './bioclipRecognizer'
import type { BioCLIPResult } from './bioclipRecognizer'
import type {
  HybridPrediction,
  ModelSummary,
  RecognitionSource
} from './recognitionFusion'
import BotanicalDetails from '../../shared/components/BotanicalDetails.vue'
import PlantIdentity from '../../shared/components/PlantIdentity.vue'
import { getBotanicalProfile } from '../../core/api/botanicalApi'
import type { BotanicalProfile } from '../../core/types/botanical'

const {
  video,
  active,
  loading: cameraLoading,
  error: cameraError,
  start,
  stop,
  capture
} = useCamera()

const fileInput = ref<HTMLInputElement | null>(null)
const nativeCameraInput = ref<HTMLInputElement | null>(null)
const image = ref<PreparedImage | null>(null)
const healthResult = ref<HealthResult | null>(null)
const healthError = ref(false)
let healthController: AbortController | null = null
const observation = ref({ organ: '', shape: '', symptoms: '' })
const previewUrl = ref('')
const processing = ref(false)
const prepared = ref(false)
const analyzing = ref(false)
const analysisProgress = ref('')
const analysisDuration = ref(0)
const predictions = ref<HybridPrediction[]>([])
const bestPrediction = computed(() => predictions.value[0])
const alternativeNames = ref<Record<string, string>>({})
let namesRequest = 0
watch(() => predictions.value.map(item => item.species.name), async names => {
  const request = ++namesRequest
  alternativeNames.value = Object.fromEntries(names.map(name => [name, resolvePlantNames(name).commonName || '']))
  for (const name of names) {
    if (request !== namesRequest) return
    if (alternativeNames.value[name]) continue
    const profile = await getBotanicalProfile(name).catch(() => null)
    if (request !== namesRequest) return
    if (profile?.commonName) alternativeNames.value[name] = profile.commonName
  }
})

const selectedIndex = ref(0)

const analysisModels = ref<ModelSummary[]>([])
const bioclipResult = ref<BioCLIPResult | null>(null)
const bioclipError = ref('')
let bioclipController: AbortController | null = null
const genusHint = ref('')
const confirmed = ref(false)
const manualQuery = ref('')
const manualResults = ref<TaxonMatch[]>([])
const manualLoading = ref(false)
const manualError = ref('')
let manualRequest = 0
const originalPredictions = ref<HybridPrediction[]>([])
const allowOfficial = true
const officialUsed = ref(false)
const officialCandidates = ref<HybridPrediction[]>([])
const officialStrong = ref(false)
const familyHint = ref('')
function officialEvidence(item: HybridPrediction) {
  return officialCandidates.value.find(row => row.species.name.toLowerCase() === item.species.name.toLowerCase() || Boolean(row.species.wcvpId && item.species.wcvpId && String(row.species.wcvpId) === String(item.species.wcvpId)))
}
function evidenceCount(item: HybridPrediction) {
  return item.evidence.length + Number(Boolean(officialEvidence(item))) + Number(Boolean(bioEvidence(item)))
}
const officialError = ref('')
let officialController: AbortController | null = null
const modelCount = computed(() => analysisModels.value.length + Number(Boolean(bioclipResult.value)) + Number(officialUsed.value))
function bioEvidence(prediction: HybridPrediction) {
  return bioclipResult.value?.predictions.find(item =>
    prediction.species.wcvpId ? String(item.taxonId) === String(prediction.species.wcvpId) : item.scientificName.toLowerCase() === prediction.species.name.toLowerCase())
}
function integratePredictions(items: HybridPrediction[]): HybridPrediction[] {
  const combined = items.map(item => ({
    ...item,
    species: { ...item.species },
    evidence: [...item.evidence]
  }))

  for (const row of officialCandidates.value) {
    const existing = combined.find(item => item.species.name.toLowerCase() === row.species.name.toLowerCase() || Boolean(item.species.wcvpId && row.species.wcvpId && String(item.species.wcvpId) === String(row.species.wcvpId)))
    if (existing) {
      existing.source = 'plantnet-official'
      existing.confidence = row.confidence
    } else combined.push({ ...row, species: { ...row.species }, evidence: [] })
  }
  for (const item of bioclipResult.value?.predictions ?? []) {
    const existing = combined.find(candidate =>
      candidate.species.wcvpId
        ? String(candidate.species.wcvpId) === String(item.taxonId)
        : candidate.species.name.toLowerCase() === item.scientificName.toLowerCase()
    )

    if (existing) {
      if (!existing.species.family && item.family) {
        existing.species.family = item.family
      }

      continue
    }

    combined.push({
      species: {
        idx: -1,
        wcvpId: String(item.taxonId),
        name: item.scientificName,
        english: '',
        family: item.family ?? ''
      },
      source: 'bioclip',
      confidence: 0,
      evidence: [],
      consensus: false,
      consistent: false
    })
  }

  const normalize = (value: string) =>
    value.normalize('NFKC').trim().toLowerCase()

  const genus = (item: HybridPrediction) =>
    normalize(item.species.name).split(/\s+/)[0] ?? ''

  const family = (item: HybridPrediction) =>
    normalize(item.species.family ?? '')

  const clamp = (value: number) =>
    Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))

  const sources = ['plantid', 'plantnet', 'bioclip', 'plantnet-official'] as const

  type Source = typeof sources[number]

  const scores = new Map<HybridPrediction, Map<Source, number>>()

  for (const item of combined) {
    const values = new Map<Source, number>()

    for (const evidence of item.evidence) {
      const rank = Math.max(1, evidence.rank)
      const views = Math.max(1, evidence.views)
      const stability = clamp(evidence.seenViews / views)
      const leadership = clamp(evidence.topViews / views)

      const quality =
        0.55 * Math.sqrt(clamp(evidence.score)) +
        0.20 * stability +
        0.15 * leadership +
        0.10 * clamp(evidence.margin)

      const weight = (evidence.source === 'plantid' ? 0.35 : 0.65) * quality / (1 + 0.35 * (rank - 1))

      values.set(
        evidence.source,
        Math.max(values.get(evidence.source) ?? 0, weight)
      )
    }

    const bio = bioEvidence(item)

    if (bio) {
      const reliability =
        bioclipResult.value?.scope === 'partial-wcvp' ? 0.30 : 0.45

      values.set(
        'bioclip',
        reliability / (1 + 0.35 * (Math.max(1, bio.rank) - 1))
      )
    }

    const remote = officialEvidence(item)
    if (remote) {
      const rank = officialCandidates.value.indexOf(remote) + 1
      values.set('plantnet-official', (0.35 + 0.65 * clamp(remote.confidence)) / (1 + 0.18 * (rank - 1)))
    }
    scores.set(item, values)
  }

  const familySupport = new Map<string, Map<Source, number>>()
  const genusSupport = new Map<string, Map<Source, number>>()

  function register(
    target: Map<string, Map<Source, number>>,
    key: string,
    source: Source,
    value: number
  ) {
    if (!key) return

    const support = target.get(key) ?? new Map<Source, number>()

    support.set(source, Math.max(support.get(source) ?? 0, value))
    target.set(key, support)
  }

  for (const item of combined) {
    const values = scores.get(item)

    if (!values) continue

    for (const [source, value] of values) {
      register(familySupport, family(item), source, value)
      register(genusSupport, genus(item), source, value)
    }
  }

  function taxonomicBonus(
    support: Map<Source, number> | undefined,
    direct: Map<Source, number>
  ): number {
    if (!support || support.size < 2) return 0

    let total = 0

    for (const source of sources) {
      if (direct.has(source)) continue
      total += support.get(source) ?? 0
    }

    return total
  }

  const ranked = combined.map(item => {
    const direct = scores.get(item) ?? new Map<Source, number>()

    const speciesWeight = [...direct.values()]
      .reduce((sum, value) => sum + value, 0)

    const familyWeight = taxonomicBonus(
      familySupport.get(family(item)),
      direct
    )

    const genusWeight = taxonomicBonus(
      genusSupport.get(genus(item)),
      direct
    )

    const agreement = Math.max(0, direct.size - 1 - Number(direct.has('plantnet') && direct.has('plantnet-official'))) * 0.08

    const directed = bioclipResult.value?.directedPredictions ?? []
    const match = directed.find(entry => normalize(entry.scientificName) === normalize(item.species.name))
    const best = directed[0]
    const middle = directed[Math.floor(directed.length / 2)]
    const directedWeight = match && best && middle && directed.length >= 3
      ? 0.45 * clamp((match.similarity - middle.similarity) / Math.max(0.03, best.similarity - middle.similarity))
      : 0
    const extraBio = Math.max(0, directedWeight - (direct.get('bioclip') ?? 0))

    const weight =
      speciesWeight + extraBio +
      Math.min(0.25, familyWeight * 0.25) +
      Math.min(0.35, genusWeight * 0.40) +
      agreement

    return { item, weight }
  })

  ranked.sort((a, b) =>
    b.weight - a.weight ||
    b.item.evidence.length - a.item.evidence.length ||
    b.item.confidence - a.item.confidence ||
    a.item.species.name.localeCompare(b.item.species.name)
  )

  console.table(ranked.slice(0, 20).map(({ item, weight }, index) => ({
    posicao: index + 1,
    especie: item.species.name,
    familia: item.species.family,
    modelos: [...(scores.get(item)?.keys() ?? [])].join(', '),
    relevancia: Number(weight.toFixed(4))
  })))

  return ranked.map(({ item }) => item)
}
async function searchManual() {
  const request = ++manualRequest
  const query = manualQuery.value.trim()
  manualResults.value = []
  manualError.value = ''
  if (query.length < 2) { manualLoading.value = false; return }
  manualLoading.value = true
  try {
    const names = [...new Set([query, ...searchPlantNames(query).slice(0, 8).map(item => item.scientificName)])]
    const responses = await Promise.all(names.map(name => searchBackendTaxa(name)))
    if (request !== manualRequest) return
    manualResults.value = [...new Map(responses.flatMap(response => response.items).filter(item => item.taxon_status === 'Accepted').map(item => [item.id, item])).values()]
    if (!manualResults.value.length) manualError.value = 'Nenhuma espécie encontrada. Tente o nome científico.'
  } catch { if (request === manualRequest) manualError.value = 'Acervo indisponível.' }
  finally { if (request === manualRequest) manualLoading.value = false }
}
function chooseManual(item: TaxonMatch) {
  if (savingDiscovery.value) return
  let index = predictions.value.findIndex(p => String(p.species.wcvpId) === String(item.id) || p.species.name.toLowerCase() === item.scientific_name.toLowerCase())
  if (index < 0) {
    index = predictions.value.length
    predictions.value.push({ species: { idx: -1, wcvpId: item.id, name: item.scientific_name, english: '', family: item.family ?? '' }, source: 'manual', confidence: 0, evidence: [], consensus: false, consistent: false })
  }
  selectedIndex.value = index
  confirmed.value = true
  manualResults.value = []
  manualQuery.value = ''
  void loadBotanicalDetails()
}
function confirmSelection() {
  if (savedDiscoveries.value[selectedIndex.value]) return
  confirmed.value = true
}


const totalViews = computed(() =>
  analysisModels.value.reduce(
    (sum, model) => sum + model.views,
    0
  )
)

function modelName(source: RecognitionSource | 'bioclip' | 'manual' | 'plantnet-official'): string {
  if (source === 'plantnet-official') return 'Reconhecedor principal'
  return source === 'plantnet'
    ? 'Modelo complementar 1'
    : source === 'bioclip' ? 'Modelo complementar 2' : source === 'manual' ? 'Manual' : 'Modelo complementar 3'
}
const savingDiscovery = ref(false)
const discoveryError = ref('')
const savedDiscoveries = ref<Record<number, string>>({})
const selectedPrediction = computed(
  () => predictions.value[selectedIndex.value] ?? bestPrediction.value
)
type IdentificationState =
  | 'confirmed'
  | 'consensus'
  | 'supported'
  | 'individual'
  | 'alternative'
  | 'uncertain'

const identificationState = computed<IdentificationState>(() => {
  const prediction = selectedPrediction.value

  if (!prediction) return 'uncertain'
  if (confirmed.value) return 'confirmed'

  if (selectedIndex.value !== 0) {
    return 'alternative'
  }

  if (officialUsed.value) {
    const remote = officialEvidence(prediction)
    const remoteLeader = officialCandidates.value[0]
    const isRemoteLeader = Boolean(remote && remote === remoteLeader)

    const strongLocal = prediction.evidence.some(item =>
      item.rank === 1 &&
      item.score >= 0.45 &&
      item.seenViews >= 2
    )

    const supportingLocal = prediction.evidence.some(item =>
      item.rank <= 3 &&
      item.score >= 0.15
    )

    if (isRemoteLeader && remote && remote.confidence >= 0.65 && strongLocal) {
      return 'supported'
    }

    if (isRemoteLeader && officialStrong.value) {
      return 'individual'
    }

    if (isRemoteLeader && remote && remote.confidence >= 0.50 && supportingLocal) {
      return 'supported'
    }

    return 'uncertain'
  }

  if (prediction.consistent && prediction.evidence.length >= 2 && prediction.consensus) {
    return 'consensus'
  }

  const evidence = prediction.evidence

  const supported =
    evidence.length === 2 &&
    evidence.every(item =>
      item.rank <= 3 &&
      item.score >= 0.08 &&
      item.seenViews >= 1
    ) &&
    evidence.some(item =>
      item.rank === 1 &&
      item.score >= 0.3 &&
      item.margin >= 0.05
    )

  if (supported) {
    return 'supported'
  }


  return 'uncertain'
})

const uncertainIdentification = computed(() =>
  identificationState.value === 'uncertain' ||
  identificationState.value === 'alternative'
)

const identificationTitle = computed(() => {
  switch (identificationState.value) {
    case 'confirmed': return 'Confirmada pelo usuário'
    case 'consensus':
      return 'Concordância elevada'
    case 'supported':
      return 'Convergência parcial'
    case 'individual':
      return 'Sugestão individual'
    case 'alternative':
      return 'Hipótese alternativa'
    default:
      return 'Identificação inconclusiva'
  }
})

const identificationHeading = computed(() => {
  switch (identificationState.value) {
    case 'confirmed': return 'Espécie selecionada manualmente'
    case 'consensus':
      return 'Espécie mais provável'
    case 'supported':
    case 'individual':
      return 'Espécie sugerida'
    default:
      return 'Hipótese não confirmada'
  }
})

const uncertaintyMessage = computed(() => {
  switch (identificationState.value) {
    case 'confirmed': return 'Confirmação pessoal, não uma validação científica.'
    case 'consensus':
      return 'Os dois modelos apontaram consistentemente para esta espécie.'

    case 'supported':
      return 'Diferentes modelos apresentaram evidências favoráveis à identificação desta espécie.'

    case 'individual':
      return 'Um dos modelos apresentou evidências relevantes para esta espécie.'

    case 'alternative':
      return 'Compare as características desta espécie com o espécime fotografado.'

    default:
      if (officialUsed.value) return 'A consulta especializada foi concluída, mas as evidências não permitem confirmar a espécie. Compare as hipóteses.'
      return analysisModels.value.length < 2
        ? 'A análise foi parcial e apresenta evidências limitadas.'
        : 'As evidências não são suficientes para concluir a identificação. Compare as hipóteses ou pesquise no acervo.'
  }
})
const botanicalProfile = ref<BotanicalProfile | null>(null)
const botanicalLoading = ref(false)
const botanicalError = ref('')

const commonName = computed(() => {
  const name = botanicalProfile.value?.commonName

  if (!name) return null

  return name.charAt(0).toLocaleUpperCase('pt-BR') + name.slice(1)
})
const error = ref('')

let imageRequest = 0
let botanicalRequest = 0

const busy = computed(() => processing.value || cameraLoading.value || analyzing.value)

const step = computed(() => {
  if (prepared.value) return '03'
  if (image.value) return '02'
  return '01'
})

function clearPreview() {
  officialController?.abort()
  officialController = null
  officialCandidates.value = []
  officialStrong.value = false
  familyHint.value = ''
  officialUsed.value = false
  officialError.value = ''
  healthController?.abort()
  healthController = null
  healthResult.value = null
  healthError.value = false
  observation.value = { organ: '', shape: '', symptoms: '' }
  confirmed.value = false
  manualRequest++
  manualQuery.value = ''
  manualResults.value = []
  manualLoading.value = false
  manualError.value = ''
  originalPredictions.value = []
  bioclipController?.abort()
  bioclipController = null
  bioclipResult.value = null
  bioclipError.value = ''
  analysisModels.value = []
  genusHint.value = ''
  savingDiscovery.value = false
  discoveryError.value = ''
  savedDiscoveries.value = {}
  botanicalRequest++
  botanicalProfile.value = null
  botanicalLoading.value = false
  botanicalError.value = ''
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
  }

  previewUrl.value = ''
  image.value = null
  prepared.value = false
  predictions.value = []
  selectedIndex.value = 0
  analyzing.value = false
  analysisProgress.value = ''
  analysisDuration.value = 0
}

function reset() {
  imageRequest++
  stop()
  clearPreview()
  processing.value = false
  error.value = ''
  cameraError.value = ''
}

async function openCamera() {
  reset()
  await start()
}

async function loadImage(file: Blob) {
  const currentRequest = ++imageRequest

  stop()
  clearPreview()
  error.value = ''
  cameraError.value = ''
  processing.value = true
  previewUrl.value = URL.createObjectURL(file)

  try {
    const result = await prepareImage(file)

    if (currentRequest !== imageRequest) return

    URL.revokeObjectURL(previewUrl.value)
    image.value = result
    previewUrl.value = URL.createObjectURL(result.blob)
  } catch (cause) {
    if (currentRequest !== imageRequest) return

    error.value = cause instanceof Error
      ? cause.message
      : 'Não foi possível processar a fotografia.'

    clearPreview()
  } finally {
    if (currentRequest === imageRequest) {
      processing.value = false
    }
  }
}

async function handleFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  input.value = ''

  if (file) {
    await loadImage(file)
  }
}

async function takePhoto() {
  try {
    const photo = await capture()
    await loadImage(photo)
  } catch (cause) {
    error.value = cause instanceof Error
      ? cause.message
      : 'Não foi possível capturar a fotografia.'
  }
}

async function loadBotanicalDetails() {
  const species = selectedPrediction.value?.species.name

  if (!species) return

  const currentRequest = ++botanicalRequest

  botanicalLoading.value = true
  botanicalError.value = ''
  botanicalProfile.value = null

  try {
    const profile = await getBotanicalProfile(species)

    if (currentRequest !== botanicalRequest) return

    botanicalProfile.value = profile
  } catch {
    if (currentRequest !== botanicalRequest) return

    botanicalError.value =
      'Os dados complementares não puderam ser consultados. A identificação continua disponível.'
  } finally {
    if (currentRequest === botanicalRequest) {
      botanicalLoading.value = false
    }
  }
}

function selectPrediction(index: number) {
  if (
    savingDiscovery.value ||
    index === selectedIndex.value ||
    !predictions.value[index]
  ) return

  discoveryError.value = ''
  confirmed.value = false
  selectedIndex.value = index
  void loadBotanicalDetails()
}

async function analyzeImage() {
  const photograph = image.value

  if (
    !photograph ||
    analyzing.value ||
    savingDiscovery.value ||
    prepared.value
  ) return

  const currentRequest = ++imageRequest
  const startedAt = performance.now()

  analyzing.value = true
  error.value = ''
  prepared.value = false
  predictions.value = []
  analysisModels.value = []
  genusHint.value = ''
  analysisProgress.value = 'Preparando análise botânica'

  botanicalRequest++
  botanicalProfile.value = null
  botanicalLoading.value = false
  botanicalError.value = ''

  try {
    let official: HybridPrediction[] = []
    officialUsed.value = false
    officialError.value = ''
    if (allowOfficial) {
      analysisProgress.value = 'Reconhecedor principal · Consultando identificação'
      const remote = new AbortController()
      officialController = remote
      const timer = setTimeout(() => remote.abort(), 45000)
      try {
        official = await recognizeOfficial(photograph.blob, remote.signal)
        if (currentRequest !== imageRequest) return
        officialUsed.value = official.length > 0
        if (!official.length) officialError.value = 'Reconhecedor principal não encontrou hipóteses.'
      } catch {
        if (currentRequest !== imageRequest) return
        officialError.value = 'Reconhecedor principal indisponível. Reconhecimento local utilizado.'
      } finally {
        clearTimeout(timer)
        if (officialController === remote) officialController = null
      }
    }
    if (currentRequest !== imageRequest) return
    officialCandidates.value = official
    officialStrong.value = Boolean(official[0] && official[0].confidence >= 0.75 && official[0].confidence - (official[1]?.confidence ?? 0) >= 0.20)
    const result = officialStrong.value ? { predictions: [], models: [], genusHint: '' } : await recognizeHybrid(
      photograph.blob,
      message => {
        if (currentRequest === imageRequest) {
          analysisProgress.value = message
        }
      },
      () => currentRequest === imageRequest
    ).catch(() => ({ predictions: [], models: [], genusHint: '' }))

    if (currentRequest !== imageRequest) return

    bioclipResult.value = null
    bioclipError.value = ''

    if (!officialStrong.value && import.meta.env.VITE_BIOCLIP_ENABLED === "true") analysisProgress.value = 'Modelo complementar 2 · Comparando características botânicas'

    const controller = new AbortController()
    bioclipController = controller

    try {
      if (!officialStrong.value && import.meta.env.VITE_BIOCLIP_ENABLED === "true") {
      const additionalResult = await recognizeBioCLIP(
        photograph.blob,
        controller.signal,
        [...new Set([...official.map(item => item.species.name), ...result.predictions.map(item => item.species.name)])].slice(0, 40)
      )

      if (currentRequest !== imageRequest) return

      bioclipResult.value = additionalResult
      }
    } catch {
      if (currentRequest !== imageRequest) return

      bioclipError.value =
        'O Modelo complementar 2 não pôde concluir a análise. Os demais modelos continuam disponíveis.'
    } finally {
      if (bioclipController === controller) {
        bioclipController = null
      }
    }

    if (currentRequest !== imageRequest) return

    predictions.value = officialStrong.value ? official : integratePredictions(result.predictions)
    originalPredictions.value = [...predictions.value]
    analysisModels.value = result.models
    genusHint.value = officialUsed.value ? '' : result.genusHint
    const top = official.slice(0, 5)
    if (top.length >= 3 && top[0]?.species.family && top.every(item => item.species.family === top[0]?.species.family)) familyHint.value = top[0].species.family

    selectedIndex.value = 0
    savedDiscoveries.value = {}
    discoveryError.value = ''

    analysisDuration.value =
      (performance.now() - startedAt) / 1000

    analysisProgress.value = 'Avaliando alterações visuais'
    const healthAbort = new AbortController()
    healthController = healthAbort
    try {
      const assessment = await assessHealth(photograph.blob, healthAbort.signal)
      if (currentRequest !== imageRequest) return
      healthResult.value = assessment
    } catch {
      if (currentRequest !== imageRequest) return
      healthError.value = true
    } finally {
      if (healthController === healthAbort) healthController = null
    }
    if (currentRequest !== imageRequest) return
    prepared.value = true

    void loadBotanicalDetails()
  } catch (cause) {
    if (currentRequest !== imageRequest) return

    error.value = cause instanceof Error
      ? cause.message
      : 'Não foi possível concluir a identificação.'
  } finally {
    if (currentRequest === imageRequest) {
      analyzing.value = false
      analysisProgress.value = ''
    }
  }
}
async function saveCurrentDiscovery() {
  const prediction = selectedPrediction.value
  const photograph = image.value
  const rank = selectedIndex.value

  if (
    !prediction ||
    !photograph ||
    savingDiscovery.value ||
    savedDiscoveries.value[rank]
  ) return

  const currentRequest = imageRequest
  const profile = botanicalProfile.value
  const now = Date.now()

  savingDiscovery.value = true
  discoveryError.value = ''

  try {
    const discovery: Discovery = {
      healthAssessment: healthResult.value ? JSON.parse(JSON.stringify(healthResult.value)) : undefined,
      observations: { ...observation.value },
      recognitionModel: prediction.source,
      identificationStatus: confirmed.value ? 'confirmed' : uncertainIdentification.value ? 'inconclusive' : 'suggested',
      evidence: prediction.evidence.map(item => ({ ...item })),
      bioclip: bioclipResult.value ? JSON.parse(JSON.stringify(bioclipResult.value)) : undefined,
      id: crypto.randomUUID(),
      scientificName: prediction.species.name,
      commonName: profile?.commonName ?? null,
      family: profile?.family || prediction.species.family,
      confidence: prediction.confidence,
      selectedRank: originalPredictions.value.indexOf(prediction) + 1,
      gbifKey: profile?.gbifKey ?? null,
      photograph: photograph.blob,
      width: photograph.width,
      height: photograph.height,
      predictions: originalPredictions.value.map(item => ({
        scientificName: item.species.name,
        family: item.species.family,
        confidence: item.confidence,
        recognitionModel: item.source,
        evidence: item.evidence.map(e => ({ ...e }))
      })),
      favorite: false,
      notes: '',
      createdAt: now,
      updatedAt: now
    }

    const id = await saveDiscovery(discovery)

    if (currentRequest !== imageRequest) return

    savedDiscoveries.value = {
      ...savedDiscoveries.value,
      [rank]: id
    }
  } catch (error) {
    if (currentRequest !== imageRequest) return

    console.error('Erro ao salvar descoberta:', error)

    const details = error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error)

    discoveryError.value =
      `Não foi possível salvar a descoberta no dispositivo. (${details})`
  } finally {
    if (currentRequest === imageRequest) {
      savingDiscovery.value = false
    }
  }
}

function formatConfidence(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    maximumFractionDigits: 1
  }).format(value)
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return `${Math.round(bytes / 1024)} KB`
}

onBeforeUnmount(() => {
  imageRequest++
  namesRequest++
  clearPreview()
})
</script>

<template>
  <section class="laboratory">
    <div class="laboratory-heading">
      <div class="section-index">
        <span>02 / Laboratório botânico</span>
        <span>{{ step }} — 03</span>
      </div>

      <h1>O que você<br /><em>encontrou?</em></h1>

      <p>
        Fotografe uma planta ou importe uma imagem para iniciar sua identificação.
      </p>
    </div>

    <BotanicalNotebook
      v-if="image"
      :key="previewUrl"
      v-model:observation="observation"
      :disabled="busy || prepared"
    />
    <div class="laboratory-workspace">
      <div class="capture-panel">
        <div class="panel-heading">
          <span><Focus :size="15" /> Espécime vegetal</span>
          <span>{{ active ? 'Câmera ativa' : 'LAB — 001' }}</span>
        </div>

        <div class="capture-area" :class="{ 'has-image': previewUrl, 'is-active': active }">
          <video
            :ref="(element) => { video = element as HTMLVideoElement | null }"
            v-show="active || cameraLoading"
            autoplay
            muted
            playsinline
          />

          <img
            v-if="previewUrl"
            :src="previewUrl"
            alt="Fotografia selecionada para identificação"
          />

          <div v-if="!active && !previewUrl && !busy" class="capture-placeholder">
            <Camera :size="48" :stroke-width="1" />
            <span>Área de captura</span>
            <small>Nenhum espécime selecionado</small>
          </div>

          <AnalysisOverlay
            v-if="analyzing || processing"
            :message="analyzing ? analysisProgress : 'Preparando fotografia'"
          />

          <div v-else-if="cameraLoading" class="processing-overlay" role="status">
            <LoaderCircle :size="30" class="spinner" />
            <span>Abrindo câmera</span>
          </div>

          <div class="capture-guides" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>

          <button
            v-if="(active || previewUrl) && !busy"
            class="clear-button"
            type="button"
            aria-label="Remover fotografia ou fechar câmera"
            @click="reset"
          >
            <X :size="20" />
          </button>

          <div v-if="prepared" class="prepared-indicator">
            <Check :size="16" />
            Análise concluída
          </div>
        </div>

        <div class="panel-footer">
          <span>Registro fotográfico</span>
          <span>{{ image ? `${image.width} × ${image.height}` : 'Aguardando captura' }}</span>
        </div>
      </div>

      <div class="control-panel">
        <div class="control-heading">
          <span class="technical-label">Protocolo de identificação</span>

          <h2>
            {{ analyzing ? 'Analisando espécime' : prepared ? 'Resultado da identificação' : image ? 'Confira a fotografia' : 'Capture um espécime' }}
          </h2>
        </div>

        <div v-if="error || cameraError" class="error-message" role="alert">
          <Info :size="19" />
          <span>{{ error || cameraError }}</span>
        </div>

        <div v-if="!active && !image" class="actions">
          <button
            class="action-button primary"
            type="button"
            :disabled="busy"
            @click="openCamera"
          >
            <Camera :size="22" />
            <span>Abrir câmera</span>
            <ArrowUpRight :size="18" />
          </button>

          <button
            class="action-button"
            type="button"
            :disabled="busy"
            @click="fileInput?.click()"
          >
            <ImagePlus :size="22" />
            <span>Importar fotografia</span>
            <ArrowUpRight :size="18" />
          </button>

          <button
            v-if="cameraError"
            class="action-button"
            type="button"
            @click="nativeCameraInput?.click()"
          >
            <Camera :size="22" />
            <span>Usar câmera do dispositivo</span>
          </button>
        </div>

        <div v-else-if="active" class="actions">
          <button class="action-button primary" type="button" @click="takePhoto">
            <Focus :size="23" />
            <span>Capturar fotografia</span>
          </button>

          <button class="action-button" type="button" :disabled="busy" @click="reset">
            <X :size="20" />
            <span>Fechar câmera</span>
          </button>
        </div>

        <div v-else-if="image" class="actions">
          <button
            v-if="!prepared"
            class="action-button primary"
            type="button"
            :disabled="analyzing"
            @click="analyzeImage"
          >
            <ScanLine :size="23" />
            <span>{{ analyzing ? 'Analisando espécie...' : 'Identificar planta' }}</span>
            <ArrowUpRight :size="18" />
          </button>

          <div v-else class="recognition-results">
            <div class="result-header">
              <span>Resultado / {{ String(selectedIndex + 1).padStart(2, '0') }}</span>
              <span>{{ analysisDuration.toFixed(2) }} s</span>
            </div>

            <div class="recognition-summary">
              <div>
                <ScanLine :size="19" />
                <span>
                  {{ officialUsed ? (modelCount > 1 ? 'Reconhecimento adaptativo' : 'Reconhecimento botânico') : modelCount === 3 ? 'Análise integrada' : 'Análise parcial' }}
                </span>
              </div>

              <small>
                {{ officialUsed ? `${modelCount} reconhecedor(es) · 1 fotografia` : `${modelCount} de 3 modelos · ${totalViews} enquadramentos` }}
              </small>
            </div>

            <div v-if="selectedPrediction" class="primary-result" :class="{ 'is-uncertain': uncertainIdentification }">
              <span class="technical-label">
                {{ identificationHeading }}
              </span>

              <PlantIdentity
                :common-name="commonName"
                :scientific-name="selectedPrediction.species.name"
                :family="botanicalProfile?.family || selectedPrediction.species.family"
                :loading="botanicalLoading"
              />

              <div class="identification-assessment" :class="{ 'uncertainty-notice': identificationState === 'uncertain' }">
                <Info :size="20" />

                <div>
                  <strong>{{ identificationTitle }}</strong>
                  <p>{{ uncertaintyMessage }}</p>
                </div>
              </div>

              <div v-if="familyHint && uncertainIdentification && selectedIndex === 0" class="genus-hint">
                <span class="technical-label">Família botânica sugerida</span>
                <strong>{{ familyHint }}</strong>
                <p>As principais hipóteses do serviço pertencem a esta família. A espécie permanece inconclusiva.</p>
              </div>
              <div v-if="genusHint && selectedIndex === 0" class="genus-hint">
                <span class="technical-label">
                  Gênero sugerido pelos modelos
                </span>

                <strong>{{ genusHint }}</strong>

                <p>
                  Existe concordância quanto ao gênero,
                  mas não quanto à espécie.
                </p>
              </div>

              <div class="recognition-evidence">
                <span class="technical-label">
                  Evidências da identificação
                </span>

                <div
                  v-for="evidence in selectedPrediction.evidence"
                  :key="evidence.source"
                  class="evidence-item"
                >
                  <div class="confidence-heading">
                    <div>
                      <span>{{ modelName(evidence.source) }}</span>

                      <small>
                        {{ evidence.rank }}ª hipótese ·
                        {{ evidence.views }} enquadramento{{ evidence.views > 1 ? 's' : '' }}
                      </small>
                    </div>

                    <strong>
                      {{ formatConfidence(evidence.score) }}
                    </strong>
                  </div>

                  <div class="confidence-track">
                    <div :style="{ width: `${evidence.score * 100}%` }" />
                  </div>
                </div>

                <div v-if="selectedPrediction.source === 'plantnet-official'" class="evidence-item">
                  <div class="confidence-heading"><span>Reconhecedor principal</span><strong>{{ formatConfidence(selectedPrediction.confidence) }}</strong></div>
                  <div class="confidence-track"><div :style="{ width: `${selectedPrediction.confidence * 100}%` }" /></div>
                </div>
                <div v-if="bioEvidence(selectedPrediction)" class="evidence-item">
                  <div class="confidence-heading"><div><span>Modelo complementar 2</span><small>{{ bioEvidence(selectedPrediction)?.rank }}ª hipótese</small></div><strong>{{ bioEvidence(selectedPrediction)?.similarity.toFixed(4) }}</strong></div>
                  <small>Similaridade vetorial, não probabilidade.</small>
                </div>
                <small class="evidence-note">
                  Pontuações individuais dos modelos, não probabilidades
                  de identificação correta.
                </small>
              </div>
            </div>
            <details v-if="predictions.length > 0" class="alternative-results result-fold" :key="previewUrl">
              <summary class="result-section-heading"><span class="result-symbol"><Focus :size="20" /></span><strong>Possibilidades de identificação</strong><small>{{ Math.min(predictions.length, 8) }}</small><ChevronDown class="fold-chevron" :size="18" /></summary>

              <p class="alternative-instruction">
                Selecione uma espécie para consultar suas informações.
              </p>

              <button
                v-for="(prediction, index) in predictions.slice(0, 8)"
                :key="prediction.species.wcvpId || prediction.species.name"
                type="button"
                class="alternative-result"
                :class="{ 'is-selected': selectedIndex === index }"
                :aria-pressed="selectedIndex === index"
                @click="selectPrediction(index)"
              >
                <span class="result-number">
                  {{ String(index + 1).padStart(2, '0') }}
                </span>

                <div class="alternative-name">
                  <strong v-if="alternativeNames[prediction.species.name]" class="alternative-popular">{{ alternativeNames[prediction.species.name] }}</strong>
                  <strong>{{ prediction.species.name }}</strong>
                  <small>Família: {{ prediction.species.family }}</small>
                  <small v-if="index === 0" class="primary-label">
                    Principal sugestão
                  </small>
                </div>

                <span class="alternative-confidence">
                  {{ evidenceCount(prediction) > 1 ? `${evidenceCount(prediction)} reconhecedores` : modelName(prediction.source) }}
                </span>

                <Check v-if="selectedIndex === index" :size="17" />
                <ArrowUpRight v-else :size="17" />
              </button>
            </details>

            <section class="bioclip-results">
              <div class="result-section-heading"><span class="result-symbol"><Check :size="20" /></span><strong>Revisão da identificação</strong></div>
              <p v-if="!selectedPrediction">Nenhum modelo apresentou hipóteses. Pesquise uma espécie no acervo.</p>
              <button v-if="selectedPrediction && !confirmed" class="action-button primary" :disabled="savingDiscovery || Boolean(savedDiscoveries[selectedIndex])" @click="confirmSelection">Confirmar espécie selecionada</button>
              <p v-if="confirmed" class="confirmed-note"><Check :size="18" /> Espécie confirmada por você.</p>
              <form class="manual-search" @submit.prevent="searchManual">
                <label for="manual-species">Pesquisar outra espécie</label>
                <div class="manual-fields"><input id="manual-species" v-model="manualQuery" placeholder="Nome popular ou científico" @input="manualRequest++; manualResults = []; manualLoading = false; manualError = ''" />
                <button class="action-button" :disabled="manualLoading || manualQuery.trim().length < 2"><Search :size="17" /> {{ manualLoading ? 'Pesquisando...' : 'Buscar no acervo' }}</button></div>
              </form>
              <p v-if="manualError" role="status">{{ manualError }}</p>
              <button v-for="item in manualResults" :key="item.id" class="action-button manual-option" :disabled="savingDiscovery" @click="chooseManual(item)">{{ item.scientific_name }} · {{ item.family }}</button>

              <small v-if="officialError">{{ officialError }}</small>
              <small v-if="bioclipError">{{ bioclipError }}</small>
            </section>
            <HealthAssessment v-if="healthResult" :result="healthResult" :original="previewUrl" />
            <p v-else-if="healthError" role="status">Avaliação visual indisponível. A identificação botânica foi preservada.</p>
            <template v-if="selectedPrediction">
<BotanicalDetails
              :scientific-name="selectedPrediction.species.name"
              :profile="botanicalProfile"
              :loading="botanicalLoading"
              :error="botanicalError"
              @retry="loadBotanicalDetails"
            />

<BotanicalReferences
  v-if="selectedPrediction"
  :scientific-name="selectedPrediction.species.name"
  :comparison-image="previewUrl"
/>

<WcvpTaxonomy
  v-if="selectedPrediction"
  :scientific-name="selectedPrediction.species.name"
/>
<BotanicalToxicity :scientific-name="selectedPrediction.species.name" />

<BrazilianFlora :scientific-name="selectedPrediction.species.name" />



            <div class="discovery-actions">
              <button
                type="button"
                class="save-discovery-button"
                :class="{ 'is-saved': savedDiscoveries[selectedIndex] }"
                :disabled="savingDiscovery || Boolean(savedDiscoveries[selectedIndex])"
                @click="saveCurrentDiscovery"
              >
                <LoaderCircle
                  v-if="savingDiscovery"
                  :size="21"
                  class="spinner"
                />

                <BookmarkCheck
                  v-else-if="savedDiscoveries[selectedIndex]"
                  :size="21"
                />

                <Bookmark v-else :size="21" />

                <span>
                  {{
                    savingDiscovery
                      ? 'Salvando descoberta...'
                      : savedDiscoveries[selectedIndex]
                        ? 'Registro salvo'
                        : 'Salvar descoberta'
                  }}
                </span>
              </button>

              <RouterLink
                v-if="savedDiscoveries[selectedIndex]"
                :to="{ name: 'discoveries' }"
                class="discoveries-link"
              >
                Ver minhas descobertas
                <ArrowUpRight :size="16" />
              </RouterLink>

              <p
                v-if="discoveryError"
                class="discovery-error"
                role="alert"
              >
                {{ discoveryError }}
              </p>

              <p class="discovery-note">
                A fotografia e a hipótese selecionada serão armazenadas neste dispositivo.
              </p>
            </div>

            </template>
            <div class="result-disclaimer">
              <Info :size="17" />
              <p>
                Identificação experimental por inteligência artificial.
                O resultado não confirma a espécie nem sua segurança para consumo.
              </p>
            </div>
          </div>

          <button class="action-button" type="button" :disabled="processing || cameraLoading" @click="reset">
            <ArrowLeft :size="20" />
            <span>{{ analyzing ? 'Cancelar análise' : prepared ? 'Nova identificação' : 'Trocar fotografia' }}</span>
          </button>
        </div>

        <section v-if="image" class="image-details">
          <h3 class="technical-label">Dados técnicos da fotografia</h3>

          <dl>
            <div>
              <dt>Resolução original</dt>
              <dd>{{ image.originalWidth }} × {{ image.originalHeight }}</dd>
            </div>
            <div>
              <dt>Resolução processada</dt>
              <dd>{{ image.width }} × {{ image.height }}</dd>
            </div>
            <div>
              <dt>Tamanho original</dt>
              <dd>{{ formatSize(image.originalSize) }}</dd>
            </div>
            <div>
              <dt>Tamanho processado</dt>
              <dd>{{ formatSize(image.processedSize) }}</dd>
            </div>
            <div>
              <dt>Formato</dt>
              <dd>JPEG</dd>
            </div>
          </dl>
        </section>

        <div v-else class="capture-tips">
          <span class="technical-label">Orientações de captura</span>

          <ul>
            <li><span>01</span> Utilize iluminação natural.</li>
            <li><span>02</span> Mantenha a planta em foco.</li>
            <li><span>03</span> Evite objetos sobrepostos.</li>
          </ul>
        </div>

        
        <div class="privacy-note">
          <Info :size="16" />
          <div><p>A fotografia é enviada ao serviço externo de identificação Pl@ntNet. Modelos complementares podem ser utilizados quando necessário.</p></div>
        </div>
      </div>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      hidden
      @change="handleFile"
    />

    <input
      ref="nativeCameraInput"
      type="file"
      accept="image/*"
      capture="environment"
      hidden
      @change="handleFile"
    />
  </section>
</template>

<style scoped lang="scss">
.laboratory {
  padding: 24px var(--page-padding) 32px;
  max-width: 1600px;
  margin-inline: auto;
}

.section-index {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-ink);
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
}

.laboratory-heading {
  margin-bottom: 24px;

  h1 {
    margin-top: 20px;
    font-family: var(--font-display);
    font-size: clamp(38px, 10vw, 88px);
    font-weight: 800;
    letter-spacing: -.065em;
    line-height: .95;

    em {
      font-family: var(--font-serif);
      font-weight: 400;
      letter-spacing: -.035em;
    }
  }

  p {
    max-width: 450px;
    margin-top: 16px;
    color: var(--color-muted);
    font-size: 14px;
    line-height: 1.6;
  }
}

.laboratory-workspace {
  display: grid;
  gap: 24px;
}

.capture-panel {
  min-width: 0;
  border: 1px solid var(--color-ink);
}

.panel-heading,
.panel-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 12px;
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;

  span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
}

.panel-heading {
  background: var(--color-primary);
}

.panel-footer {
  border-top: 1px solid var(--color-ink);
}

.capture-area {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  isolation: isolate;
  border-top: 1px solid var(--color-ink);
  background-color: var(--color-mineral);
  background-image:
    linear-gradient(#22251f09 1px, transparent 1px),
    linear-gradient(90deg, #22251f09 1px, transparent 1px);
  background-size: 24px 24px;

  &.is-active,
  &.has-image {
    background: var(--color-ink);
  }

  video,
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}

.capture-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 20px;
  text-align: center;
  color: var(--color-muted);

  span {
    font-family: var(--font-mono);
    font-size: 12px;
    text-transform: uppercase;
  }

  small {
    font-size: 11px;
  }
}

.capture-guides {
  position: absolute;
  inset: 15px;
  pointer-events: none;
  color: var(--color-ink);

  span {
    position: absolute;
    width: 22px;
    height: 22px;
    border: 0 solid currentColor;

    &:nth-child(1) {
      top: 0;
      left: 0;
      border-top-width: 2px;
      border-left-width: 2px;
    }

    &:nth-child(2) {
      top: 0;
      right: 0;
      border-top-width: 2px;
      border-right-width: 2px;
    }

    &:nth-child(3) {
      bottom: 0;
      left: 0;
      border-bottom-width: 2px;
      border-left-width: 2px;
    }

    &:nth-child(4) {
      bottom: 0;
      right: 0;
      border-bottom-width: 2px;
      border-right-width: 2px;
    }
  }
}

.is-active .capture-guides,
.has-image .capture-guides {
  color: var(--color-primary);
}

.clear-button {
  position: absolute;
  top: 10px;
  right: 10px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  background: var(--color-canvas);
  border: 1px solid var(--color-ink);
}

.control-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
}

.control-heading {
  h2 {
    margin-top: 8px;
    font-family: var(--font-display);
    font-size: 25px;
    font-weight: 700;
    letter-spacing: -.04em;
  }
}

.actions {
  display: grid;
  gap: 9px;
}

.action-button {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 14px 16px;
  text-align: left;
  background: transparent;
  border: 1px solid var(--color-ink);
  font-size: 14px;
  font-weight: 600;
  transition: background var(--transition);

  span {
    flex: 1;
  }

  &.primary {
    background: var(--color-primary);
  }

  &:active:not(:disabled) {
    background: var(--color-mineral);
  }
}

.capture-tips,
.image-details {
  padding-top: 16px;
  border-top: 1px solid var(--color-ink);
}

.capture-tips ul {
  display: grid;
  gap: 12px;
  margin: 15px 0 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 13px;

    span {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--color-muted);
    }
  }
}

.image-details dl {
  margin-top: 12px;

  div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--color-line);
    font-size: 12px;
  }

  dd {
    font-family: var(--font-mono);
    text-align: right;
  }
}

.privacy-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.5;

  svg {
    flex-shrink: 0;
  }
}

.error-message,
.model-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--color-ink);
  font-size: 13px;

  svg {
    flex-shrink: 0;
  }
}

.error-message {
  background: #e6c5b8;
}

.model-notice {
  background: var(--color-primary);

  p {
    margin-top: 5px;
    font-size: 12px;
    line-height: 1.5;
  }
}

.prepared-indicator {
  position: absolute;
  bottom: 24px;
  left: 24px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: var(--color-primary);
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
}

.processing-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: var(--color-mineral);
  font-family: var(--font-mono);
  font-size: 11px;
  text-transform: uppercase;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (hover: hover) {
  .action-button:hover:not(:disabled) {
    background: var(--color-mineral);
  }

  .action-button.primary:hover:not(:disabled) {
    background: var(--color-accent);
  }
}

@media (min-width: 900px) {
  .laboratory {
    padding-top: 36px;
    padding-bottom: 64px;
  }

  .laboratory-heading {
    margin-bottom: 36px;
  }

  .laboratory-workspace {
    grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr);
    align-items: start;
    gap: clamp(24px, 4vw, 64px);
  }

  .control-panel {
    padding-top: 4px;
  }

  .capture-area {
    aspect-ratio: 5 / 4;
  }

  .panel-heading,
  .panel-footer {
    padding: 14px 16px;
    font-size: 11px;
  }

  .capture-guides {
    inset: 24px;
  }
}

.recognition-results {
  border: 1px solid var(--color-ink);
}

.result-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--color-ink);
  color: var(--color-canvas);
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
}

.primary-result {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: clamp(18px, 3vw, 28px);
  background: var(--color-primary);
  border-bottom: 1px solid var(--color-ink);

  h3 {
    font-family: var(--font-serif);
    font-size: clamp(32px, 6vw, 48px);
    font-style: italic;
    font-weight: 400;
    line-height: 1;
    overflow-wrap: anywhere;
  }
}

.result-family {
  font-family: var(--font-mono);
  font-size: 12px;
}

.confidence-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  font-size: 12px;

  strong {
    font-family: var(--font-display);
    font-size: 26px;
    font-weight: 800;
  }
}

.confidence-track {
  height: 8px;
  background: #22251f25;
  overflow: hidden;

  div {
    height: 100%;
    background: var(--color-ink);
    transition: width 500ms ease;
  }
}

.alternative-results {
  padding: 18px 16px;

  > .technical-label {
    display: block;
    margin-bottom: 12px;
  }
}

.alternative-result {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 13px 0;
  border-bottom: 1px solid var(--color-line);
}

.result-number {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--color-muted);
}

.alternative-name {
  display: flex;
  flex-direction: column;
  gap: 4px;

  strong {
    font-size: 13px;
    font-weight: 500;
    font-style: italic;
    overflow-wrap: anywhere;
  }

  small {
    font-size: 10px;
    color: var(--color-muted);
  }
}

.alternative-confidence {
  font-family: var(--font-mono);
  font-size: 11px;
}

.result-disclaimer {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 16px;
  border-top: 1px solid var(--color-line);
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.6;

  svg {
    flex-shrink: 0;
  }
}


.primary-result {
  h3.has-common-name {
    font-family: var(--font-display);
    font-style: normal;
    font-weight: 800;
    letter-spacing: -.055em;
    font-size: clamp(30px, 7vw, 46px);
  }
}

.scientific-name {
  font-family: var(--font-serif);
  font-style: italic;
  font-size: clamp(23px, 5vw, 30px);
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.alternative-results {
  border-top: 1px solid var(--color-ink);
}

.image-details summary {
  cursor: pointer;
  min-height: 36px;
  line-height: 36px;
}

.recognition-results {
  min-width: 0;
}

@media (min-width: 900px) {
  .capture-panel {
    position: sticky;
    top: 140px;
    align-self: start;
  }
}


.alternative-instruction {
  margin-bottom: 14px;
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1.6;
}

.alternative-results {
  display: grid;
  gap: 6px;
  border-top: 0;

  > .technical-label {
    margin-bottom: 0;
  }
}

.alternative-result {
  grid-template-columns: 22px minmax(0, 1fr) auto 18px;
  width: 100%;
  min-height: 64px;
  padding: 12px 10px;
  border: 1px solid var(--color-line);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background var(--transition);

  &.is-selected {
    border-color: var(--color-ink);
    background: color-mix(
      in srgb,
      var(--color-primary) 35%,
      var(--color-surface)
    );
  }

  &:focus-visible {
    outline: 2px solid var(--color-ink);
    outline-offset: 2px;
  }
}

.alternative-name .primary-label {
  width: fit-content;
  padding: 3px 6px;
  background: var(--color-primary);
  color: var(--color-ink);
  font-size: 9px;
  font-family: var(--font-mono);
  text-transform: uppercase;
}

@media (hover: hover) {
  .alternative-result:not(.is-selected):hover {
    background: var(--color-mineral);
  }
}


.discovery-actions {
  display: grid;
  gap: 12px;
  padding: 18px 16px;
  border-top: 1px solid var(--color-ink);
}

.save-discovery-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 54px;
  padding: 14px;
  border: 1px solid var(--color-ink);
  background: var(--color-primary);
  color: var(--color-ink);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background var(--transition);

  &:disabled {
    cursor: default;
  }

  &:disabled:not(.is-saved) {
    opacity: .65;
  }

  &.is-saved {
    background: var(--color-mineral);
    border-color: var(--color-line);
  }

  &:focus-visible {
    outline: 2px solid var(--color-ink);
    outline-offset: 3px;
  }
}

.discoveries-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  border: 1px solid var(--color-line);
  font-size: 12px;
  font-weight: 600;
}

.discovery-note,
.discovery-error {
  margin: 0;
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.6;
}

.discovery-error {
  padding: 12px;
  border: 1px solid var(--color-terracotta);
  background: #e6c5b8;
  color: var(--color-ink);
}

@media (hover: hover) {
  .save-discovery-button:hover:not(:disabled) {
    background: var(--color-accent);
  }

  .discoveries-link:hover {
    background: var(--color-mineral);
  }
}

@media (min-width: 900px) {
  .discovery-actions {
    padding: 24px;
  }
}

.prediction-name-label {
  font-family: var(--font-mono);
  font-size: 8px;
  font-weight: 500;
  letter-spacing: .04em;
  text-transform: uppercase;
  color: var(--color-muted);
}

.recognition-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 14px 16px;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-ink);

  > div {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
  }

  small {
    font-family: var(--font-mono);
    color: var(--color-muted);
    font-size: 10px;
    line-height: 1.5;
  }
}

.recognition-evidence {
  display: grid;
  gap: 13px;
  padding-top: 12px;
  border-top: 1px solid var(--color-line);
  margin-top: 4px;

  .confidence-heading {
    margin-top: 0;

    > div {
      display: grid;
      gap: 4px;
    }

    small {
      color: var(--color-muted);
      font-size: 10px;
    }

    strong {
      font-size: 23px;
      flex-shrink: 0;
    }
  }
}

.evidence-item {
  display: grid;
  gap: 9px;
}

.evidence-note {
  color: var(--color-muted);
  font-size: 10px;
  line-height: 1.6;
}

.genus-hint {
  display: grid;
  gap: 6px;
  padding: 14px;
  border: 1px solid var(--color-line);

  strong {
    font-family: var(--font-serif);
    font-size: 28px;
    font-style: italic;
    font-weight: 400;
  }

  p {
    font-size: 12px;
    line-height: 1.5;
    color: var(--color-muted);
  }
}

.alternative-confidence {
  font-size: 10px;
  color: var(--color-muted);
  white-space: nowrap;
}
.primary-result.is-uncertain {
  background: var(--color-surface);
  border-left: 4px solid #829BAD;
}

.uncertainty-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  margin-top: 5px;
  background: #DFE6EB;
  border: 1px solid #829BAD;
  color: #36566D;

  svg {
    flex-shrink: 0;
  }

  strong {
    font-size: 13px;
  }

  p {
    margin-top: 5px;
    font-size: 12px;
    line-height: 1.6;
  }
}


.identification-assessment {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px;
  border: 1px solid var(--color-line);

  svg {
    flex-shrink: 0;
  }

  strong {
    display: block;
    font-size: 12px;
    font-weight: 600;
  }

  p {
    margin-top: 4px;
    font-size: 11px;
    line-height: 1.6;
  }

  &:not(.uncertainty-notice) {
    background: color-mix(
      in srgb,
      var(--color-surface) 35%,
      transparent
    );
  }

  &.uncertainty-notice {
    border-color: #829BAD;
  }
}


.laboratory { width: 100%; box-sizing: border-box; min-width: 0; }
.laboratory-workspace { grid-template-columns: minmax(0, 1fr); }
.capture-area { aspect-ratio: 16 / 10; max-height: 420px; }
.alternative-name .alternative-popular { font-style: normal; font-weight: 700; font-size: 14px; }
.lab-information { display: grid; gap: 10px; padding: 16px; border: 1px solid var(--color-line); background: var(--color-surface); }
.lab-information h3 { font-family: var(--font-display); font-size: 19px; }
.lab-information p { font-size: 12px; line-height: 1.65; color: var(--color-muted); }
@media (min-width: 900px) {
  .laboratory-workspace { grid-template-columns: minmax(0, 1fr) minmax(300px, 1.25fr); }
  .capture-area { aspect-ratio: 16 / 10; }
}
@media (max-width: 899px) {
  .laboratory { margin-inline: auto; align-self: start; }
  .laboratory-heading { text-align: left; }
  .capture-panel, .control-panel { width: 100%; min-width: 0; }
}
</style>
<style scoped>
.bioclip-results {
  display: grid;
  gap: 18px;
  padding: 22px;
  border: 1px solid var(--color-line, #BDBFB1);
  background: var(--color-surface, #F3F1E7);
}

.bioclip-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.bioclip-header h3 {
  margin: 6px 0 0;
  font-family: var(--font-display);
  font-size: 26px;
}

.bioclip-metadata {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 11px;
}

.bioclip-predictions {
  display: grid;
  border-top: 1px solid var(--color-line, #BDBFB1);
}

.bioclip-prediction {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid var(--color-line, #BDBFB1);
}

.bioclip-rank {
  font-family: var(--font-mono);
  font-size: 11px;
  opacity: .65;
}

.bioclip-species,
.bioclip-similarity {
  display: grid;
  gap: 4px;
}

.bioclip-species strong {
  font-family: var(--font-serif);
  font-size: 19px;
  font-style: italic;
  font-weight: 400;
  overflow-wrap: anywhere;
}

.bioclip-species small,
.bioclip-similarity small {
  font-size: 11px;
  opacity: .7;
}

.bioclip-similarity {
  text-align: right;
}

.bioclip-similarity strong {
  font-family: var(--font-mono);
  font-size: 14px;
}

.bioclip-note {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  opacity: .75;
}

@media (max-width: 600px) {
  .bioclip-results {
    padding: 15px;
    gap: 14px;
  }

  .bioclip-prediction {
    grid-template-columns: 20px minmax(0, 1fr) auto;
    gap: 8px;
  }

  .bioclip-species strong {
    font-size: 16px;
  }

  .bioclip-similarity strong {
    font-size: 12px;
  }
}

.laboratory { width: 100%; box-sizing: border-box; min-width: 0; }
.laboratory-workspace { grid-template-columns: minmax(0, 1fr); }
.capture-area { aspect-ratio: 16 / 10; max-height: 420px; }
.alternative-name .alternative-popular { font-style: normal; font-weight: 700; font-size: 14px; }
.lab-information { display: grid; gap: 10px; padding: 16px; border: 1px solid var(--color-line); background: var(--color-surface); }
.lab-information h3 { font-family: var(--font-display); font-size: 19px; }
.lab-information p { font-size: 12px; line-height: 1.65; color: var(--color-muted); }
@media (min-width: 900px) {
  .laboratory-workspace { grid-template-columns: minmax(0, 1fr) minmax(300px, 1.25fr); }
  .capture-area { aspect-ratio: 16 / 10; }
}
@media (max-width: 899px) {
  .laboratory { margin-inline: auto; align-self: start; }
  .laboratory-heading { text-align: left; }
  .capture-panel, .control-panel { width: 100%; min-width: 0; }
}
</style>

<style scoped>
.manual-search { display: grid; gap: 8px; }
.manual-search input { width: 100%; min-width: 0; padding: 12px; border: 1px solid var(--color-line); background: var(--color-canvas); color: var(--color-ink); }

.laboratory { width: 100%; box-sizing: border-box; min-width: 0; }
.laboratory-workspace { grid-template-columns: minmax(0, 1fr); }
.capture-area { aspect-ratio: 16 / 10; max-height: 420px; }
.alternative-name .alternative-popular { font-style: normal; font-weight: 700; font-size: 14px; }
.lab-information { display: grid; gap: 10px; padding: 16px; border: 1px solid var(--color-line); background: var(--color-surface); }
.lab-information h3 { font-family: var(--font-display); font-size: 19px; }
.lab-information p { font-size: 12px; line-height: 1.65; color: var(--color-muted); }
@media (min-width: 900px) {
  .laboratory-workspace { grid-template-columns: minmax(0, 1fr) minmax(300px, 1.25fr); }
  .capture-area { aspect-ratio: 16 / 10; }
}
@media (max-width: 899px) {
  .laboratory { margin-inline: auto; align-self: start; }
  .laboratory-heading { text-align: left; }
  .capture-panel, .control-panel { width: 100%; min-width: 0; }
}
</style>

<style scoped>
.result-fold, .bioclip-results { padding: 16px; border: 1px solid var(--color-line); background: var(--color-surface); min-width: 0; }
.result-fold:not([open]) { padding-bottom: 16px; }
.result-section-heading { display: flex; align-items: center; gap: 12px; min-width: 0; font-family: var(--font-display); font-size: 16px; }
.result-section-heading strong { flex: 1; font-weight: 600; }
.result-section-heading small { font-family: var(--font-mono); color: var(--color-muted); }
.result-symbol { display: grid; place-items: center; width: 40px; height: 40px; flex-shrink: 0; background: var(--color-primary); border: 1px solid var(--color-ink); }
summary.result-section-heading { cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
.result-fold[open] .fold-chevron { transform: rotate(180deg); }
.result-fold[open] summary { padding-bottom: 12px; border-bottom: 1px solid var(--color-line); }
.result-fold .alternative-result { margin-top: 6px; }
.confirmed-note { display: flex; align-items: center; gap: 8px; padding: 12px; margin: 0; background: color-mix(in srgb, var(--color-primary) 25%, var(--color-surface)); border: 1px solid var(--color-line); font-size: 13px; }
.manual-search label { font-size: 12px; font-weight: 600; }
.manual-fields { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
.manual-fields input { min-height: 46px; font: inherit; font-size: 13px; }
.manual-fields button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; }
.manual-option { text-align: left; overflow-wrap: anywhere; }
@media(max-width: 600px) { .manual-fields { grid-template-columns: 1fr; } .result-section-heading { font-size: 14px; } }
</style>
