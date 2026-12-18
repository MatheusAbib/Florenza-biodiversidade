<script setup lang="ts">
import { ref } from 'vue'
import { ScanLine, ShieldCheck, Info } from '@lucide/vue'
import type { HealthResult } from './healthAssessment'
defineProps<{ result: HealthResult; original: string }>()
const marked = ref(true)
const descriptions = {
  yellow: { title: 'Regiões amareladas', symptom: 'Possível clorose ou alteração de pigmentação.', causes: 'Estresse hídrico, nutricional ou luminoso; pigmentação natural.', care: 'Confira a umidade do substrato e a exposição à luz.' },
  brown: { title: 'Regiões marrons', symptom: 'Possível necrose ou ressecamento localizado.', causes: 'Queimaduras, estresse hídrico ou lesões foliares; fundo da imagem.', care: 'Observe se as regiões aumentam e examine as bordas das folhas.' },
  pale: { title: 'Manchas claras', symptom: 'Pequenas regiões claras próximas ao tecido verde.', causes: 'Lesões foliares, danos de insetos, depósitos superficiais ou reflexos.', care: 'Inspecione o verso das folhas e fotografe uma lesão de perto.' }
}
</script>
<template>
  <section class="health">
    <header><span class="symbol"><ScanLine :size="21" /></span><div><small>ANÁLISE VISUAL / INTERPRETAÇÃO PRELIMINAR</small><h3>Avaliação fitossanitária</h3></div></header>
    <div v-if="result.status === 'insufficient'" class="health-status insufficient">
      <Info :size="24" />
      <div>
        <strong>Avaliação inconclusiva</strong>
        <p>A fotografia não apresenta tecido foliar suficiente para verificar possíveis sinais de doenças ou pragas. Experimente fotografar as folhas mais de perto.</p>
      </div>
    </div>
    <template v-else>
      <div v-if="!result.findings.length" class="health-status healthy">
        <ShieldCheck :size="24" />
        <div>
          <strong>Nenhuma alteração visual detectada</strong>
          <p>Não foram detectadas alterações de coloração pelos critérios atuais nas regiões analisáveis. Isso não descarta doenças ou pragas.</p>
        </div>
      </div>
      <template v-else>
        <div class="photo-tabs"><button type="button" :aria-pressed="!marked" @click="marked = false">Original</button><button type="button" :aria-pressed="marked" @click="marked = true">Regiões destacadas</button></div>
        <img :src="marked && result.overlay ? 'data:image/jpeg;base64,' + result.overlay : original" alt="Fotografia e regiões de coloração detectadas" />
        <div class="findings"><div v-for="item in result.findings" :key="item.kind" class="finding">
          <span :class="item.kind" />
          <strong>{{ descriptions[item.kind].title }}</strong>
          <b>{{ item.percent.toLocaleString('pt-BR') }}%</b><div class="track"><i :class="item.kind" :style="{ width: `${Math.min(100, item.percent)}%` }" /></div>
        </div></div>
        <p>Percentuais relativos à máscara aproximada de vegetação, não à área foliar real.</p>
        <section class="interpretation">
          <h4>Sintomas observáveis</h4>
          <article v-for="item in result.findings" :key="item.kind">
            <strong>{{ descriptions[item.kind].title }}</strong>
            <p>{{ descriptions[item.kind].symptom }}</p>
            <h5>Possíveis causas a investigar</h5>
            <p>{{ descriptions[item.kind].causes }}</p>
            <h5>Orientações</h5>
            <p>{{ descriptions[item.kind].care }}</p>
          </article>
        </section>
      </template>
    </template>
    <small>A avaliação utiliza regiões verdes e manchas internas como aproximação do tecido foliar. Flores, folhas de outras cores e lesões nas bordas podem não ser avaliadas. Não substitui um diagnóstico fitossanitário.</small>
  </section>
</template>
<style scoped>
.health { display:grid; gap:12px; padding:18px; border:1px solid var(--color-line); background:var(--color-surface); min-width:0; }
h3 { display:flex; align-items:center; gap:10px; font-size:16px; }
p, small { margin:0; font-size:12px; line-height:1.6; color:var(--color-muted); }
img { width:100%; max-height:320px; object-fit:contain; background:var(--color-mineral); }
button { min-height:42px; border:1px solid var(--color-line); background:transparent; color:var(--color-ink); cursor:pointer; }
.finding { display:flex; align-items:center; gap:8px; font-size:12px; }
.finding b { margin-left:auto; font-family:var(--font-mono); }
.finding span { width:12px; height:12px; flex-shrink:0; }
.yellow { background:#e8c54b; } .brown { background:#c95858; }
header { display:flex; align-items:center; gap:12px; padding-bottom:14px; border-bottom:1px solid var(--color-line); }
header h3 { margin:3px 0 0; font-family:var(--font-display); font-weight:600; }
header small { font-family:var(--font-mono); font-size:10px; }
.symbol { display:grid; place-items:center; width:40px; height:40px; flex-shrink:0; background:var(--color-primary); border:1px solid var(--color-ink); }
.photo-tabs { display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:4px; border:1px solid var(--color-line); background:var(--color-mineral); }
.photo-tabs button { font:inherit; font-size:12px; border-color:transparent; }
.photo-tabs button[aria-pressed="true"] { background:var(--color-surface); border-color:var(--color-ink); font-weight:600; }
.findings { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.finding { display:grid; grid-template-columns:12px minmax(0,1fr); padding:12px; border:1px solid var(--color-line); }
.finding b { grid-column:1/-1; margin:0; font-size:24px; font-weight:500; }
.track { grid-column:1/-1; height:5px; background:var(--color-mineral); }
.track i { display:block; height:100%; }
.health > small { padding-top:12px; border-top:1px solid var(--color-line); }
@media(max-width:480px) { .findings { grid-template-columns:1fr; } }
.pale { background:#A66EBD; }
.interpretation { display:grid; gap:10px; border-top:1px solid var(--color-line); padding-top:16px; }
.interpretation h4 { margin:0; font-family:var(--font-display); font-size:16px; }
.interpretation article { display:grid; gap:6px; border:1px solid var(--color-line); padding:14px; }
.interpretation h5 { margin:6px 0 0; font-size:12px; }

.health-status {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border: 1px solid;
}

.health-status > svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.health-status > div {
  display: grid;
  gap: 5px;
  min-width: 0;
}

.health-status strong {
  font-size: 13px;
  font-weight: 600;
}

.health-status p {
  color: inherit;
  opacity: .85;
}

.health-status.healthy {
  background: #E1E8CE;
  border-color: #A5B68A;
  color: #506B36;
}

.health-status.insufficient {
  background: #EEE3CD;
  border-color: #C6AD80;
  color: #92733F;
}

</style>
