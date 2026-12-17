// Auditoria de cor da LP 2.0: chroma.js mede o contraste WCAG de cada par
// texto/fundo; Leonardo (Adobe) gera a escala do roxo por contraste alvo.
import chroma from 'chroma-js'
import { Theme, Color, BackgroundColor } from '@adobe/leonardo-contrast-colors'

const pares = [
  ['tinta #1b0039 sobre papel #faf8f4', '#1b0039', '#faf8f4'],
  ['apoio #4c3a66 sobre papel #faf8f4', '#4c3a66', '#faf8f4'],
  ['roxo #500397 sobre papel #faf8f4', '#500397', '#faf8f4'],
  ['noite #1b0039 sobre lima #dfff3f', '#1b0039', '#dfff3f'],
  ['branco sobre roxo #500397', '#ffffff', '#500397'],
  ['branco sobre noite #160338', '#ffffff', '#160338'],
  ['lilás #d9c6ff sobre noite #160338', '#d9c6ff', '#160338'],
  ['lima #dfff3f sobre noite #160338', '#dfff3f', '#160338'],
]
for (const [nome, fg, bg] of pares) {
  const r = chroma.contrast(fg, bg)
  console.log(`${nome}: ${r.toFixed(2)}:1 ${r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : 'REPROVA'}`)
}
console.log('escala do roxo (chroma, LCH):', chroma.scale(['#f6f1ff', '#500397', '#160338']).mode('lch').colors(5).join(' '))

const roxo = new Color({ name: 'roxo', colorKeys: ['#500397'], ratios: [3, 4.5, 7, 10] })
const fundo = new BackgroundColor({ name: 'papel', colorKeys: ['#faf8f4'], ratios: [1] })
const tema = new Theme({ colors: [roxo], backgroundColor: fundo, lightness: 97 })
console.log('Leonardo, roxo por contraste alvo sobre o papel:', JSON.stringify(tema.contrastColors))
