import { kingdom } from './kingdom'
import { families } from './families'
import { morphology } from './morphology'
import { ecosystems } from './ecosystems'
import { conservation } from './conservation'

export const articles: Record<string, string> = {
  'reino-vegetal': kingdom,
  'familias-botanicas': families,
  'morfologia': morphology,
  'biomas': ecosystems,
  'conservacao': conservation
}

export const references: Record<string, { name: string; url: string }[]> = {
  'reino-vegetal': [
    { name: 'OpenStax — Biology 2e', url: 'https://openstax.org/details/books/biology-2e' },
    { name: 'Royal Botanic Gardens, Kew', url: 'https://www.kew.org/' }
  ],
  'familias-botanicas': [
    { name: 'Plants of the World Online', url: 'https://powo.science.kew.org/' },
    { name: 'Flora e Funga do Brasil', url: 'https://floradobrasil.jbrj.gov.br/' },
    { name: 'GBIF', url: 'https://www.gbif.org/' }
  ],
  'morfologia': [
    { name: 'OpenStax — Biology 2e', url: 'https://openstax.org/details/books/biology-2e' }
  ],
  'biomas': [
    { name: 'IBGE — Biomas', url: 'https://www.ibge.gov.br/' },
    { name: 'Ministério do Meio Ambiente', url: 'https://www.gov.br/mma/' },
    { name: 'Flora e Funga do Brasil', url: 'https://floradobrasil.jbrj.gov.br/' }
  ],
  'conservacao': [
    { name: 'IUCN Red List', url: 'https://www.iucnredlist.org/' },
    { name: 'Centro Nacional de Conservação da Flora', url: 'https://cncflora.jbrj.gov.br/' },
    { name: 'Convention on Biological Diversity', url: 'https://www.cbd.int/' },
    { name: 'Society for Ecological Restoration', url: 'https://www.ser.org/' }
  ]
}