'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { api } from '@/lib/api'
import type { Acesso } from '@/lib/acesso'

// Um pedido por login: o menu, o bloqueio das telas e as telas que escondem
// valores compartilham a mesma resposta de /api/equipe/me.
let cache: { token: string; pedido: Promise<Acesso | null> } | null = null

// Depois de horas com a aba aberta, o Safari às vezes trava a renovação do login
// e getSession() nunca responde. Com limite de tempo, a tela tenta de novo em vez
// de ficar em branco.
const LIMITE_MS = 8000
const TENTATIVAS = 3

class Demorou extends Error {}

function comLimite<T>(p: Promise<T>): Promise<T> {
  return new Promise((ok, falha) => {
    const t = setTimeout(() => falha(new Demorou()), LIMITE_MS)
    p.then(v => { clearTimeout(t); ok(v) }, e => { clearTimeout(t); falha(e) })
  })
}

async function carregarUmaVez(): Promise<Acesso | null> {
  const { data } = await comLimite(supabase.auth.getSession())
  const token = data.session?.access_token
  if (!token) return null
  if (cache?.token !== token) {
    const pedido = comLimite(api('/api/equipe/me')).then(r => {
      if (r.ok) return r.json() as Promise<Acesso>
      if (r.status === 401 || r.status === 403) return null
      throw new Error(`HTTP ${r.status}`)
    })
    cache = { token, pedido }
    // Falha de rede ou servidor não fica guardada: a próxima tentativa pede de novo.
    pedido.catch(() => { if (cache?.pedido === pedido) cache = null })
  }
  return cache.pedido
}

async function carregar(): Promise<Acesso | null> {
  let erro: unknown
  for (let i = 0; i < TENTATIVAS; i++) {
    try {
      return await carregarUmaVez()
    } catch (e) {
      erro = e
      await new Promise(r => setTimeout(r, 800 * (i + 1)))
    }
  }
  throw erro
}

/** Fica true quando o acesso não carregou nem depois das novas tentativas. */
let falhou = false
const ouvintesFalha = new Set<(v: boolean) => void>()
function marcarFalha(v: boolean) {
  falhou = v
  ouvintesFalha.forEach(f => f(v))
}

/** undefined = carregando · null = sem acesso ao painel */
export function useAcesso() {
  const [acesso, setAcesso] = useState<Acesso | null | undefined>(undefined)
  useEffect(() => {
    let vivo = true
    const rodar = () =>
      carregar().then(
        a => { if (vivo) { marcarFalha(false); setAcesso(a) } },
        () => { if (vivo) marcarFalha(true) },
      )
    rodar()
    const { data } = supabase.auth.onAuthStateChange(() => {
      // Fora do callback: chamar o supabase dentro dele pode travar a sessão.
      setTimeout(rodar, 0)
    })
    return () => {
      vivo = false
      data.subscription.unsubscribe()
    }
  }, [])
  return acesso
}

/** true quando o painel não conseguiu confirmar o login (mostrar opção de recarregar). */
export function useFalhaAcesso() {
  const [v, setV] = useState(falhou)
  useEffect(() => {
    ouvintesFalha.add(setV)
    setV(falhou)
    return () => { ouvintesFalha.delete(setV) }
  }, [])
  return v
}
