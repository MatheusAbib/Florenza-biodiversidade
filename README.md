<div align="center">

<img src="./public/icon-192.png" width="100" alt="Florenza" />

# Florenza

**Plataforma de Biodiversidade Vegetal**

Botânica · Ciência · Tecnologia

![Vue](https://img.shields.io/badge/Vue_3-35495E?style=flat-square&logo=vuedotjs&logoColor=4FC08D)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![ONNX](https://img.shields.io/badge/ONNX-005CED?style=flat-square&logo=onnx&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white)

[Sobre](#sobre-o-projeto) · [Funcionalidades](#funcionalidades) · [Arquitetura](#arquitetura) 

</div>

---

## Sobre o projeto

O **Florenza** é uma plataforma de exploração da biodiversidade vegetal que reúne inteligência artificial, visualização geográfica, conhecimento botânico e documentação de descobertas em um único ambiente.

O projeto transforma a curiosidade sobre a natureza em uma experiência de investigação, permitindo identificar plantas, explorar sua distribuição geográfica, compreender suas características e construir uma coleção pessoal de espécies.

Seu nome é inspirado nas raízes latinas associadas ao florescimento, ao crescimento e à vitalidade.

| Espécies aceitas | Famílias botânicas | Registros científicos | Flora brasileira |
| :---: | :---: | :---: | :---: |
| **365.813** | **457** | **4.082.985** | **49.534 registros** |

> 🔗 **Acesse online:** (https://florenzabiodiversidade.vercel.app/#/)

## Funcionalidades

### 01 — Início

- Seleção diária de espécies com ciclo de 365 dias.
- Consulta de informações taxonômicas e registros de ocorrência.
- Indicadores dinâmicos do acervo científico e acesso aos módulos.
- Apresentação das fontes científicas e do funcionamento da plataforma.

### 02 — Laboratório

- Captura pela câmera ou seleção de fotografias.
- Reconhecimento adaptativo por serviço especializado e modelos complementares locais.
- Comparação de hipóteses, evidências individuais e revisão manual da espécie.
- Avaliação fitossanitária preliminar por análise de coloração em regiões potencialmente foliares.
- Consulta de taxonomia, distribuição, cultivo, condições ambientais, toxicidade e flora brasileira.
- Integração com o Atlas e registro de descobertas.

### 03 — Atlas

- Mapa interativo de biodiversidade.
- Pesquisa por nomes científicos e populares.
- Registros georreferenciados e camadas de concentração de ocorrências.
- Distribuição por país, pesquisa, ordenação e destaque territorial.
- Consulta de taxonomia, sinônimos, flora brasileira, cultivo, toxicidade e referências fotográficas.

Os registros representam ocorrências documentadas, não necessariamente a distribuição natural completa de uma espécie.

### 04 — Enciclopédia

| Área | Conteúdo |
| --- | --- |
| Reino vegetal | Origem, evolução e classificação |
| Famílias botânicas | Diversidade e características taxonômicas |
| Morfologia vegetal | Anatomia e estruturas |
| Biomas e ecossistemas | Relações ecológicas e distribuição |
| Conservação | Biodiversidade, ameaças e preservação |
| Glossário | Terminologia científica |

Capítulos temáticos, referências complementares e ilustrações científicas interativas.

### 05 — Descobertas

- Histórico de identificações e armazenamento local de fotografias.
- Favoritos, anotações pessoais, pesquisa e ordenação.
- Consulta de informações complementares e exclusão de registros.

## Inteligência artificial e avaliação visual

O Laboratório utiliza uma arquitetura híbrida de reconhecimento. O serviço Pl@ntNet é consultado inicialmente; quando as evidências são insuficientes ou o serviço está indisponível, modelos complementares podem ser utilizados. Os modelos locais incluem PlantID e Pl@ntNet em ONNX, além do BioCLIP em Python, com índice taxonômico local ainda em expansão.

```mermaid
flowchart TD
    A[Fotografia] --> B[Reconhecimento principal]
    B --> C{Evidências suficientes?}
    C -->|Sim| E[Hipóteses de identificação]
    C -->|Não ou indisponível| D[Modelos complementares]
    D --> E
    E --> F[Validação taxonômica e revisão]
    A --> G[Avaliação visual preliminar]
    F --> H[Perfil científico]
    G --> H
    H --> I[Atlas e Descobertas]
```

As pontuações dos modelos não são probabilidades calibradas de identificação correta. A confirmação manual permanece disponível.

A avaliação fitossanitária utiliza OpenCV para investigar alterações de pigmentação, com filtragem conservadora de regiões externas ao tecido verde. Pode indicar alterações amareladas, marrons ou claras, ou retornar uma avaliação inconclusiva. Não utiliza um modelo treinado para diagnosticar doenças ou segmentar órgãos vegetais.

### Cuidados e cultivo

Os perfis específicos da espécie têm prioridade. Informações ambientais complementam campos ausentes e, quando existem dados concordantes de espécies relacionadas, orientações gerais por gênero podem ser apresentadas. A origem e o nível de generalização devem permanecer identificáveis. Ausência de informação não significa ausência de risco, especialmente em toxicidade.

## Tecnologias

![Vue](https://img.shields.io/badge/Vue_3-35495E?style=for-the-badge&logo=vuedotjs&logoColor=4FC08D)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Sass](https://img.shields.io/badge/Sass-CC6699?style=for-the-badge&logo=sass&logoColor=white)
![UnoCSS](https://img.shields.io/badge/UnoCSS-333333?style=for-the-badge&logo=unocss&logoColor=white)
![ONNX](https://img.shields.io/badge/ONNX_Runtime-005CED?style=for-the-badge&logo=onnx&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-396CB2?style=for-the-badge&logo=maplibre&logoColor=white)
![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=for-the-badge&logo=openstreetmap&logoColor=white)
![D3](https://img.shields.io/badge/D3.js-F9A03C?style=for-the-badge&logo=d3&logoColor=white)

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)

| Tecnologia | Responsabilidade |
| --- | --- |
| FastAPI / SQLAlchemy / PyMySQL | API e acesso ao acervo MySQL |
| PyTorch / OpenCLIP | Inferência e indexação BioCLIP |
| OpenCV / NumPy | Análise visual e operações numéricas |
| Vue Router | Navegação |
| Pinia | Gerenciamento de estado |
| Dexie.js / IndexedDB | Persistência local |
| Turf.js | Operações geoespaciais |
| Lucide | Ícones |
| Reka UI | Primitivas de interface |
| Vite PWA / Workbox | Instalação, cache e service worker |

## Arquitetura

Arquitetura híbrida com frontend Vue, API Python e acervo científico MySQL. A coleção pessoal permanece no navegador, sem autenticação ou sincronização remota implementadas.

```mermaid
flowchart TD
    U[Usuário] --> APP[Vue 3 / PWA]
    APP --> API[FastAPI]
    APP --> ONNX[ONNX Runtime Web]
    APP --> DB[IndexedDB]
    APP --> MAP[MapLibre GL]
    API --> SQL[(MySQL)]
    API --> PN[Pl@ntNet API]
    API --> BIO[BioCLIP / índice local]
    API --> CV[OpenCV]
    APP --> EXT[Serviços botânicos externos]
    MAP --> GEO[Mapas e ocorrências]
```

### Estrutura resumida

| Camada | Responsabilidade |
| --- | --- |
| Backend | API, regras de negócio e repositórios científicos |
| Intelligence | Modelos Python e indexação taxonômica |
| App | Configuração e rotas |
| Core | Serviços, integrações, persistência e tipos |
| Layouts | Estrutura global e navegação |
| Modules | Funcionalidades independentes |
| Shared | Componentes reutilizáveis |
| Public | Modelos, catálogos e recursos estáticos |

## Fontes científicas e dados

| Fonte | Aplicação |
| --- | --- |
| [GBIF](https://www.gbif.org/) | Taxonomia, nomes populares e ocorrências |
| [Wikidata](https://www.wikidata.org/) | Informações estruturadas |
| [Wikipédia](https://pt.wikipedia.org/) | Descrições complementares |
| [OpenStreetMap](https://www.openstreetmap.org/) | Dados cartográficos |
| [OpenFreeMap](https://openfreemap.org/) | Mapas e estilos |
| [Natural Earth](https://www.naturalearthdata.com/) | Limites geográficos |
| [WCVP / Kew](https://powo.science.kew.org/) | Nomenclatura, sinônimos e distribuição |
| [Flora e Funga do Brasil](https://floradobrasil.jbrj.gov.br/) | Flora nacional, nomes e características |
| [Pl@ntNet](https://plantnet.org/) | Reconhecimento especializado |
| [BioCLIP](https://huggingface.co/imageomics/bioclip) | Reconhecimento complementar |
| Sabz / TPPT | Registros de toxicidade e fitotoxinas |
| USDA PLANTS | Características vegetais |
| PlantID-Recognizer | Reconhecimento vegetal |
| Plantfolio | Informações de cultivo |
| EcoCrop | Condições ambientais e climáticas |
| Catálogo diário | Seleção rotativa de espécies |
| Catálogo de nomenclatura | Nomes populares em português |

Referências complementares: [Plants of the World Online](https://powo.science.kew.org/) e [Flora e Funga do Brasil](https://floradobrasil.jbrj.gov.br/).

O Florenza não possui vínculo institucional com as organizações mencionadas.


## Identidade visual

Linguagem editorial inspirada em arquivos botânicos, publicações científicas e herbários, com ilustrações esquemáticas, numeração editorial e tipografia expressiva.

| Cor | Hexadecimal | Aplicação |
| --- | --- | --- |
| ![](https://img.shields.io/badge/-%20-EAE8DC?style=flat-square) Papel | `#EAE8DC` | Fundo |
| ![](https://img.shields.io/badge/-%20-F3F1E7?style=flat-square) Superfície | `#F3F1E7` | Conteúdo |
| ![](https://img.shields.io/badge/-%20-22251F?style=flat-square) Tinta | `#22251F` | Textos e contornos |
| ![](https://img.shields.io/badge/-%20-C6D875?style=flat-square) Verde | `#C6D875` | Destaques |
| ![](https://img.shields.io/badge/-%20-A6A2C7?style=flat-square) Lavanda | `#A6A2C7` | Complementos |
| ![](https://img.shields.io/badge/-%20-BD765C?style=flat-square) Terracota | `#BD765C` | Acentos |
| ![](https://img.shields.io/badge/-%20-DAD8CB?style=flat-square) Mineral | `#DAD8CB` | Superfícies secundárias |

**Tipografia:** Syne, Space Grotesk, DM Mono e Instrument Serif.

## Progressive Web App

Interface mobile-first, instalação em dispositivos compatíveis, manifesto, service worker, cache de recursos estáticos e acesso à câmera. A disponibilidade offline depende dos recursos previamente armazenados; consultas externas, mapas e carregamento inicial do modelo podem exigir conexão.

## Privacidade e armazenamento

As fotografias podem ser enviadas ao backend para avaliação visual e reconhecimento complementar, e ao serviço externo Pl@ntNet para identificação. Os modelos ONNX executam no navegador. Descobertas, fotografias, favoritos e anotações são armazenados localmente no IndexedDB.

Consultas externas estão sujeitas às políticas dos respectivos provedores. A limpeza dos dados do navegador pode resultar na perda da coleção local. Credenciais e chaves de API devem permanecer no backend, fora do controle de versão.

## Limitações

- Os modelos não cobrem todas as espécies do acervo; o índice BioCLIP ainda está em expansão.
- A avaliação visual não diagnostica doenças ou pragas e pode confundir pigmentação natural com sintomas ou ignorar lesões.
- Orientações por gênero não substituem recomendações específicas da espécie.
- A qualidade da fotografia influencia os resultados; indicadores de confiança não garantem a identificação.
- Informações de cultivo e ocorrências dependem da cobertura das fontes.
- O catálogo diário pode conter nomenclaturas que necessitem de revisão taxonômica.
- A disponibilidade das informações externas depende dos respectivos serviços.

A plataforma possui finalidade educacional e investigativa. Seus resultados não devem ser utilizados como única referência para consumo, uso medicinal ou avaliação de toxicidade.

## Licenciamento e atribuições

Modelos, catálogos, bibliotecas e dados externos estão sujeitos às respectivas licenças. As condições de redistribuição, uso comercial e atribuição devem ser verificadas antes da publicação, especialmente para modelos, bases de cultivo e toxicidade. A disponibilidade pública de uma fonte não implica autorização irrestrita de redistribuição. Créditos fotográficos e cartográficos devem ser preservados.

## Evolução do projeto

- Concluir a indexação taxonômica do BioCLIP.
- Validar o reconhecimento adaptativo com fotografias de diferentes espécies.
- Investigar segmentação anatômica e modelos especializados em doenças vegetais.
- Ampliar a cobertura científica e preparar a infraestrutura para publicação.

## Autor

<div align="center">

**Matheus Bilitardo Abib**

Desenvolvedor de Software

[![Portfólio](https://img.shields.io/badge/Portfólio-22251F?style=for-the-badge&logo=googlechrome&logoColor=white)](https://matheus-abib-portfolio.netlify.app/)

</div>

---

<div align="center">
<img src="./public/icon-192.png" width="42" alt="Florenza" />

**Florenza — Vol. 01 / 2026**

Arquivo digital de espécies vegetais.
</div>

## Documentação do Projeto

O Florenza possui uma documentação complementar que formaliza seus requisitos, regras de negócio, arquitetura tecnológica, metodologia científica e diretrizes de privacidade e proteção de dados pessoais.

Os documentos estabelecem uma referência para a compreensão, manutenção e evolução da plataforma, abrangendo tanto os aspectos de engenharia de software quanto os fundamentos científicos e computacionais utilizados no reconhecimento e estudo da biodiversidade vegetal.

| Documento | Descrição | Acesso |
|---|---|---|
| Documentação Geral | Contextualização, objetivos, escopo, público-alvo, módulos e funcionalidades da plataforma. | [Visualizar PDF](./doc/01-Documentacao-Geral.pdf) |
| Histórias de Usuário e Requisitos | Histórias de usuário, requisitos funcionais e não funcionais, critérios de aceitação e matriz de rastreabilidade. | [Visualizar PDF](./doc/02-Historias-de-Usuario-e-Requisitos.pdf) |
| Regras de Negócio | Regras de reconhecimento vegetal, classificação taxonômica, avaliação foliar e gerenciamento de descobertas. | [Visualizar PDF](./doc/03-Regras-de-Negocio.pdf) |
| Privacidade e LGPD | Tratamento de dados pessoais, compartilhamento de informações, segurança, direitos dos titulares e diretrizes de adequação à LGPD. | [Visualizar PDF](./doc/04-Privacidade-e-LGPD.pdf) |
| Arquitetura Técnica | Arquitetura de software, organização dos componentes, banco de dados, contratos da API, infraestrutura e implantação. | [Visualizar PDF](./doc/05-Arquitetura-Tecnica.pdf) |
| Metodologia Científica e IA | Modelos de inteligência artificial, estratégias de reconhecimento, fontes científicas, cobertura taxonômica e limitações metodológicas. | [Visualizar PDF](./doc/06-Metodologia-Cientifica-e-IA.pdf) |

A documentação encontra-se em sua versão 2.0 e deverá acompanhar a evolução técnica, funcional e científica do projeto.
