<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import FlorenzaLogo from '../components/FlorenzaLogo.vue'

const modules = [
  { title: 'Início', path: '/' },
  { title: 'Laboratório', path: '/laboratorio' },
  { title: 'Atlas', path: '/atlas' },
  { title: 'Enciclopédia', path: '/enciclopedia' },
  { title: 'Descobertas', path: '/descobertas' }
]
</script>

<template>
<footer class="home-footer">
      <div class="footer-main">
        <div class="footer-brand">
          <FlorenzaLogo :size="60" />

          <div>
            <strong>florenza.</strong>
            <span>Plataforma de biodiversidade vegetal</span>
          </div>
        </div>

        <p>
          Um projeto independente dedicado à exploração
          e à compreensão da diversidade vegetal.
        </p>
      </div>

      <nav class="footer-navigation" aria-label="Navegação do rodapé">
        <RouterLink
          v-for="module in modules"
          :key="module.path"
          :to="module.path"
        >
          {{ module.title }}
        </RouterLink>
      </nav>

      <div class="footer-bottom">
        <span>Florenza — Vol. 01 / 2026</span>

        <a
          href="https://matheus-abib-portfolio.netlify.app/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Desenvolvido por Matheus Bilitardo Abib
          <ArrowUpRight :size="13" />
        </a>
      </div>
    </footer>
</template>

<style scoped lang="scss">
.home-footer {
  margin-top: clamp(56px, 7vw, 100px);
  border-top: 1px solid var(--color-ink);
}

.footer-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, .8fr) auto;
  align-items: center;
  gap: 32px;
  padding: 36px 0;

  > p {
    max-width: 400px;
    font-size: 13px;
    line-height: 1.7;
    color: var(--color-muted);
  }
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 14px;

  > div {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  strong {
    font-family: var(--font-display);
    font-size: 36px;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -.075em;
  }

  span {
    font-family: var(--font-mono);
    font-size: 9px;
    text-transform: uppercase;
    color: var(--color-muted);
  }
}

.footer-about {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  font-weight: 600;
}

.footer-navigation {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 28px;
  padding: 20px 0;
  border-block: 1px solid var(--color-line);

  a {
    font-size: 13px;

    &:hover {
      text-decoration: underline;
    }
  }
}

.footer-bottom {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 20px;
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;
  color: var(--color-muted);

  a {
    display: flex;
    align-items: center;
    gap: 6px;
  }
}


.home-footer {
  width: 100%;
  max-width: 1800px;
  margin: 0 auto;
  padding: 0 var(--page-padding) 28px;
  border-top: 0;
}

.footer-main {
  border-top: 1px solid var(--color-ink);
}

.footer-navigation a.router-link-exact-active {
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 5px;
}

@media (max-width: 1100px) {
  .home-footer {
    padding-bottom: calc(110px + env(safe-area-inset-bottom, 0px));
  }

  .footer-main {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .footer-about {
    grid-column: 1 / -1;
  }
}

@media (max-width: 760px) {
  .footer-main {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
    padding-block: 28px;
  }

  .footer-navigation {
    gap: 14px 22px;
  }

  .footer-bottom {
    flex-direction: column;
    gap: 16px;
    line-height: 1.6;
  }
}

@media (max-width: 420px) {
  .footer-brand strong {
    font-size: 30px;
  }
}
</style>