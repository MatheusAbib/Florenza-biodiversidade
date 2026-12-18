import { defineConfig, presetWind3 } from 'unocss'

export default defineConfig({
  presets: [presetWind3()],
  theme: {
    colors: {
      canvas: '#EAE8DC',
      surface: '#F3F1E7',
      ink: '#22251F',
      muted: '#686B60',
      primary: '#C6D875',
      accent: '#A6A2C7',
      terracotta: '#BD765C',
      mineral: '#DAD8CB',
      line: '#BDBFB1'
    },
    fontFamily: {
      sans: '"Space Grotesk Variable", sans-serif',
      display: '"Syne Variable", sans-serif',
      serif: '"Instrument Serif", serif',
      mono: '"DM Mono", monospace'
    }
  }
})