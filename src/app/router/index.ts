import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../../modules/home/HomeView.vue'),
      meta: { title: 'Início' }
    },
    {
      path: '/atlas',
      name: 'atlas',
      component: () => import('../../modules/atlas/AtlasView.vue'),
      meta: { title: 'Atlas' }
    },
    {
      path: '/laboratorio',
      name: 'laboratory',
      component: () => import('../../modules/laboratory/LaboratoryView.vue'),
      meta: { title: 'Laboratório' }
    },
    {
      path: '/enciclopedia',
      name: 'encyclopedia',
      component: () => import('../../modules/encyclopedia/EncyclopediaView.vue'),
      meta: { title: 'Enciclopédia' }
    },
    {
      path: '/descobertas',
      name: 'discoveries',
      component: () => import('../../modules/discoveries/DiscoveriesView.vue'),
      meta: { title: 'Minhas descobertas' }
    },
    {
      path: '/sobre',
      redirect: {
        name: 'home',
        hash: '#sobre'
      }
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }

    if (to.hash) {
      return {
        el: to.hash,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth'
      }
    }

    return { top: 0 }
  }
})

router.afterEach((to) => {
  document.title = `${String(to.meta.title ?? 'Início')} | Florenza`
})

export default router