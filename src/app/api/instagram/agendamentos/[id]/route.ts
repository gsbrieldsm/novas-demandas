import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/supabase'

// Ajustes na fila: cancelar, reativar, mudar data/hora ou legenda. Post já publicado não muda.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(req, { modulo: 'social' })
  if ('error' in auth) return auth.error
  const { id } = await params
  const corpo = await req.json()

  const mudar: Record<string, unknown> = {}
  if (corpo.status === 'cancelado' || corpo.status === 'agendado') mudar.status = corpo.status
  if (typeof corpo.publicar_em === 'string' && !isNaN(Date.parse(corpo.publicar_em))) mudar.publicar_em = new Date(corpo.publicar_em).toISOString()
  if (typeof corpo.legenda === 'string') mudar.legenda = corpo.legenda
  if (mudar.status === 'agendado') mudar.erro = null
  if (!Object.keys(mudar).length) return NextResponse.json({ error: 'nada para mudar' }, { status: 400 })

  const { data, error } = await auth.db
    .from('instagram_agendamentos')
    .update(mudar)
    .eq('id', id)
    .in('status', ['agendado', 'erro', 'cancelado'])
    .select()
    .maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Post já publicado ou em publicação.' }, { status: 409 })
  return NextResponse.json(data)
}
