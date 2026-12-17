// Prints por seção da LP 2.0 publicada (ou local), desktop 1440 e mobile 390.
// Uso: node tools/prints.mjs <url> <pasta-destino>
// Requer um Chromium com remote-debugging em 127.0.0.1:9223.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const url = process.argv[2]
const destino = process.argv[3]
if (!url || !destino) { console.error('uso: node tools/prints.mjs <url> <destino>'); process.exit(1) }
const secoes = ['hero', 'video', 'teste-agora', 'projetos', 'jornada', 'por-dentro', 'planos', 'perguntas', 'final']
let browser
try { browser = await chromium.connectOverCDP('http://127.0.0.1:9223') }
catch { browser = await chromium.launch({ args: ['--no-sandbox'] }) }
for (const [nome, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
  mkdirSync(`${destino}/${nome}`, { recursive: true })
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const erros = []
  page.on('pageerror', (e) => erros.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()) })
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
  console.log(nome, 'status', resp.status())
  await page.waitForTimeout(800)
  await page.addStyleTag({ content: 'header{position:static !important} .fixed{display:none !important}' })
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 140)) } scrollTo(0, 0) })
  await page.waitForTimeout(700)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  console.log(nome, 'rolagem horizontal (px):', overflow)
  for (const s of secoes) {
    const el = page.locator(`[data-secao="${s}"]`)
    await el.scrollIntoViewIfNeeded()
    await page.waitForTimeout(900)
    await el.screenshot({ path: `${destino}/${nome}/${s}.png` })
    console.log(nome, s, 'ok')
  }
  console.log(nome, 'erros de console:', erros.length ? erros : 'nenhum')
  await ctx.close()
}
await browser.close()
