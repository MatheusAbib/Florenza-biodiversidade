export interface FigurePart {
  id: string
  name: string
  description: string
  color: string
  x: number
  y: number
}

export interface FigureDefinition {
  id: string
  title: string
  caption: string
  parts: FigurePart[]
}

export const figures: Record<string, FigureDefinition> = {
  cell: {
    id: 'cell',
    title: 'Estrutura da célula vegetal',
    caption: 'Representação esquemática de uma célula vegetal fotossintetizante. Estruturas sem escala proporcional.',
    parts: [
      { id: 'wall', name: 'Parede celular', description: 'Oferece sustentação e resistência mecânica. É constituída principalmente por polissacarídeos, incluindo celulose.', color: '#426B32', x: 110, y: 90 },
      { id: 'membrane', name: 'Membrana plasmática', description: 'Controla seletivamente a passagem de substâncias entre a célula e o ambiente.', color: '#A7B38A', x: 130, y: 280 },
      { id: 'nucleus', name: 'Núcleo', description: 'Armazena a maior parte do material genético e participa da regulação das atividades celulares.', color: '#BD765C', x: 205, y: 220 },
      { id: 'vacuole', name: 'Vacúolo central', description: 'Participa do armazenamento, da regulação osmótica e da manutenção da pressão de turgor.', color: '#A6A2C7', x: 330, y: 185 },
      { id: 'chloroplast', name: 'Cloroplastos', description: 'Realizam a fotossíntese. Seus tilacoides contêm pigmentos e componentes das reações dependentes de luz.', color: '#C6D875', x: 470, y: 100 },
      { id: 'mitochondria', name: 'Mitocôndrias', description: 'Participam da respiração celular e da produção de ATP, disponibilizando energia para processos metabólicos.', color: '#D8AC77', x: 445, y: 280 }
    ]
  },
  photosynthesis: {
    id: 'photosynthesis',
    title: 'Fluxos da fotossíntese',
    caption: 'Modelo simplificado das entradas e dos produtos associados à fotossíntese.',
    parts: [
      { id: 'light', name: 'Energia luminosa', description: 'A energia absorvida pelos pigmentos impulsiona as reações fotoquímicas.', color: '#D8AC77', x: 320, y: 55 },
      { id: 'carbon', name: 'Dióxido de carbono', description: 'Entra principalmente pelos estômatos e fornece carbono para a síntese de compostos orgânicos.', color: '#A6A2C7', x: 90, y: 140 },
      { id: 'water', name: 'Água', description: 'Absorvida pelas raízes e transportada pelo xilema. Participa das reações fotoquímicas.', color: '#91B5C5', x: 90, y: 275 },
      { id: 'leaf', name: 'Cloroplastos', description: 'Local onde ocorrem as reações dependentes de luz e o ciclo de Calvin.', color: '#C6D875', x: 320, y: 190 },
      { id: 'oxygen', name: 'Oxigênio', description: 'Liberado como resultado da oxidação da água nas reações dependentes de luz.', color: '#A7B38A', x: 550, y: 140 },
      { id: 'sugar', name: 'Compostos orgânicos', description: 'O carbono fixado origina moléculas utilizadas na síntese de açúcares e outras substâncias.', color: '#BD765C', x: 550, y: 275 }
    ]
  },
  roots: {
    id: 'roots',
    title: 'Sistemas radiculares',
    caption: 'Comparação esquemática entre sistemas pivotantes, fasciculados e raízes adventícias.',
    parts: [
      { id: 'taproot', name: 'Sistema pivotante', description: 'Apresenta uma raiz principal conspícua, da qual surgem raízes laterais. Ocorre frequentemente em eudicotiledôneas.', color: '#BD765C', x: 120, y: 205 },
      { id: 'fibrous', name: 'Sistema fasciculado', description: 'Apresenta numerosas raízes de dimensões relativamente semelhantes. É frequente nas gramíneas.', color: '#A7B38A', x: 320, y: 205 },
      { id: 'adventitious', name: 'Raízes adventícias', description: 'Originam-se de estruturas diferentes da raiz principal, como caules e folhas.', color: '#A6A2C7', x: 520, y: 205 }
    ]
  },
  flower: {
    id: 'flower',
    title: 'Organização de uma flor',
    caption: 'Corte longitudinal esquemático de uma flor completa. A organização varia entre espécies.',
    parts: [
      { id: 'petal', name: 'Pétala', description: 'Integra a corola e pode participar da atração de polinizadores.', color: '#A6A2C7', x: 190, y: 120 },
      { id: 'sepal', name: 'Sépala', description: 'Integra o cálice e frequentemente protege o botão floral durante seu desenvolvimento.', color: '#A7B38A', x: 235, y: 265 },
      { id: 'anther', name: 'Antera', description: 'Região do estame onde são produzidos os grãos de pólen.', color: '#D8AC77', x: 260, y: 95 },
      { id: 'stigma', name: 'Estigma', description: 'Superfície receptora do pólen, localizada na região superior do carpelo.', color: '#BD765C', x: 320, y: 55 },
      { id: 'style', name: 'Estilete', description: 'Região que conecta o estigma ao ovário e pela qual pode crescer o tubo polínico.', color: '#C6D875', x: 320, y: 150 },
      { id: 'ovary', name: 'Ovário', description: 'Região do carpelo que contém os óvulos e geralmente participa da formação do fruto.', color: '#A7B38A', x: 320, y: 240 },
      { id: 'ovule', name: 'Óvulo', description: 'Estrutura que contém o gametófito feminino e pode originar uma semente após a fecundação.', color: '#BD765C', x: 335, y: 245 }
    ]
  },
  leaf: {
    id: 'leaf',
    title: 'Estrutura interna da folha',
    caption: 'Corte transversal simplificado de uma folha com diferenciação do mesofilo.',
    parts: [
      { id: 'cuticle', name: 'Cutícula', description: 'Camada superficial que contribui para reduzir a perda de água.', color: '#426B32', x: 320, y: 65 },
      { id: 'epidermis', name: 'Epiderme', description: 'Tecido de revestimento que protege os tecidos internos.', color: '#A7B38A', x: 180, y: 100 },
      { id: 'palisade', name: 'Parênquima paliçádico', description: 'Tecido frequentemente rico em cloroplastos, especializado na fotossíntese.', color: '#C6D875', x: 200, y: 150 },
      { id: 'spongy', name: 'Parênquima lacunoso', description: 'Apresenta espaços intercelulares que favorecem a circulação de gases.', color: '#A7B38A', x: 180, y: 235 },
      { id: 'vascular', name: 'Feixe vascular', description: 'Contém xilema e floema, responsáveis pelo transporte interno de substâncias.', color: '#BD765C', x: 420, y: 205 },
      { id: 'stoma', name: 'Estômato', description: 'Estrutura que regula trocas gasosas e transpiração por meio da abertura e do fechamento do poro.', color: '#A6A2C7', x: 320, y: 290 }
    ]
  },
  generations: {
    id: 'generations',
    title: 'Alternância de gerações',
    caption: 'Ciclo geral das plantas terrestres. A duração e a dependência entre as gerações variam conforme a linhagem.',
    parts: [
      { id: 'sporophyte', name: 'Esporófito (2n)', description: 'Geração diploide que produz esporos haploides por meiose.', color: '#A7B38A', x: 320, y: 55 },
      { id: 'meiosis', name: 'Meiose', description: 'Divisão celular que reduz o número de conjuntos cromossômicos.', color: '#A6A2C7', x: 500, y: 110 },
      { id: 'spores', name: 'Esporos (n)', description: 'Células haploides que podem originar gametófitos sem fusão com outra célula.', color: '#D8AC77', x: 500, y: 250 },
      { id: 'gametophyte', name: 'Gametófito (n)', description: 'Geração haploide que produz gametas por mitose.', color: '#C6D875', x: 320, y: 310 },
      { id: 'gametes', name: 'Gametas (n)', description: 'Células reprodutivas cuja união pode formar um zigoto diploide.', color: '#A6A2C7', x: 140, y: 250 },
      { id: 'zygote', name: 'Zigoto (2n)', description: 'Resultado da fecundação. Desenvolve-se por divisões mitóticas, originando o esporófito.', color: '#BD765C', x: 140, y: 110 }
    ]
  },
  araceae: {
    id: 'araceae',
    title: 'Inflorescência das aráceas',
    caption: 'Representação de uma inflorescência com espata e espádice, característica de numerosas aráceas.',
    parts: [
      { id: 'spathe', name: 'Espata', description: 'Bráctea modificada associada ao espádice. Pode proteger a inflorescência ou participar da atração de polinizadores.', color: '#A7B38A', x: 220, y: 150 },
      { id: 'spadix', name: 'Espádice', description: 'Eixo geralmente espessado sobre o qual se organizam numerosas flores pequenas.', color: '#D8AC77', x: 335, y: 130 },
      { id: 'flowers', name: 'Flores individuais', description: 'Pequenas unidades reprodutivas distribuídas ao longo do espádice.', color: '#BD765C', x: 335, y: 205 },
      { id: 'peduncle', name: 'Pedúnculo', description: 'Estrutura que sustenta a inflorescência.', color: '#426B32', x: 320, y: 300 }
    ]
  },
  asteraceae: {
    id: 'asteraceae',
    title: 'Organização do capítulo floral',
    caption: 'Modelo de um capítulo radiado, como o encontrado no girassol.',
    parts: [
      { id: 'ray', name: 'Flores do raio', description: 'Flores periféricas com corola frequentemente alongada, contribuindo para a atração de polinizadores.', color: '#D8AC77', x: 320, y: 50 },
      { id: 'disc', name: 'Flores do disco', description: 'Numerosas flores individuais, geralmente tubulosas, organizadas na região central.', color: '#BD765C', x: 320, y: 180 },
      { id: 'bracts', name: 'Brácteas involucrais', description: 'Estruturas que envolvem e protegem a base do capítulo.', color: '#A7B38A', x: 200, y: 240 }
    ]
  },
  succession: {
    id: 'succession',
    title: 'Mudanças na comunidade vegetal',
    caption: 'Exemplo hipotético de sucessão em ambiente florestal. Nem todos os ecossistemas seguem esta trajetória.',
    parts: [
      { id: 'initial', name: 'Estabelecimento inicial', description: 'Organismos colonizam áreas disponíveis conforme as condições ambientais e a chegada de propágulos.', color: '#D8AC77', x: 85, y: 230 },
      { id: 'herbs', name: 'Vegetação herbácea', description: 'Plantas herbáceas podem modificar a cobertura do solo e a disponibilidade de recursos.', color: '#C6D875', x: 240, y: 230 },
      { id: 'shrubs', name: 'Arbustos e árvores jovens', description: 'O estabelecimento de espécies lenhosas modifica luminosidade, microclima e estrutura da comunidade.', color: '#A7B38A', x: 400, y: 230 },
      { id: 'forest', name: 'Comunidade florestal', description: 'Em condições favoráveis, a comunidade pode desenvolver maior complexidade estrutural. Mudanças continuam ocorrendo.', color: '#426B32', x: 550, y: 230 }
    ]
  },
  fragmentation: {
    id: 'fragmentation',
    title: 'Fragmentação e conectividade',
    caption: 'Modelo conceitual de uma paisagem fragmentada e de uma estratégia de conectividade ecológica.',
    parts: [
      { id: 'fragments', name: 'Fragmentos de habitat', description: 'Áreas remanescentes que podem sustentar populações isoladas após a perda de habitat.', color: '#426B32', x: 140, y: 125 },
      { id: 'matrix', name: 'Matriz da paisagem', description: 'Conjunto de ambientes que circunda os fragmentos e influencia a movimentação dos organismos.', color: '#D8AC77', x: 320, y: 125 },
      { id: 'corridor', name: 'Corredor ecológico', description: 'Área que pode favorecer a movimentação de organismos, dispersão e fluxo gênico entre habitats.', color: '#A7B38A', x: 320, y: 270 }
    ]
  }
}

export const chapterFigures: Record<string, Record<number, string[]>> = {
  'reino-vegetal': {
    2: ['cell'],
    3: ['photosynthesis'],
    9: ['generations']
  },
  'familias-botanicas': {
    1: ['araceae'],
    2: ['asteraceae']
  },
  'morfologia': {
    2: ['roots'],
    4: ['leaf'],
    5: ['flower']
  },
  'biomas': {
    3: ['succession']
  },
  'conservacao': {
    3: ['fragmentation']
  }
}