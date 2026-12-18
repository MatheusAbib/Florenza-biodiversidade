export const encyclopediaTopics = [
  {
    id: 'reino-vegetal',
    number: '01',
    category: 'Classificação',
    title: 'Reino vegetal',
    description: 'A diversidade das plantas, suas origens e relações evolutivas.',
    keywords: 'briófitas musgos samambaias pteridófitas gimnospermas angiospermas evolução classificação',
    color: 'primary',
    available: true
  },
  {
    id: 'familias-botanicas',
    number: '02',
    category: 'Taxonomia',
    title: 'Famílias botânicas',
    description: 'As relações de parentesco entre gêneros e espécies vegetais.',
    keywords: 'família gênero espécie araceae asteraceae orchidaceae taxonomia',
    color: 'surface',
    available: true
  },
  {
    id: 'morfologia',
    number: '03',
    category: 'Anatomia',
    title: 'Morfologia vegetal',
    description: 'Estruturas, órgãos e funções que constituem uma planta.',
    keywords: 'folhas raízes caules flores frutos sementes anatomia',
    color: 'surface',
    available: true
  },
  {
    id: 'biomas',
    number: '04',
    category: 'Ecologia',
    title: 'Biomas e ecossistemas',
    description: 'A relação entre vegetação, clima e ambientes naturais.',
    keywords: 'amazônia cerrado caatinga pantanal pampa mata atlântica clima',
    color: 'accent',
    available: true
  },
  {
    id: 'conservacao',
    number: '05',
    category: 'Biodiversidade',
    title: 'Conservação vegetal',
    description: 'Ameaças, endemismo e preservação da diversidade das plantas.',
    keywords: 'extinção espécies ameaçadas nativas invasoras conservação',
    color: 'terracotta',
    available: true
  },
  {
    id: 'glossario',
    number: '06',
    category: 'Terminologia',
    title: 'Glossário botânico',
    description: 'Conceitos e definições fundamentais para compreender a botânica.',
    keywords: 'dicionário termos conceitos fotossíntese clorofila',
    color: 'mineral',
    available: true
  }
] as const

export const plantGroups = [
  {
    id: 'bryophytes',
    number: '01',
    title: 'Briófitas',
    subtitle: 'Plantas não vasculares',
    description: 'Grupo tradicional que reúne musgos, hepáticas e antóceros. Não possuem os tecidos vasculares típicos das traqueófitas e apresentam o gametófito como fase dominante do ciclo de vida.',
    vascular: false,
    seeds: false,
    flowers: false,
    fruits: false,
    reproduction: 'Esporos',
    examples: ['Musgos', 'Hepáticas', 'Antóceros'],
    habitat: 'Ambientes variados, frequentemente úmidos e sombreados.',
    color: '#A7B38A'
  },
  {
    id: 'ferns',
    number: '02',
    title: 'Vasculares sem sementes',
    subtitle: 'Licófitas e samambaias',
    description: 'Plantas com tecidos especializados no transporte de água e nutrientes. Não produzem sementes e apresentam o esporófito como fase dominante do ciclo de vida.',
    vascular: true,
    seeds: false,
    flowers: false,
    fruits: false,
    reproduction: 'Esporos',
    examples: ['Samambaias', 'Cavalinhas', 'Licopódios'],
    habitat: 'Florestas, áreas úmidas e outros ambientes terrestres.',
    color: '#C6D875'
  },
  {
    id: 'gymnosperms',
    number: '03',
    title: 'Gimnospermas',
    subtitle: 'Plantas com sementes não encerradas em frutos',
    description: 'Plantas vasculares que produzem sementes, mas não flores e frutos verdadeiros. Em muitas espécies, as estruturas reprodutivas estão organizadas em cones.',
    vascular: true,
    seeds: true,
    flowers: false,
    fruits: false,
    reproduction: 'Sementes',
    examples: ['Pinheiros', 'Araucárias', 'Cicas', 'Ginkgo'],
    habitat: 'Florestas temperadas, subtropicais e outros ambientes.',
    color: '#A6A2C7'
  },
  {
    id: 'angiosperms',
    number: '04',
    title: 'Angiospermas',
    subtitle: 'Plantas com flores',
    description: 'Plantas vasculares caracterizadas pela presença de flores e óvulos encerrados em carpelos. Após a fecundação, os óvulos originam sementes e o ovário geralmente se desenvolve em fruto.',
    vascular: true,
    seeds: true,
    flowers: true,
    fruits: true,
    reproduction: 'Sementes',
    examples: ['Orquídeas', 'Girassóis', 'Mangueiras', 'Gramíneas'],
    habitat: 'Grande variedade de ambientes terrestres e aquáticos.',
    color: '#BD765C'
  }
] as const

export type PlantGroup = typeof plantGroups[number]
export type PlantGroupId = PlantGroup['id']