import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { publicarPendentes } from '@/lib/publicador'
import { enviarTelegram, telegramConfigurado } from '@/lib/telegram'

// Chamado pelo Vercel Cron (vercel.json): publica os posts agendados cujo horário já chegou.
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET
  if (!segredo || req.headers.get('authorization') !== `Bearer ${segredo}`) {
    return NextResponse.json({ error: 'não autorizado' }, { status: 401 })
  }
  const resultado = await publicarPendentes(getServiceClient())
  if (resultado.length && telegramConfigurado()) {
    const linhas = resultado.map(r => `${r.ok ? '✅' : '❌'} ${r.titulo ?? 'Post'}: ${r.detalhe}`)
    await enviarTelegram(`Instagram agendado\n${linhas.join('\n')}`).catch(() => {})
  }
  return NextResponse.json({ ok: true, resultado })
}
