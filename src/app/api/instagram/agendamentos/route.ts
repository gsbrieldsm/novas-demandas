import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/supabase'

export async function GET(req: Request) {
  const auth = await requireAuth(req, { modulo: 'social' })
  if ('error' in auth) return auth.error
  const { data, error } = await auth.db.from('instagram_agendamentos').select('*').order('publicar_em')
  if (error) return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
  return NextResponse.json(data)
}
