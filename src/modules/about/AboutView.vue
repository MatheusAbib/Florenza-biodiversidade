<script setup lang="ts">
import {
  Globe,
  ScanLine,
  LibraryBig,
  Bookmark,
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  HardDrive,
  Wifi,
  Info
} from '@lucide/vue'
import FlorenzaLogo from '../../shared/components/FlorenzaLogo.vue'

const modules = [
  {
    number: '02',
    title: 'Laboratório',
    description: 'Investigue espécies vegetais por meio de fotografias, inteligência artificial e informações botânicas.',
    path: '/laboratorio',
    icon: ScanLine,
    color: 'accent'
  },
  {
    number: '03',
    title: 'Atlas',
    description: 'Explore a distribuição geográfica das espécies vegetais e seus registros de ocorrência ao redor do mundo.',
    path: '/atlas',
    icon: Globe,
    color: 'primary'
  },
  {
    number: '04',
    title: 'Enciclopédia',
    description: 'Estude botânica, classificação, morfologia, ecologia e conservação por meio de conteúdos e ilustrações.',
    path: '/enciclopedia',
    icon: LibraryBig,
    color: 'terracotta'
  },
  {
    number: '05',
    title: 'Descobertas',
    description: 'Construa sua própria coleção de identificações, fotografias, favoritos e anotações pessoais.',
    path: '/descobertas',
    icon: Bookmark,
    color: 'mineral'
  }
]

const sources = [
  {
    abbreviation: 'GBIF',
    name: 'Global Biodiversity Information Facility',
    description: 'Classificação taxonômica, registros de ocorrência e distribuição geográfica das espécies.',
    url: 'https://www.gbif.org/'
  },
  {
    abbreviation: 'WD',
    name: 'Wikidata',
    description: 'Dados estruturados e conexões entre informações sobre espécies vegetais.',
    url: 'https://www.wikidata.org/'
  },
  {
    abbreviation: 'WP',
    name: 'Wikipédia',
    description: 'Informações descritivas complementares e contextualização das espécies identificadas.',
    url: 'https://pt.wikipedia.org/'
  },
  {
    abbreviation: 'KEW',
    name: 'Royal Botanic Gardens, Kew',
    description: 'Referência complementar para nomenclatura, classificação e conhecimento botânico.',
    url: 'https://powo.science.kew.org/'
  },
  {
    abbreviation: 'FFB',
    name: 'Flora e Funga do Brasil',
    description: 'Referência para o estudo da diversidade vegetal e da flora brasileira.',
    url: 'https://floradobrasil.jbrj.gov.br/'
  }
]

const privacy = [
  {
    icon: ShieldCheck,
    title: 'Identificação no dispositivo',
    description: 'A análise da imagem pelo modelo de inteligência artificial acontece diretamente no navegador, sem exigir o envio da fotografia a um servidor de identificação.'
  },
  {
    icon: HardDrive,
    title: 'Coleção pessoal local',
    description: 'Fotografias, identificações, favoritos e anotações são armazenados no navegador. A plataforma não exige cadastro ou criação de uma conta.'
  },
  {
    icon: Wifi,
    title: 'Conectividade e serviços externos',
    description: 'Mapas, consultas taxonômicas e informações complementares dependem de serviços externos. Algumas funcionalidades necessitam de conexão com a internet.'
  }
]
</script>

<template>
  <div class="about-view">
    <header class="about-hero">
      <div class="editorial-index">
        <span>06 / Sobre a plataforma</span>
        <span>Arquivo botânico digital — 2026</span>
      </div>

      <div class="hero-grid">
        <div class="hero-copy">
          <span class="technical-label hero-category">
            Botânica / Ciência / Tecnologia
          </span>

          <h1>
            A vida vegetal,
            <em>sob uma nova perspectiva.</em>
          </h1>

          <p>
            Florenza é uma plataforma de exploração da biodiversidade
            vegetal que aproxima a investigação científica, o conhecimento
            botânico e a tecnologia.
          </p>

          <RouterLink to="/atlas" class="hero-action">
            Explorar a biodiversidade
            <ArrowUpRight :size="19" :stroke-width="1.6" />
          </RouterLink>
        </div>

        <div class="hero-art" aria-hidden="true">
          <span class="art-label art-top">Fig. 01 — Simetria radial</span>

          <div class="specimen-frame">
            <div class="specimen-orbit orbit-outer"></div>
            <div class="specimen-orbit orbit-inner"></div>
            <div class="specimen-axis axis-horizontal"></div>
            <div class="specimen-axis axis-vertical"></div>

            <FlorenzaLogo class="hero-symbol" :size="320" />
          </div>

          <div class="art-footer">
            <span>Florenza / Identidade visual</span>
            <span>01 — 06</span>
          </div>
        </div>
      </div>

      <div class="hero-statistics">
        <div class="statistic">
          <strong>857</strong>
          <span>Classes vegetais no modelo de identificação</span>
        </div>

        <div class="statistic">
          <strong>04</strong>
          <span>Módulos de exploração e aprendizagem</span>
        </div>

        <div class="statistic">
          <strong>Local</strong>
          <span>Processamento da inteligência artificial</span>
        </div>
      </div>
    </header>

    <section class="purpose-section">
      <div class="purpose-heading">
        <span class="technical-label">01 / O projeto</span>

        <h2>
          O florescimento
          <em>do conhecimento.</em>
        </h2>
      </div>

      <div class="purpose-copy">
        <p>
          A diversidade vegetal está presente em praticamente todos os
          ambientes que habitamos, mas grande parte das espécies que
          encontramos diariamente permanece desconhecida.
        </p>

        <p>
          O Florenza nasce da proposta de transformar essa curiosidade
          em uma experiência de investigação. A plataforma reúne ferramentas
          de identificação, exploração geográfica, aprendizagem e
          documentação de descobertas em um único ambiente.
        </p>

        <div class="name-origin">
          <span class="technical-label">Origem do nome</span>

          <strong>Florenza.</strong>

          <p>
            Um nome inspirado nas raízes latinas associadas ao florescimento,
            ao crescimento e à vitalidade. Representa o desenvolvimento
            do conhecimento sobre a vida vegetal por meio da tecnologia.
          </p>
        </div>
      </div>
    </section>

    <section class="about-section">
      <header class="section-heading">
        <div>
          <span class="technical-label">02 / Exploração vegetal</span>
          <h2>Quatro formas de descobrir.</h2>
        </div>

        <p>
          Diferentes ferramentas, conectadas pelo mesmo propósito:
          compreender a diversidade da vida vegetal.
        </p>
      </header>

      <div class="module-grid">
        <RouterLink
          v-for="module in modules"
          :key="module.path"
          :to="module.path"
          class="module-card"
          :class="`module-${module.color}`"
        >
          <div class="module-card-top">
            <span class="technical-label">
              Módulo {{ module.number }}
            </span>

            <ArrowUpRight :size="22" :stroke-width="1.5" />
          </div>

          <component
            :is="module.icon"
            class="module-icon"
            :size="44"
            :stroke-width="1.2"
          />

          <div>
            <h3>{{ module.title }}</h3>
            <p>{{ module.description }}</p>
          </div>

          <span class="module-access">
            Explorar módulo
            <ArrowRight :size="16" :stroke-width="1.5" />
          </span>
        </RouterLink>
      </div>
    </section>

    <section class="intelligence-section">
      <div class="intelligence-art" aria-hidden="true">
        <span class="technical-label">
          Fig. 02 — Reconhecimento vegetal
        </span>

        <svg viewBox="0 0 360 300" fill="none">
          <g stroke="currentColor" stroke-width=".7" opacity=".2">
            <path
              v-for="position in 11"
              :key="`vertical-${position}`"
              :d="`M${position * 30} 20V280`"
            />

            <path
              v-for="position in 9"
              :key="`horizontal-${position}`"
              :d="`M20 ${position * 30}H340`"
            />
          </g>

          <g stroke="currentColor" stroke-width="1.5">
            <path
              d="M180 255C180 210 174 155 180 65"
              stroke-width="2"
            />

            <path
              d="M180 190C110 205 65 156 68 100C128 103 177 134 180 190Z"
              fill="#C6D875"
            />

            <path
              d="M178 150C240 161 294 111 289 57C229 64 186 96 178 150Z"
              fill="#C6D875"
            />

            <path d="M180 190L68 100M178 150L289 57" />
            <path d="M145 161L130 122M119 139L91 144" />
            <path d="M213 120L225 83M246 92L272 104" />

            <path
              d="M45 90V45H90M270 45H315V90M45 210V255H90M270 255H315V210"
              stroke-width="2"
            />

            <rect
              x="60"
              y="50"
              width="240"
              height="180"
              stroke-dasharray="4 5"
              opacity=".6"
            />
          </g>

          <g fill="#22251F">
            <circle cx="180" cy="190" r="4" />
            <circle cx="178" cy="150" r="4" />
            <circle cx="68" cy="100" r="4" />
            <circle cx="289" cy="57" r="4" />
          </g>

          <path
            class="scan-line"
            d="M45 150H315"
            stroke="#22251F"
            stroke-width="1.5"
            stroke-dasharray="5 4"
          />
        </svg>

        <div class="intelligence-art-footer">
          <span>Análise de características visuais</span>
          <span>ONNX</span>
        </div>
      </div>

      <div class="intelligence-copy">
        <span class="technical-label">03 / Inteligência artificial</span>

        <h2>Da imagem à identificação.</h2>

        <p>
          O Laboratório utiliza um modelo de reconhecimento visual
          capaz de analisar fotografias e apresentar possíveis
          identificações entre 857 classes vegetais.
        </p>

        <p>
          A análise ocorre diretamente no dispositivo. Os resultados
          podem ser complementados por informações taxonômicas,
          descrições botânicas e registros de biodiversidade.
        </p>

        <div class="recognition-steps">
          <div>
            <span>01</span>
            <strong>Captura ou seleção da imagem</strong>
          </div>

          <div>
            <span>02</span>
            <strong>Análise das características visuais</strong>
          </div>

          <div>
            <span>03</span>
            <strong>Apresentação das possíveis espécies</strong>
          </div>

          <div>
            <span>04</span>
            <strong>Consulta de informações complementares</strong>
          </div>
        </div>

        <div class="scientific-notice">
          <Info :size="21" :stroke-width="1.6" />

          <div>
            <strong>Uma ferramenta de investigação</strong>

            <p>
              As identificações são estimativas do modelo, não
              determinações botânicas definitivas. Sua cobertura é
              limitada às classes conhecidas e os resultados podem
              variar conforme a imagem e a espécie. Não utilize a
              identificação como única referência para consumo,
              uso medicinal ou avaliação de toxicidade.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="about-section sources-section">
      <header class="section-heading">
        <div>
          <span class="technical-label">04 / Conhecimento científico</span>
          <h2>Ciência conectada.</h2>
        </div>

        <p>
          O Florenza combina consultas a bases públicas e referências
          complementares para ampliar o acesso ao conhecimento botânico.
        </p>
      </header>

      <div class="sources-list">
        <a
          v-for="(source, index) in sources"
          :key="source.abbreviation"
          :href="source.url"
          target="_blank"
          rel="noopener noreferrer"
          class="source-row"
        >
          <span class="source-number">
            {{ String(index + 1).padStart(2, '0') }}
          </span>

          <div class="source-abbreviation">
            {{ source.abbreviation }}
          </div>

          <div class="source-copy">
            <h3>{{ source.name }}</h3>
            <p>{{ source.description }}</p>
          </div>

          <ArrowUpRight :size="22" :stroke-width="1.5" />
        </a>
      </div>

      <p class="sources-note">
        As informações pertencem às respectivas fontes e estão sujeitas
        a atualizações, diferenças de classificação e limitações de
        cobertura. A plataforma não possui vínculo institucional com
        as organizações mencionadas.
      </p>
    </section>

    <section class="about-section privacy-section">
      <header class="section-heading">
        <div>
          <span class="technical-label">05 / Privacidade e transparência</span>
          <h2>Suas descobertas, com você.</h2>
        </div>

        <p>
          Uma experiência que prioriza o processamento local e
          a transparência sobre o funcionamento da plataforma.
        </p>
      </header>

      <div class="privacy-grid">
        <article
          v-for="item in privacy"
          :key="item.title"
          class="privacy-item"
        >
          <component
            :is="item.icon"
            :size="32"
            :stroke-width="1.3"
          />

          <h3>{{ item.title }}</h3>
          <p>{{ item.description }}</p>
        </article>
      </div>

      <div class="storage-notice">
        <Info :size="19" :stroke-width="1.6" />

        <p>
          Os registros pessoais não são sincronizados entre dispositivos.
          A limpeza dos dados do navegador pode remover as descobertas
          armazenadas localmente.
        </p>
      </div>
    </section>

    <footer class="author-section">
      <div class="author-main">
        <span class="technical-label">06 / Desenvolvimento autoral</span>

        <h2>Matheus Bilitardo Abib.</h2>

        <p>
          Concepção, design e desenvolvimento de software.
          Florenza é um projeto independente que reúne tecnologia,
          investigação e interesse pela biodiversidade vegetal.
        </p>

        <a
          href="https://matheus-abib-portfolio.netlify.app/"
          target="_blank"
          rel="noopener noreferrer"
          class="portfolio-link"
        >
          Conhecer meu portfólio
          <ArrowUpRight :size="18" :stroke-width="1.6" />
        </a>
      </div>

      <div class="author-symbol" aria-hidden="true">
        <FlorenzaLogo :size="180" :accent="false" />
      </div>

      <div class="author-footer">
        <strong>florenza.</strong>
        <span>Plataforma de biodiversidade vegetal</span>
        <span>Vol. 01 — 2026</span>
      </div>
    </footer>
  </div>
</template>

<style scoped lang="scss">
.about-view {
  max-width: 1800px;
  margin-inline: auto;
  padding: 0 var(--page-padding) 48px;
}

.about-hero {
  padding-top: 24px;
}

.editorial-index {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-ink);
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
  color: var(--color-muted);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, .75fr);
  min-height: 460px;
  border-bottom: 1px solid var(--color-ink);
}

.hero-copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding: clamp(32px, 5vw, 80px) 40px
    clamp(32px, 5vw, 80px) 0;
}

.hero-category {
  color: var(--color-muted);
  margin-bottom: 24px;
}

.hero-copy h1 {
  font-family: var(--font-display);
  font-size: clamp(48px, 6vw, 105px);
  font-weight: 500;
  letter-spacing: -.075em;
  line-height: .98;

  em {
    display: block;
    margin-top: 8px;
    font-family: var(--font-serif);
    font-size: 1.12em;
    font-weight: 400;
    letter-spacing: -.035em;
  }
}

.hero-copy p {
  max-width: 580px;
  margin-top: 28px;
  font-size: clamp(15px, 1.5vw, 19px);
  line-height: 1.7;
  color: var(--color-muted);
}

.hero-action,
.portfolio-link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 13px 18px;
  margin-top: 28px;
  border: 1px solid var(--color-ink);
  background: var(--color-primary);
  color: var(--color-ink);
  font-size: 13px;
  font-weight: 600;
  transition: background var(--transition), color var(--transition);

  &:hover {
    background: var(--color-ink);
    color: var(--color-primary);
  }
}

.hero-art {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 24px;
  border-left: 1px solid var(--color-line);
  background-image:
    linear-gradient(to right, #22251f08 1px, transparent 1px),
    linear-gradient(to bottom, #22251f08 1px, transparent 1px);
  background-size: 28px 28px;
}

.art-label,
.art-footer,
.intelligence-art-footer {
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;
  color: var(--color-muted);
}

.specimen-frame {
  position: relative;
  display: grid;
  place-items: center;
  width: min(100%, 420px);
  aspect-ratio: 1;
  margin: 24px auto;
}

.specimen-orbit {
  position: absolute;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  pointer-events: none;
}

.orbit-outer {
  inset: 0;
}

.orbit-inner {
  inset: 10%;
  border-style: dashed;
}

.specimen-axis {
  position: absolute;
  background: var(--color-line);
  opacity: .7;
}

.axis-horizontal {
  width: 100%;
  height: 1px;
}

.axis-vertical {
  height: 100%;
  width: 1px;
}

.hero-symbol {
  position: relative;
  width: 76%;
  height: auto;
  transition: transform 1.2s cubic-bezier(.2, .65, .3, 1);
}

.hero-art:hover .hero-symbol {
  transform: rotate(60deg);
}

.art-footer,
.intelligence-art-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.hero-statistics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-bottom: 1px solid var(--color-ink);
}

.statistic {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  padding: 28px clamp(12px, 3vw, 40px);
  border-right: 1px solid var(--color-line);

  &:first-child {
    padding-left: 0;
  }

  &:last-child {
    border-right: 0;
  }

  strong {
    font-family: var(--font-display);
    font-size: clamp(34px, 5vw, 70px);
    font-weight: 600;
    line-height: 1;
    letter-spacing: -.06em;
  }

  span {
    max-width: 240px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--color-muted);
  }
}

.purpose-section {
  display: grid;
  grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr);
  gap: clamp(32px, 6vw, 100px);
  margin-top: 48px;
  padding: clamp(28px, 5vw, 72px);
  background: var(--color-primary);
  border: 1px solid var(--color-ink);
}

.purpose-heading h2 {
  margin-top: 24px;
  font-family: var(--font-display);
  font-size: clamp(34px, 4.5vw, 72px);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -.06em;

  em {
    display: block;
    font-family: var(--font-serif);
    font-size: 1.15em;
    font-weight: 400;
    letter-spacing: -.025em;
  }
}

.purpose-copy {
  display: flex;
  flex-direction: column;
  gap: 20px;

  p {
    font-size: 15px;
    line-height: 1.8;
  }
}

.name-origin {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 24px;
  margin-top: 8px;
  border-top: 1px solid #22251f55;

  strong {
    font-family: var(--font-serif);
    font-size: 46px;
    font-weight: 400;
    line-height: 1;
  }

  p {
    font-size: 14px;
  }
}

.about-section {
  margin-top: clamp(56px, 7vw, 110px);
}

.section-heading {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, .7fr);
  align-items: end;
  gap: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--color-ink);

  .technical-label {
    color: var(--color-muted);
  }

  h2 {
    margin-top: 12px;
    font-family: var(--font-display);
    font-size: clamp(30px, 4vw, 58px);
    font-weight: 500;
    letter-spacing: -.06em;
    line-height: 1.05;
  }

  p {
    max-width: 480px;
    font-size: 14px;
    line-height: 1.7;
    color: var(--color-muted);
  }
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-left: 1px solid var(--color-line);
}

.module-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 24px;
  padding: clamp(20px, 2.5vw, 36px);
  border-right: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
  transition: background var(--transition);

  &:hover {
    background: var(--color-mineral);
  }

  h3 {
    font-family: var(--font-display);
    font-size: clamp(21px, 2vw, 29px);
    font-weight: 600;
    letter-spacing: -.045em;
  }

  p {
    margin-top: 12px;
    font-size: 13px;
    line-height: 1.7;
    color: var(--color-muted);
  }
}

.module-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.module-icon {
  box-sizing: content-box;
  padding: 14px;
  border: 1px solid var(--color-ink);
}

.module-primary .module-icon {
  background: var(--color-primary);
}

.module-accent .module-icon {
  background: var(--color-accent);
}

.module-terracotta .module-icon {
  background: var(--color-terracotta);
}

.module-mineral .module-icon {
  background: var(--color-mineral);
}

.module-access {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  font-size: 12px;
  font-weight: 600;
}

.intelligence-section {
  display: grid;
  grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
  margin-top: clamp(56px, 7vw, 110px);
  border: 1px solid var(--color-ink);
}

.intelligence-art {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: clamp(20px, 3vw, 40px);
  background: var(--color-accent);
  border-right: 1px solid var(--color-ink);

  svg {
    width: 100%;
    max-width: 520px;
    margin: 32px auto;
  }

  .intelligence-art-footer {
    color: var(--color-ink);
  }
}

.scan-line {
  animation: specimen-scan 4s ease-in-out infinite;
}

@keyframes specimen-scan {
  0%, 100% {
    transform: translateY(-85px);
    opacity: .35;
  }

  50% {
    transform: translateY(85px);
    opacity: 1;
  }
}

.intelligence-copy {
  padding: clamp(24px, 4vw, 56px);
  background: var(--color-surface);

  h2 {
    margin: 16px 0 24px;
    font-family: var(--font-display);
    font-size: clamp(32px, 4vw, 56px);
    font-weight: 500;
    line-height: 1.05;
    letter-spacing: -.06em;
  }

  > p {
    margin-bottom: 16px;
    font-size: 14px;
    line-height: 1.8;
    color: var(--color-muted);
  }
}

.recognition-steps {
  margin: 28px 0;
  border-top: 1px solid var(--color-line);

  > div {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 0;
    border-bottom: 1px solid var(--color-line);
  }

  span {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--color-muted);
  }

  strong {
    font-size: 13px;
    font-weight: 500;
  }
}

.scientific-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 18px;
  border: 1px solid var(--color-line);
  background: var(--color-canvas);

  > svg {
    flex-shrink: 0;
  }

  strong {
    font-size: 13px;
    font-weight: 600;
  }

  p {
    margin-top: 8px;
    font-size: 12px;
    line-height: 1.7;
    color: var(--color-muted);
  }
}

.source-row {
  display: grid;
  grid-template-columns: 30px 100px minmax(0, 1fr) 24px;
  align-items: center;
  gap: 24px;
  padding: 24px 16px;
  border-bottom: 1px solid var(--color-line);
  transition: background var(--transition);

  &:hover {
    background: var(--color-mineral);
  }
}

.source-number {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--color-muted);
}

.source-abbreviation {
  display: grid;
  place-items: center;
  min-height: 60px;
  padding: 8px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -.04em;
}

.source-copy {
  h3 {
    font-size: 17px;
    font-weight: 600;
  }

  p {
    margin-top: 6px;
    font-size: 13px;
    line-height: 1.6;
    color: var(--color-muted);
  }
}

.sources-note {
  max-width: 900px;
  margin-top: 20px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-muted);
}

.privacy-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-left: 1px solid var(--color-line);
}

.privacy-item {
  padding: clamp(20px, 3vw, 40px);
  border-right: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);

  h3 {
    margin: 20px 0 12px;
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -.04em;
  }

  p {
    font-size: 14px;
    line-height: 1.75;
    color: var(--color-muted);
  }
}

.storage-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 18px;
  margin-top: 16px;
  border: 1px solid var(--color-line);
  background: var(--color-mineral);

  svg {
    flex-shrink: 0;
  }

  p {
    font-size: 13px;
    line-height: 1.6;
  }
}

.author-section {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 32px;
  margin-top: clamp(56px, 7vw, 110px);
  padding: clamp(28px, 5vw, 64px);
  background: var(--color-ink);
  color: var(--color-canvas);
}

.author-main {
  .technical-label {
    color: var(--color-primary);
  }

  h2 {
    margin: 20px 0;
    font-family: var(--font-display);
    font-size: clamp(32px, 4.5vw, 65px);
    font-weight: 500;
    letter-spacing: -.06em;
    line-height: 1.05;
  }

  p {
    max-width: 640px;
    font-size: 14px;
    line-height: 1.8;
    color: var(--color-mineral);
  }
}

.portfolio-link:hover {
  background: var(--color-canvas);
  color: var(--color-ink);
}

.author-symbol {
  display: grid;
  place-items: center;
  color: var(--color-primary);

  svg {
    max-width: 100%;
    height: auto;
  }
}

.author-footer {
  grid-column: 1 / -1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 24px;
  border-top: 1px solid #eae8dc35;

  strong {
    font-family: var(--font-display);
    font-size: 24px;
    font-weight: 800;
    letter-spacing: -.075em;
  }

  span {
    font-family: var(--font-mono);
    font-size: 9px;
    text-transform: uppercase;
    color: var(--color-mineral);
  }
}

@media (max-width: 1100px) {
  .module-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .hero-grid {
    min-height: 400px;
  }

  .hero-copy h1 {
    font-size: clamp(44px, 6vw, 76px);
  }
}

@media (max-width: 760px) {
  .about-view {
    padding-bottom: 24px;
  }

  .editorial-index {
    font-size: 8px;

    span:last-child {
      text-align: right;
    }
  }

  .hero-grid,
  .purpose-section,
  .section-heading,
  .intelligence-section {
    grid-template-columns: minmax(0, 1fr);
  }

  .hero-copy {
    padding: 36px 0;
  }

  .hero-copy h1 {
    font-size: clamp(44px, 10vw, 68px);
  }

  .hero-copy p {
    margin-top: 20px;
  }

  .hero-art {
    border-left: 0;
    border-top: 1px solid var(--color-line);
    padding: 20px;
  }

  .specimen-frame {
    max-width: 280px;
    margin-block: 20px;
  }

  .statistic {
    padding: 20px 12px;

    strong {
      font-size: clamp(27px, 7vw, 42px);
    }

    span {
      font-size: 10px;
    }
  }

  .purpose-section {
    margin-top: 32px;
    gap: 24px;
  }

  .section-heading {
    gap: 14px;
    padding-bottom: 20px;
  }

  .intelligence-art {
    border-right: 0;
    border-bottom: 1px solid var(--color-ink);

    svg {
      max-width: 320px;
      margin-block: 20px;
    }
  }

  .privacy-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .source-row {
    grid-template-columns: 56px minmax(0, 1fr) 20px;
    gap: 14px;
    padding: 18px 0;
  }

  .source-number {
    display: none;
  }

  .source-abbreviation {
    min-height: 52px;
    font-size: 17px;
  }

  .source-copy {
    h3 {
      font-size: 15px;
    }

    p {
      font-size: 12px;
    }
  }

  .author-section {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }

  .author-symbol {
    display: none;
  }
}

@media (max-width: 420px) {
  .module-card {
    padding: 16px;
    gap: 18px;

    h3 {
      font-size: 20px;
    }

    p {
      font-size: 12px;
    }
  }

  .module-card-top {
    .technical-label {
      font-size: 9px;
    }
  }

  .module-icon {
    width: 32px;
    height: 32px;
    padding: 10px;
  }

  .module-access {
    font-size: 10px;
  }

  .art-footer {
    font-size: 8px;
  }
}
</style>