'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import clsx from 'clsx'
import { supabase } from '@/lib/supabase'
import { api } from '@/lib/api'
import { AdminNav } from '@/components/AdminNav'
import type { Agendamento } from '@/lib/publicador'

const STATUS: Record<Agendamento['status'], { rotulo: string; cor: string }> = {
  agendado: { rotulo: 'Agendado', cor: 'bg-sky-50 text-sky-700 border-sky-200' },
  publicando: { rotulo: 'Publicando', cor: 'bg-amber-50 text-amber-700 border-amber-200' },
  publicado: { rotulo: 'Publicado', cor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  erro: { rotulo: 'Erro', cor: 'bg-rose-50 text-rose-700 border-rose-200' },
  cancelado: { rotulo: 'Cancelado', cor: 'bg-slate-50 text-slate-500 border-slate-200' },
}

const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/** ISO → valor do <input type="datetime-local"> no horário de Brasília. */
function paraInput(iso: string) {
  const d = new Date(new Date(iso).getTime() - 3 * 3600_000)
  return d.toISOString().slice(0, 16)
}

export default function AgendamentosPage() {
  const router = useRouter()
  const [itens, setItens] = useState<Agendamento[]>([])
  const [cliente, setCliente] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const r = await api('/api/instagram/agendamentos')
    const d = await r.json()
    if (!r.ok) setErro(d.error || 'Não consegui carregar a fila.')
    else setItens(d)
    setCarregando(false)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push('/admin/login')
    })
    carregar()
  }, [carregar, router])

  const clientes = useMemo(() => [...new Set(itens.map(i => i.cliente))].sort(), [itens])
  const lista = itens.filter(i => !cliente || i.cliente === cliente)
  const contagem = (s: Agendamento['status']) => lista.filter(i => i.status === s).length

  async function mudar(id: string, corpo: Record<string, string>) {
    setErro('')
    const r = await api(`/api/instagram/agendamentos/${id}`, { method: 'PATCH', body: JSON.stringify(corpo) })
    const d = await r.json()
    if (!r.ok) return setErro(d.error || 'Não consegui salvar.')
    setItens(atual => atual.map(i => (i.id === id ? d : i)).sort((a, b) => a.publicar_em.localeCompare(b.publicar_em)))
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/admin/login')
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <AdminNav onLogout={handleLogout} />

      <div className="max-w-5xl mx-auto w-full px-4 py-4 md:px-6 md:py-8 space-y-4 md:space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider">Social media</p>
            <h1 className="text-lg md:text-2xl font-bold text-slate-900 mt-0.5 md:mt-1">Posts agendados</h1>
            <p className="text-sm text-slate-500 mt-1">O ERP publica no Instagram uma vez por dia, às 21h (Brasília): sai tudo o que estiver marcado até esse horário.</p>
          </div>
          {clientes.length > 1 && (
            <select value={cliente} onChange={e => setCliente(e.target.value)} className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white">
              <option value="">Todos os clientes</option>
              {clientes.map(c => <option key={c}>{c}</option>)}
            </select>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['agendado', 'publicado', 'erro', 'cancelado'] as const).map(s => (
            <div key={s} className="rounded-2xl border border-slate-100 shadow-sm p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{STATUS[s].rotulo}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{contagem(s)}</p>
            </div>
          ))}
        </div>

        {erro && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{erro}</p>}

        {carregando ? (
          <p className="text-sm text-slate-400">Carregando…</p>
        ) : lista.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhum post na fila.</p>
        ) : (
          <ul className="space-y-3">
            {lista.map(a => (
              <li key={a.id} className="rounded-2xl border border-slate-100 shadow-sm p-3 md:p-4">
                <div className="flex gap-3 md:gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.imagem_url} alt="" className="h-24 w-[77px] md:h-32 md:w-[102px] flex-shrink-0 rounded-lg object-cover bg-slate-100" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={clsx('rounded-full border px-2 py-0.5 text-[11px] font-semibold', STATUS[a.status].cor)}>{STATUS[a.status].rotulo}</span>
                      <span className="text-xs font-semibold text-slate-700 capitalize">{quando(a.publicado_em ?? a.publicar_em)}</span>
                      <span className="text-xs text-slate-400">· {a.cliente}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900 truncate">{a.titulo}</p>
                    <p className="mt-0.5 text-xs text-slate-500 line-clamp-2 whitespace-pre-line">{a.legenda}</p>
                    {a.erro && <p className="mt-1 text-xs text-rose-600">{a.erro}</p>}
                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                      {a.permalink && <a href={a.permalink} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">Ver no Instagram</a>}
                      {a.status !== 'publicado' && a.status !== 'publicando' && (
                        <button onClick={() => setAberto(aberto === a.id ? null : a.id)} className="text-slate-600 hover:text-slate-900">
                          {aberto === a.id ? 'Fechar' : 'Editar'}
                        </button>
                      )}
                      {a.status === 'agendado' && (
                        <button onClick={() => mudar(a.id, { status: 'cancelado' })} className="text-rose-600 hover:text-rose-800">Cancelar</button>
                      )}
                      {(a.status === 'cancelado' || a.status === 'erro') && (
                        <button onClick={() => mudar(a.id, { status: 'agendado' })} className="text-emerald-700 hover:text-emerald-900">
                          {a.status === 'erro' ? 'Tentar de novo' : 'Reativar'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {aberto === a.id && <Editor a={a} onSalvar={corpo => mudar(a.id, corpo).then(() => setAberto(null))} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function Editor({ a, onSalvar }: { a: Agendamento; onSalvar: (corpo: Record<string, string>) => void }) {
  const [data, setData] = useState(paraInput(a.publicar_em))
  const [legenda, setLegenda] = useState(a.legenda)
  return (
    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Data e hora (Brasília)</label>
      <input type="datetime-local" value={data} onChange={e => setData(e.target.value)} className="text-sm border border-slate-200 rounded-lg px-3 py-2" />
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Legenda</label>
      <textarea value={legenda} onChange={e => setLegenda(e.target.value)} rows={8} className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2" />
      <button
        onClick={() => onSalvar({ publicar_em: `${data}:00-03:00`, legenda })}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
      >
        Salvar
      </button>
    </div>
  )
}
