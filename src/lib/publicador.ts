import type { SupabaseClient } from '@supabase/supabase-js'
import { META_BASE, tokenPara } from './meta'

// Publica no Instagram os posts da fila `instagram_agendamentos` cujo horário
// já chegou. O Instagram não aceita agendamento pela API, então o cron do
// ERP (vercel.json) chama `publicarPendentes` e cada post sai na hora.

export interface Agendamento {
  id: string
  cliente: string
  ig_user_id: string
  titulo: string | null
  imagem_url: string
  storage_path: string | null
  legenda: string
  publicar_em: string
  status: 'agendado' | 'publicando' | 'publicado' | 'erro' | 'cancelado'
  media_id: string | null
  permalink: string | null
  publicado_em: string | null
  erro: string | null
}

async function chamar(token: string, caminho: string, params: Record<string, string>, metodo: 'GET' | 'POST' = 'GET') {
  const url = new URL(`${META_BASE}/${caminho}`)
  const init: RequestInit = { method: metodo, headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
  if (metodo === 'POST') init.body = new URLSearchParams(params)
  else for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  const res = await fetch(url, init)
  const corpo = await res.json().catch(() => ({}))
  if (!res.ok || corpo.error) {
    const msg = corpo?.error?.error_user_msg || corpo?.error?.message || `Erro ${res.status} na API do Meta`
    throw new Error(String(msg).replace(/EAA\w+/g, 'EAA***'))
  }
  return corpo
}

const espera = (ms: number) => new Promise(r => setTimeout(r, ms))

/** Cria o contêiner, espera o Instagram processar a imagem e publica. */
export async function publicarNoInstagram(a: Pick<Agendamento, 'ig_user_id' | 'imagem_url' | 'legenda'>) {
  const token = await tokenPara(a.ig_user_id)
  if (!token) throw new Error('Nenhuma chave da Meta configurada no servidor.')

  const { id: container } = await chamar(token, `${a.ig_user_id}/media`, { image_url: a.imagem_url, caption: a.legenda }, 'POST')
  for (let i = 0; i < 10; i++) {
    const { status_code } = await chamar(token, container, { fields: 'status_code' })
    if (status_code === 'FINISHED') break
    if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`Instagram recusou a imagem (${status_code}).`)
    await espera(2000)
  }
  const { id: mediaId } = await chamar(token, `${a.ig_user_id}/media_publish`, { creation_id: container }, 'POST')
  const { permalink } = await chamar(token, mediaId, { fields: 'permalink' }).catch(() => ({ permalink: null }))
  return { mediaId: String(mediaId), permalink: (permalink as string | null) ?? null }
}

/** Publica tudo o que está vencido. Cada post é travado como "publicando" antes, para nunca sair duas vezes. */
export async function publicarPendentes(db: SupabaseClient) {
  const { data: fila, error } = await db
    .from('instagram_agendamentos')
    .select('*')
    .eq('status', 'agendado')
    .lte('publicar_em', new Date().toISOString())
    .order('publicar_em')
    .limit(5)
  if (error) throw new Error(error.message)

  const resultado: { id: string; titulo: string | null; ok: boolean; detalhe: string }[] = []
  for (const a of (fila ?? []) as Agendamento[]) {
    const trava = await db
      .from('instagram_agendamentos')
      .update({ status: 'publicando' })
      .eq('id', a.id)
      .eq('status', 'agendado')
      .select('id')
    if (!trava.data?.length) continue

    try {
      const { mediaId, permalink } = await publicarNoInstagram(a)
      await db
        .from('instagram_agendamentos')
        .update({ status: 'publicado', media_id: mediaId, permalink, publicado_em: new Date().toISOString(), erro: null })
        .eq('id', a.id)
      resultado.push({ id: a.id, titulo: a.titulo, ok: true, detalhe: permalink ?? mediaId })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      await db.from('instagram_agendamentos').update({ status: 'erro', erro: msg }).eq('id', a.id)
      resultado.push({ id: a.id, titulo: a.titulo, ok: false, detalhe: msg })
    }
  }
  return resultado
}
