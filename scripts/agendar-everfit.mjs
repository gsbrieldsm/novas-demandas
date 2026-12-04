// Coloca os 20 posts de Natal da Everfit na fila de agendamento do ERP.
// Uso: node --env-file=.env.local scripts/agendar-everfit.mjs [--seco]
//  --seco  só mostra o calendário, sem subir nada
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const PASTA = join(homedir(), 'Documents/Everfit - Natal 2026')
const U = process.env.NEXT_PUBLIC_SUPABASE_URL
const K = process.env.SUPABASE_SERVICE_ROLE_KEY
const IG = process.env.EVERFIT_IG_USER_ID
const BUCKET = 'instagram'
const HORA = '21:00'
const seco = process.argv.includes('--seco')

// Post → data (dezembro/2026). Ordem pensada pela campanha: presentes primeiro,
// "última chamada" antes do prazo de entrega, férias depois do Natal, Réveillon no fim.
const CALENDARIO = {
  1: '2026-12-04', 3: '2026-12-05', 2: '2026-12-07', 9: '2026-12-08', 7: '2026-12-09',
  11: '2026-12-10', 4: '2026-12-11', 13: '2026-12-12', 8: '2026-12-14', 14: '2026-12-15',
  19: '2026-12-16', 10: '2026-12-17', 12: '2026-12-18', 20: '2026-12-19', 15: '2026-12-21',
  5: '2026-12-23', 6: '2026-12-26', 17: '2026-12-27', 18: '2026-12-29', 16: '2026-12-30',
}

const ARQUIVOS = {
  1: '01_abertura', 2: '02_guia', 3: '03_amigo_secreto', 4: '04_encerramento', 5: '05_ferias_mala',
  6: '06_ferias_praia', 7: '07_49', 8: '08_combo', 9: '09_conheca', 10: '10_ultima', 11: '11_pra_quem_ama',
  12: '12_vermelho', 13: '13_quadra', 14: '14_corre', 15: '15_autopresente', 16: '16_reveillon',
  17: '17_natureza', 18: '18_macaquinho', 19: '19_zero_transparencia', 20: '20_troca',
}

function lerLegendas() {
  const texto = ['Legendas.txt', 'Legendas_Parte2.txt'].map(f => readFileSync(join(PASTA, f), 'utf8')).join('\n')
  const posts = {}
  for (const bloco of texto.split(/^-{10,}\s*$/m)) {
    const m = bloco.trim().match(/^POST (\d+) · (.+?) \[.*?\]\s*\n([\s\S]+)$/)
    if (m) posts[+m[1]] = { titulo: `Everfit Natal ${m[1].padStart(2, '0')} · ${m[2].trim()}`, legenda: m[3].trim() }
  }
  return posts
}

const h = { apikey: K, Authorization: `Bearer ${K}` }

async function garantirBucket() {
  const r = await fetch(`${U}/storage/v1/bucket/${BUCKET}`, { headers: h })
  if (r.ok) return
  const c = await fetch(`${U}/storage/v1/bucket`, {
    method: 'POST',
    headers: { ...h, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }),
  })
  if (!c.ok) throw new Error(`Não criei o bucket: ${await c.text()}`)
}

async function subir(n) {
  const caminho = `everfit/natal-2026/${ARQUIVOS[n]}.jpg`
  const r = await fetch(`${U}/storage/v1/object/${BUCKET}/${caminho}`, {
    method: 'POST',
    headers: { ...h, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
    body: readFileSync(join(PASTA, 'Posts', `${ARQUIVOS[n]}.jpg`)),
  })
  if (!r.ok) throw new Error(`Falha ao subir ${caminho}: ${await r.text()}`)
  return { caminho, url: `${U}/storage/v1/object/public/${BUCKET}/${caminho}` }
}

const legendas = lerLegendas()
const faltam = Object.keys(ARQUIVOS).filter(n => !legendas[n])
if (faltam.length) throw new Error(`Sem legenda para os posts: ${faltam.join(', ')}`)
if (!seco && !IG) throw new Error('EVERFIT_IG_USER_ID não está no .env.local.')

const ordem = Object.entries(CALENDARIO).sort((a, b) => a[1].localeCompare(b[1]))
for (const [n, dia] of ordem) {
  const dt = new Date(`${dia}T${HORA}:00-03:00`)
  console.log(dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' }), HORA, '·', legendas[n].titulo)
}
if (seco) process.exit(0)

const ja = await fetch(`${U}/rest/v1/instagram_agendamentos?select=titulo&cliente=eq.Everfit`, { headers: h }).then(r => r.json())
if (!Array.isArray(ja)) throw new Error(`Tabela instagram_agendamentos indisponível: ${JSON.stringify(ja)}`)
const existentes = new Set(ja.map(x => x.titulo))

await garantirBucket()
const linhas = []
for (const [n, dia] of ordem) {
  if (existentes.has(legendas[n].titulo)) continue
  const { caminho, url } = await subir(n)
  linhas.push({
    cliente: 'Everfit',
    ig_user_id: IG,
    titulo: legendas[n].titulo,
    imagem_url: url,
    storage_path: `${BUCKET}/${caminho}`,
    legenda: legendas[n].legenda,
    publicar_em: new Date(`${dia}T${HORA}:00-03:00`).toISOString(),
  })
}
if (!linhas.length) {
  console.log('Tudo já estava na fila.')
  process.exit(0)
}
const r = await fetch(`${U}/rest/v1/instagram_agendamentos`, {
  method: 'POST',
  headers: { ...h, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
  body: JSON.stringify(linhas),
})
if (!r.ok) throw new Error(`Falha ao gravar a fila: ${await r.text()}`)
console.log(`✓ ${linhas.length} posts na fila.`)
