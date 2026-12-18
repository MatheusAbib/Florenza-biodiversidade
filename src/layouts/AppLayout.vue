<script setup lang="ts">
import AppFooter from '../shared/layout/AppFooter.vue'
import FlorenzaLogo from '../shared/components/FlorenzaLogo.vue'
import { House, Globe, ScanLine, LibraryBig, Bookmark } from '@lucide/vue'

const navigation = [
  { number: '01', label: 'Início', mobileLabel: 'Início', path: '/', icon: House },
  { number: '02', label: 'Laboratório', mobileLabel: 'Identificar', path: '/laboratorio', icon: ScanLine },
  { number: '03', label: 'Atlas', mobileLabel: 'Atlas', path: '/atlas', icon: Globe },
  { number: '04', label: 'Enciclopédia', mobileLabel: 'Botânica', path: '/enciclopedia', icon: LibraryBig },
  { number: '05', label: 'Descobertas', mobileLabel: 'Coleção', path: '/descobertas', icon: Bookmark }
]
const mobileNavigation = [
  navigation[0]!,
  navigation[2]!,
  navigation[1]!,
  navigation[3]!,
  navigation[4]!,
]

</script>

<template>
  <div class="app-layout">
    <header class="app-header">
      <div class="header-main">
        <RouterLink to="/" class="brand" aria-label="Florenza - Início">
          <FlorenzaLogo class="brand-symbol" :size="44" />

          <div class="brand-text">
            <strong>florenza.</strong>
            <span>Arquivo de biodiversidade</span>
          </div>
        </RouterLink>

        <nav class="desktop-navigation" aria-label="Navegação principal">
          <RouterLink
            v-for="item in navigation"
            :key="item.path"
            :to="item.path"
            class="desktop-link"
          >
            <span class="navigation-number">{{ item.number }}</span>
            <span>{{ item.label }}</span>
          </RouterLink>

          
        </nav>

        
      </div>

      <div class="header-index">
        <span>Botânica / Ciência / Tecnologia</span>
        <span class="index-center">Arquivo digital de espécies vegetais</span>
        <span>Vol. 01 — 2026</span>
      </div>
    </header>

    <main class="app-content">
      <RouterView />
    </main>

    <AppFooter />

    <nav class="mobile-navigation" aria-label="Navegação principal">
      <RouterLink
        v-for="item in mobileNavigation"
        :key="item.path"
        :to="item.path"
        :class="['mobile-link', { 'capture-link': item.path === '/laboratorio' }]"
      >
        <span class="mobile-icon">
          <component :is="item.icon" :size="23" :stroke-width="1.6" />
        </span>
        <span class="mobile-label">{{ item.mobileLabel }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped lang="scss">
.app-layout {
  min-height: 100dvh;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  padding-top: env(safe-area-inset-top, 0px);
  padding-inline: var(--page-padding);
  background: rgba(234, 232, 220, .92);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--color-ink);
}

.header-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 64px;
  gap: 16px;
}

.brand {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 10px;
}

.brand-symbol {
  width: 38px;
  height: 38px;
  transition: transform 650ms cubic-bezier(.2, .65, .3, 1);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 4px;

  strong {
    font-family: var(--font-display);
    font-size: 23px;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -.075em;
  }

  span {
    font-family: var(--font-mono);
    font-size: 8px;
    text-transform: uppercase;
    color: var(--color-muted);
  }
}

.desktop-navigation {
  display: none;
}



.header-index {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  min-height: 26px;
  border-top: 1px solid var(--color-line);
  font-family: var(--font-mono);
  font-size: 8px;
  text-transform: uppercase;
  color: var(--color-muted);
}

.index-center {
  display: none;
}

.app-content {
  min-height: calc(100dvh - 90px);
  padding-bottom: calc(100px + env(safe-area-inset-bottom, 0px));
}

.mobile-navigation {
  position: fixed;
  z-index: 110;
  bottom: 0;
  left: 0;
  right: 0;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  align-items: end;
  padding: 7px 8px calc(8px + env(safe-area-inset-bottom, 0px));
  background: rgba(234, 232, 220, .96);
  backdrop-filter: blur(16px);
  border-top: 1px solid var(--color-ink);
}

.mobile-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  min-width: 0;
  min-height: 60px;
  color: var(--color-muted);
  -webkit-tap-highlight-color: transparent;

  &.router-link-exact-active {
    color: var(--color-ink);

    .mobile-icon {
      background: var(--color-mineral);
      border-color: var(--color-ink);
    }
  }

  &:active .mobile-icon {
    transform: scale(.93);
  }
}

.mobile-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 36px;
  border: 1px solid transparent;
  transition: background var(--transition), transform var(--transition);
}

.mobile-label {
  font-size: 10px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
}

.capture-link {
  color: var(--color-ink);

  .mobile-icon {
    width: 49px;
    height: 49px;
    margin-top: -17px;
    background: var(--color-primary);
    border: 1px solid var(--color-ink);

    svg {
      width: 27px;
      height: 27px;
    }
  }

  &.router-link-exact-active .mobile-icon {
    background: var(--color-ink);
    color: var(--color-primary);
  }
}

@media (min-width: 1101px) {
  .header-main {
    min-height: 86px;
    gap: 36px;
  }

  .brand-symbol {
    width: 46px;
    height: 46px;
  }

  .brand:hover .brand-symbol {
    transform: rotate(60deg);
  }

  .brand-text {
    strong {
      font-size: clamp(23px, 2.1vw, 29px);
    }

    span {
      font-size: 9px;
    }
  }

  .desktop-navigation {
    display: flex;
    align-items: stretch;
    align-self: stretch;
  }

  .desktop-link {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 5px;
    padding: 10px clamp(10px, 1.3vw, 23px);
    border-inline: 1px solid transparent;
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    transition: background var(--transition);

    &:hover {
      background: var(--color-mineral);
    }

    &.router-link-exact-active {
      background: var(--color-primary);
      border-color: var(--color-ink);
    }
  }

  .navigation-number {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--color-muted);
  }

  .header-index {
    min-height: 31px;
    font-size: 9px;
  }

  .index-center {
    display: inline;
  }

  .mobile-navigation {
    display: none;
  }

  .app-content {
    min-height: calc(100dvh - 118px);
    padding-bottom: 0;
  }
}

.app-layout {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.app-content {
  flex: 1;
  min-height: 0;
  padding-bottom: 0;
}

@media (min-width: 1101px) {
  .mobile-navigation {
    display: none;
  }

  .app-content {
    min-height: 0;
    padding-bottom: 0;
  }
}

</style>