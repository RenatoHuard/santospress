'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { getDashboardImprensa, getClippings, type ClienteMetaMes, type Clipping } from '../actions/imprensa'
import { getClientes } from '../actions/clientes'

type ClienteOpt = { id: string; razao_social: string; nome_fantasia: string | null }

interface DashData {
  mes: string
  totalClippings: number
  totalDisparos: number
  totalPublicados: number
  taxaPublicacao: number
  metas: ClienteMetaMes[]
}

const FORMATO_LABEL: Record<string, string> = {
  materia: 'Matéria', nota: 'Nota', artigo: 'Artigo', entrevista: 'Entrevista',
  impresso: 'Impresso', reels: 'Reels', shorts: 'Shorts', video: 'Vídeo',
  post: 'Post', podcast: 'Podcast', outro: 'Outro',
}

function nomeCliente(c: ClienteOpt) {
  return c.nome_fantasia || c.razao_social
}

function fmt(d: string) {
  const [y, m] = d.split('-')
  const nomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  return `${nomes[parseInt(m) - 1]} ${y}`
}

function fmtData(d: string) {
  const [y, m, day] = d.substring(0, 10).split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

function Card({ title, value, sub, href, color = 'gold' }: {
  title: string; value: string | number; sub?: string; href?: string; color?: string
}) {
  const colorMap: Record<string, string> = {
    gold: 'text-gold', emerald: 'text-emerald-500', blue: 'text-blue-500', amber: 'text-amber-500',
  }
  const content = (
    <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-5 hover:border-gold/30 transition-colors">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{title}</p>
      <p className={`text-3xl font-bold ${colorMap[color] ?? 'text-gold'}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
  return href ? <Link href={href}>{content}</Link> : content
}

function MetaBar({ m }: { m: ClienteMetaMes }) {
  const pct = m.percentual          // já vem em escala 0-100 da view
  const atingiu = pct >= 100
  const cor = atingiu ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-400'
  const corText = atingiu ? 'text-emerald-500' : pct >= 50 ? 'text-amber-500' : 'text-red-400'
  return (
    <div>
      <div className="flex items-center justify-between text-sm mb-1">
        <span className="text-gray-700 dark:text-gray-300 font-medium">{m.cliente_nome}</span>
        <span className="text-gray-500 dark:text-gray-400">
          {m.realizado} / {m.meta} clippings
          <span className={`ml-2 font-semibold ${corText}`}>{Math.round(pct)}%</span>
        </span>
      </div>
      <div className="w-full bg-gray-100 dark:bg-white/5 rounded-full h-1.5">
        <div className={`h-1.5 rounded-full transition-all ${cor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  )
}

export default function ImprensaDashboard() {
  const [data, setData] = useState<DashData | null>(null)
  const [loading, setLoading] = useState(true)
  const [mes, setMes] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [clienteFiltro, setClienteFiltro] = useState('')
  const [clientes, setClientes] = useState<ClienteOpt[]>([])
  const [clipsCliente, setClipsCliente] = useState<Clipping[]>([])
  const [loadingClips, setLoadingClips] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await getDashboardImprensa(mes + '-01')
      setData(d)
    } catch { } finally { setLoading(false) }
  }, [mes])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    getClientes().then(d => setClientes(d as ClienteOpt[])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!clienteFiltro) { setClipsCliente([]); return }
    setLoadingClips(true)
    const inicio = mes + '-01'
    const [y, m] = mes.split('-').map(Number)
    const fim = new Date(y, m, 0).toISOString().substring(0, 10)
    getClippings({ cliente_id: clienteFiltro, dataInicio: inicio, dataFim: fim, perPage: 100 })
      .then(r => setClipsCliente(r.rows))
      .catch(() => setClipsCliente([]))
      .finally(() => setLoadingClips(false))
  }, [clienteFiltro, mes])

  const metaCliente = clienteFiltro && data
    ? data.metas.find(m => m.cliente_id === clienteFiltro) ?? null
    : null

  const clienteSelecionado = clientes.find(c => c.id === clienteFiltro)

  return (
    <div className="p-6 max-w-5xl">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Painel de Imprensa</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Visão geral do mês</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="month"
            value={mes}
            onChange={e => setMes(e.target.value)}
            className="text-sm bg-white dark:bg-[#111] border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 outline-none focus:border-gold/50"
          />
          <select
            value={clienteFiltro}
            onChange={e => setClienteFiltro(e.target.value)}
            className="text-sm bg-white dark:bg-[#111] border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 outline-none focus:border-gold/50 max-w-[220px]"
          >
            <option value="">Todos os clientes</option>
            {clientes.map(c => (
              <option key={c.id} value={c.id}>{nomeCliente(c)}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <div className="w-7 h-7 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data ? (
        <>
          {/* Cards globais */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card title="Clippings" value={clienteFiltro ? clipsCliente.length : data.totalClippings} sub={fmt(mes)} href="/sistema/imprensa/clipping" />
            <Card title="Disparos" value={data.totalDisparos} sub="no período" href="/sistema/imprensa/releases" color="blue" />
            <Card title="Publicados" value={data.totalPublicados} sub="via disparo" color="emerald" />
            <Card
              title="Taxa de publicação"
              value={`${(data.taxaPublicacao * 100).toFixed(0)}%`}
              sub="disparos → publicação"
              color={data.taxaPublicacao >= 0.1 ? 'emerald' : 'amber'}
            />
          </div>

          {/* Visão do cliente selecionado */}
          {clienteFiltro ? (
            <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-5 mb-6">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                {clienteSelecionado ? nomeCliente(clienteSelecionado) : 'Cliente'} — {fmt(mes)}
              </h2>

              {/* Meta do cliente */}
              {metaCliente ? (
                <div className="mb-5">
                  <MetaBar m={metaCliente} />
                </div>
              ) : (
                <p className="text-xs text-gray-400 mb-4 italic">Sem meta cadastrada para este mês.</p>
              )}

              {/* Clippings do cliente */}
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Clippings do mês ({loadingClips ? '…' : clipsCliente.length})
                </p>
                {loadingClips ? (
                  <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
                    <span className="w-3.5 h-3.5 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
                    Carregando…
                  </div>
                ) : clipsCliente.length === 0 ? (
                  <p className="text-xs text-gray-300 dark:text-gray-600">Nenhum clipping registrado neste mês.</p>
                ) : (
                  <ul className="space-y-2">
                    {clipsCliente.map(c => (
                      <li key={c.id} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
                        <div className="flex-1 min-w-0">
                          {c.url ? (
                            <a href={c.url} target="_blank" rel="noopener noreferrer"
                              className="text-sm text-blue-500 hover:underline truncate block">
                              {c.titulo || c.url}
                            </a>
                          ) : (
                            <span className="text-sm text-gray-700 dark:text-gray-300">{c.titulo || '(sem título)'}</span>
                          )}
                          <div className="flex items-center gap-2 mt-0.5">
                            {c.veiculo_nome && (
                              <span className="text-xs text-gray-400">{c.veiculo_nome}</span>
                            )}
                            {c.data_publicacao && (
                              <span className="text-xs text-gray-400">{fmtData(c.data_publicacao)}</span>
                            )}
                            {c.formato && (
                              <span className="text-xs bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-gray-400 px-1.5 py-0.5 rounded">
                                {FORMATO_LABEL[c.formato] ?? c.formato}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            /* Metas de todos os clientes */
            data.metas.length > 0 && (
              <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-5 mb-6">
                <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                  Metas por cliente — {fmt(mes)}
                </h2>
                <div className="space-y-3">
                  {data.metas.map(m => <MetaBar key={m.cliente_id} m={m} />)}
                </div>
              </div>
            )
          )}

          {/* Links de navegação */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Jornalistas', href: '/sistema/imprensa/jornalistas' },
              { label: 'Veículos', href: '/sistema/imprensa/veiculos' },
              { label: 'Mailing', href: '/sistema/imprensa/mailing' },
              { label: 'Alertas', href: '/sistema/imprensa/alertas' },
            ].map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 hover:border-gold/30 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </>
      ) : (
        <p className="text-sm text-gray-400 py-8 text-center">Erro ao carregar dados.</p>
      )}
    </div>
  )
}
