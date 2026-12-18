import type { ModelEvidence } from '../../modules/laboratory/recognitionFusion'
import type { BioCLIPResult } from '../../modules/laboratory/bioclipRecognizer'

export interface DiscoveryPrediction {
  recognitionModel?: 'plantid' | 'plantnet' | 'bioclip' | 'manual' | 'plantnet-official'
  evidence?: ModelEvidence[]
  scientificName: string
  family: string
  confidence: number
}

export interface Discovery {
  healthAssessment?: import('../../modules/laboratory/healthAssessment').HealthResult
  observations?: { organ: string; shape: string; symptoms: string }
  additionalPhotographs?: Blob[]
  photoEvidence?: import('../../modules/laboratory/recognitionFusion').HybridPrediction[][]
  recognitionModel?: 'plantid' | 'plantnet' | 'bioclip' | 'manual' | 'plantnet-official'
  identificationStatus?: 'confirmed' | 'inconclusive' | 'suggested'
  evidence?: ModelEvidence[]
  bioclip?: BioCLIPResult
  id: string
  scientificName: string
  commonName: string | null
  family: string
  confidence: number
  selectedRank: number
  gbifKey: number | null
  photograph: Blob
  width: number
  height: number
  predictions: DiscoveryPrediction[]
  favorite: boolean
  notes: string
  createdAt: number
  updatedAt: number
}
