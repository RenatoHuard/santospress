'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import {
  getMetas, upsertMeta, deletarMeta, atualizarObservacoesMeta, getClippings,
  type Meta, type Clipping,
} from '../../actions/imprensa'
import { getClientes } from '../../actions/clientes'

type ClienteOpt = { id: string; nome_fantasia: string | null; razao_social: string }
type FormData = { cliente_id: string; mes: string; meta: string; observacoes: string; replicar: number }
const EMPTY: FormData = { cliente_id: '', mes: '', meta: '', observacoes: '', replicar: 0 }
type ClipCache = Record<string, Clipping[] | 'loading'>

const INPUT = 'w-full bg-gray-50 dark:bg-[#0a0a0a] border border-gray-200 dark:border-white/8 rounded-xl px-3 py-2 text-sm outline-none focus:border-gold/50 focus:ring-2 focus:ring-gold/15 transition'
const LABEL = 'block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1'

function fmtTab(d: string) {
  const [y, m] = d.split('-')
  const ab = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  return `${ab[parseInt(m) - 1]}/${y.slice(2)}`
}

function addMeses(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function nomeCliente(c: ClienteOpt) {
  return c.nome_fantasia || c.razao_social
}

function groupByCliente(rows: Meta[]) {
  const map: Record<string, Meta[]> = {}
  for (const m of rows) {
    if (!map[m.cliente_id]) map[m.cliente_id] = []
    map[m.cliente_id].push(m)
  }
  return map
}

// Todos os meses únicos presentes nas metas, ordenados
function mesesUnicos(rows: Meta[]): string[] {
  const set = new Set(rows.map(r => r.mes.substring(0, 7)))
  return [...set].sort()
}

export default function MetasPage() {
  const [rows, setRows] = useState<Meta[]>([])
  const [clientes, setClientes] = useState<ClienteOpt[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState<FormData>(EMPTY)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Mês global selecionado no filtro do topo (null = cada card controla o seu)
  const [mesFiltro, setMesFiltro] = useState<string | null>(null)
  // Aba ativa por cliente (usado quando não há filtro global)
  const [abaAtiva, setAbaAtiva] = useState<Record<string, string>>({})
  const [clipCache, setClipCache] = useState<ClipCache>({})
  // Colapso — todos colapsados por padrão
  const [colapsados, setColapsados] = useState<Set<string>>(new Set())
  const iniciouRef = useRef(false)
  const totalClientes = Object.keys(groupByCliente(rows)).length
  const todosColapsados = colapsados.size >= totalClientes && totalClientes > 0

  const load = useCallback(async () => {
    setLoading(true)
    try { setRows(await getMetas()) } catch { } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { getClientes().then(d => setClientes(d as ClienteOpt[])).catch(() => {}) }, [])

  // Na primeira carga: colapsa todos e pré-seleciona o mês mais recente com clipping
  useEffect(() => {
    if (rows.length === 0 || iniciouRef.current) return
    iniciouRef.current = true

    const por = groupByCliente(rows)
    // Colapsa todos
    setColapsados(new Set(Object.keys(por)))

    // Busca o clipping mais recente para descobrir o mês padrão
    getClippings({ perPage: 1 }).then(({ rows: clips }) => {
      if (clips.length > 0 && clips[0].data_publicacao) {
        const mesRecente = clips[0].data_publicacao.substring(0, 7)
        setMesFiltro(mesRecente)
      } else {
        // Fallback: mês mais recente das metas
        const meses = rows.map(r => r.mes.substring(0, 7)).sort()
        if (meses.length) setMesFiltro(meses[meses.length - 1])
      }
    }).catch(() => {
      const meses = rows.map(r => r.mes.substring(0, 7)).sort()
      if (meses.length) setMesFiltro(meses[meses.length - 1])
    })
  }, [rows])

  // Inicializa aba ativa no mês mais recente de cada cliente (usado sem filtro global)
  useEffect(() => {
    if (rows.length === 0) return
    const init: Record<string, string> = {}
    const por = groupByCliente(rows)
    for (const [id, metas] of Object.entries(por)) {
      if (!abaAtiva[id]) {
        init[id] = [...metas].sort((a, b) => b.mes.localeCompare(a.mes))[0].mes.substring(0, 7)
      }
    }
    if (Object.keys(init).length) setAbaAtiva(prev => ({ ...prev, ...init }))
  }, [rows])

  async function carregarClips(clienteId: string, mesYM: string) {
    const key = `${clienteId}_${mesYM}`
    if (clipCache[key]) return
    setClipCache(prev => ({ ...prev, [key]: 'loading' }))
    try {
      const inicio = mesYM + '-01'
      const [y, m] = mesYM.split('-').map(Number)
      const fim = new Date(y, m, 0).toISOString().substring(0, 10)
      const { rows: clips } = await getClippings({ cliente_id: clienteId, dataInicio: inicio, dataFim: fim, perPage: 100 })
      setClipCache(prev => ({ ...prev, [key]: clips }))
    } catch {
      setClipCache(prev => { const n = { ...prev }; delete n[key]; return n })
    }
  }

  function selecionarAba(clienteId: string, mesYM: string) {
    setAbaAtiva(prev => ({ ...prev, [clienteId]: mesYM }))
    carregarClips(clienteId, mesYM)
  }

  // Carrega clippings da aba inicial de cada cliente
  useEffect(() => {
    for (const [clienteId, mesYM] of Object.entries(abaAtiva)) {
      carregarClips(clienteId, mesYM)
    }
  }, [abaAtiva])

  // Quando filtro global muda, carrega clippings de todos os clientes para esse mês
  useEffect(() => {
    if (!mesFiltro) return
    const por = groupByCliente(rows)
    for (const clienteId of Object.keys(por)) {
      carregarClips(clienteId, mesFiltro)
    }
  }, [mesFiltro, rows])

  function handleFiltroMes(mes: string) {
    setMesFiltro(mes || null)
  }

  function toggleColapsar(clienteId: string) {
    setColapsados(prev => {
      const n = new Set(prev)
      if (n.has(clienteId)) n.delete(clienteId); else n.add(clienteId)
      return n
    })
  }

  function toggleTodos() {
    const por = groupByCliente(rows)
    const ids = Object.keys(por)
    if (todosColapsados) {
      setColapsados(new Set())
    } else {
      setColapsados(new Set(ids))
    }
  }

  const mesesPreview: string[] = (() => {
    if (!form.mes) return []
    const list = [form.mes]
    for (let i = 1; i <= form.replicar; i++) list.push(addMeses(form.mes, i))
    return list
  })()

  function abrirCriar() {
    const now = new Date()
    const mesAtual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    setForm({ ...EMPTY, mes: mesAtual })
    setErro(null)
    setModal(true)
  }

  function handleSalvar() {
    if (!form.cliente_id) { setErro('Selecione um cliente.'); return }
    if (!form.mes) { setErro('Selecione o mês inicial.'); return }
    const metaNum = parseInt(form.meta)
    if (isNaN(metaNum) || metaNum < 0) { setErro('Meta deve ser um número >= 0.'); return }
    setErro(null)
    startTransition(async () => {
      try {
        await Promise.all(
          mesesPreview.map(ym =>
            upsertMeta({ cliente_id: form.cliente_id, mes: ym + '-01', meta: metaNum, observacoes: form.observacoes || undefined })
          )
        )
        setModal(false)
        setClipCache(prev => {
          const n = { ...prev }
          for (const ym of mesesPreview) delete n[`${form.cliente_id}_${ym}`]
          return n
        })
        load()
      } catch (e) { setErro(e instanceof Error ? e.message : 'Erro ao salvar.') }
    })
  }

  function handleDeletar(id: string) {
    startTransition(async () => {
      try { await deletarMeta(id); setConfirmDelete(null); load() }
      catch { setConfirmDelete(null) }
    })
  }

  const porCliente = groupByCliente(rows)
  const meses = mesesUnicos(rows)

  const clientesOrdenados = Object.entries(porCliente).sort(([, a], [, b]) => {
    const na = a[0].cliente_nome ?? a[0].cliente_id
    const nb = b[0].cliente_nome ?? b[0].cliente_id
    return na.localeCompare(nb)
  })

  return (
    <div className="p-6 max-w-5xl">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Metas Mensais</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Clippings esperados por cliente por mês</p>
        </div>
        <button onClick={abrirCriar}
          className="flex items-center gap-2 bg-gold text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gold/90 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nova Meta
        </button>
      </div>

      {/* Barra de filtros */}
      {!loading && rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {/* Filtro de mês */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => handleFiltroMes('')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                !mesFiltro
                  ? 'bg-gold text-white'
                  : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
              }`}>
              Todos
            </button>
            {meses.map(m => (
              <button
                key={m}
                onClick={() => handleFiltroMes(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  mesFiltro === m
                    ? 'bg-gold text-white'
                    : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
                }`}>
                {fmtTab(m)}
              </button>
            ))}
          </div>

          <div className="flex-1" />

          {/* Colapsar / expandir todos */}
          <button
            onClick={toggleTodos}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-medium text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-white/20 transition-colors">
            {todosColapsados ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                </svg>
                Expandir todos
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
                </svg>
                Colapsar todos
              </>
            )}
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-7 h-7 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : clientesOrdenados.length === 0 ? (
        <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl text-center py-16 text-sm text-gray-400">
          Nenhuma meta cadastrada.
        </div>
      ) : (
        <div className="space-y-3">
          {clientesOrdenados.map(([clienteId, metas]) => {
            const mesEfetivo = mesFiltro ?? (abaAtiva[clienteId] ?? [...metas].sort((a, b) => b.mes.localeCompare(a.mes))[0].mes.substring(0, 7))
            const colapsado = colapsados.has(clienteId)
            return (
              <ClienteCard
                key={clienteId}
                clienteId={clienteId}
                clienteNome={metas[0].cliente_nome ?? clienteId}
                metas={[...metas].sort((a, b) => a.mes.localeCompare(b.mes))}
                abaAtiva={mesEfetivo}
                colapsado={colapsado}
                clipCache={clipCache}
                onSelecionarAba={(id, m) => { selecionarAba(id, m) }}
                onToggleColapsar={() => toggleColapsar(clienteId)}
                onDeletar={id => setConfirmDelete(id)}
                onObservacoesChange={(id, obs) => {
                  setRows(prev => prev.map(r => r.id === id ? { ...r, observacoes: obs } : r))
                  atualizarObservacoesMeta(id, obs).catch(() => {})
                }}
              />
            )
          })}
        </div>
      )}

      {/* Modal nova meta */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-white/5">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Nova Meta</h2>
              <button onClick={() => setModal(false)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5">
                <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className={LABEL}>Cliente *</label>
                <select className={INPUT} value={form.cliente_id}
                  onChange={e => setForm(f => ({ ...f, cliente_id: e.target.value }))}>
                  <option value="">— selecione —</option>
                  {clientes.map(c => <option key={c.id} value={c.id}>{nomeCliente(c)}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={LABEL}>Mês inicial *</label>
                  <input type="month" className={INPUT} value={form.mes}
                    onChange={e => setForm(f => ({ ...f, mes: e.target.value }))} />
                </div>
                <div>
                  <label className={LABEL}>Meta (clippings) *</label>
                  <input type="number" min={0} className={INPUT} value={form.meta}
                    onChange={e => setForm(f => ({ ...f, meta: e.target.value }))} placeholder="ex: 10" />
                </div>
              </div>
              <div>
                <label className={LABEL}>Replicar para os próximos</label>
                <div className="flex items-center gap-3">
                  <input type="range" min={0} max={11} value={form.replicar}
                    onChange={e => setForm(f => ({ ...f, replicar: parseInt(e.target.value) }))}
                    className="flex-1 accent-gold" />
                  <span className="text-sm font-semibold text-gold w-16 text-right">
                    {form.replicar === 0 ? 'apenas 1' : `+${form.replicar} ${form.replicar === 1 ? 'mês' : 'meses'}`}
                  </span>
                </div>
                {mesesPreview.length > 0 && form.mes && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {mesesPreview.map((ym, i) => (
                      <span key={ym} className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${i === 0 ? 'bg-gold/15 text-yellow-700 dark:text-yellow-400' : 'bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400'}`}>
                        {fmtTab(ym)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className={LABEL}>Observações</label>
                <input className={INPUT} placeholder="Opcional" value={form.observacoes}
                  onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
              </div>
              {erro && <p className="text-sm text-red-500 bg-red-50 dark:bg-red-950/30 rounded-xl px-3 py-2">{erro}</p>}
            </div>
            <div className="flex items-center justify-between px-6 pb-6">
              <p className="text-xs text-gray-400">{mesesPreview.length} {mesesPreview.length === 1 ? 'mês será criado' : 'meses serão criados'}</p>
              <div className="flex gap-3">
                <button onClick={() => setModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 dark:border-white/10 text-sm text-gray-600 dark:text-gray-400">
                  Cancelar
                </button>
                <button onClick={handleSalvar} disabled={isPending || !form.cliente_id}
                  className="flex items-center gap-2 bg-gold text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-gold/90 disabled:opacity-50 transition-colors">
                  {isPending && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  Salvar {mesesPreview.length > 1 ? `${mesesPreview.length} meses` : ''}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-gray-900 dark:text-white mb-2">Excluir meta?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Esta ação não pode ser desfeita.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-white/10 text-sm text-gray-600">Cancelar</button>
              <button onClick={() => handleDeletar(confirmDelete!)} disabled={isPending}
                className="px-4 py-2 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 disabled:opacity-50">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Card por cliente ──────────────────────────────────────────────────

function ClienteCard({
  clienteId, clienteNome, metas, abaAtiva, colapsado, clipCache,
  onSelecionarAba, onToggleColapsar, onDeletar, onObservacoesChange,
}: {
  clienteId: string
  clienteNome: string
  metas: Meta[]
  abaAtiva: string
  colapsado: boolean
  clipCache: ClipCache
  onSelecionarAba: (clienteId: string, mesYM: string) => void
  onToggleColapsar: () => void
  onDeletar: (id: string) => void
  onObservacoesChange: (id: string, obs: string | null) => void
}) {
  const metaAtiva = metas.find(m => m.mes.startsWith(abaAtiva))
  const cacheKey = `${clienteId}_${abaAtiva}`
  const clips = clipCache[cacheKey]
  const realizados = clips === 'loading' || !clips ? 0 : clips.length
  const metaNum = metaAtiva?.meta ?? 0
  const pct = metaNum > 0 ? Math.min(100, Math.round((realizados / metaNum) * 100)) : 0
  const atingiu = realizados >= metaNum && metaNum > 0

  if (colapsado) {
    return (
      <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl">
        <div className="flex items-center gap-4 px-5 py-3">
          <button onClick={onToggleColapsar} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
          <span className="font-semibold text-gray-800 dark:text-white flex-1 truncate">{clienteNome}</span>
          <span className="text-xs text-gray-400 shrink-0">{fmtTab(abaAtiva)}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`text-sm font-bold ${atingiu ? 'text-emerald-500' : 'text-gold'}`}>{realizados}</span>
            <span className="text-xs text-gray-400">/ {metaNum}</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 dark:border-white/5 flex items-center gap-3">
        <button onClick={onToggleColapsar} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors shrink-0">
          <svg className="w-4 h-4 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
        <h3 className="font-semibold text-gray-800 dark:text-white flex-1">{clienteNome}</h3>
        {metaAtiva && (
          <button onClick={() => onDeletar(metaAtiva.id)}
            className="p-1.5 rounded-lg text-gray-300 dark:text-gray-600 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            title="Excluir meta deste mês">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
          </button>
        )}
      </div>

      {/* Abas de mês */}
      <div className="flex gap-0 overflow-x-auto border-b border-gray-100 dark:border-white/5 px-5">
        {metas.map(m => {
          const mesYM = m.mes.substring(0, 7)
          const ativa = mesYM === abaAtiva
          return (
            <button key={m.id} onClick={() => onSelecionarAba(clienteId, mesYM)}
              className={`px-3 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                ativa ? 'border-gold text-gold' : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
              }`}>
              {fmtTab(mesYM)}
            </button>
          )
        })}
      </div>

      {/* Conteúdo da aba */}
      {metaAtiva ? (
        <div className="p-5 space-y-4">
          {/* Contador + barra */}
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-1">
              <span className={`text-2xl font-bold ${atingiu ? 'text-emerald-500' : 'text-gold'}`}>{realizados}</span>
              <span className="text-sm text-gray-400">/ {metaNum}</span>
            </div>
            <div className="flex-1">
              <div className="h-2 bg-gray-100 dark:bg-white/8 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${atingiu ? 'bg-emerald-500' : 'bg-gold'}`}
                  style={{ width: `${pct}%` }} />
              </div>
            </div>
            <span className="text-xs text-gray-400 font-medium">{metaNum > 0 ? `${pct}%` : '—'}</span>
          </div>

          {/* Clippings */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Clipping</p>
            {clips === 'loading' ? (
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <span className="w-3.5 h-3.5 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
                Carregando…
              </div>
            ) : !clips || clips.length === 0 ? (
              <p className="text-xs text-gray-300 dark:text-gray-600">Nenhum clipping registrado neste mês.</p>
            ) : (
              <ul className="space-y-1">
                {clips.map(c => (
                  <li key={c.id} className="flex items-start gap-2 text-sm">
                    <span className="mt-1 w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noopener noreferrer"
                        className="text-blue-500 hover:underline truncate max-w-xs">
                        {c.titulo || c.url}
                      </a>
                    ) : (
                      <span className="text-gray-600 dark:text-gray-400">{c.titulo || '(sem título)'}</span>
                    )}
                    {c.veiculo_nome && <span className="text-xs text-gray-400 shrink-0">— {c.veiculo_nome}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Observações */}
          <ObservacoesInline meta={metaAtiva} onChange={obs => onObservacoesChange(metaAtiva.id, obs)} />
        </div>
      ) : (
        <div className="p-5 text-sm text-gray-400">Sem meta cadastrada para {fmtTab(abaAtiva)}.</div>
      )}
    </div>
  )
}

// ── Observações inline ────────────────────────────────────────────────

function ObservacoesInline({ meta, onChange }: { meta: Meta; onChange: (obs: string | null) => void }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(meta.observacoes ?? '')

  useEffect(() => { setVal(meta.observacoes ?? '') }, [meta.id, meta.observacoes])

  function salvar() {
    setEditing(false)
    onChange(val.trim() || null)
  }

  return (
    <div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Observações</p>
      {editing ? (
        <div className="space-y-2">
          <textarea rows={3} autoFocus
            className="w-full bg-gray-50 dark:bg-[#0a0a0a] border border-gold/40 rounded-xl px-3 py-2 text-sm outline-none resize-none focus:ring-2 focus:ring-gold/15"
            value={val} onChange={e => setVal(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={salvar} className="px-3 py-1 rounded-lg bg-gold text-white text-xs font-semibold hover:bg-gold/90">Salvar</button>
            <button onClick={() => { setEditing(false); setVal(meta.observacoes ?? '') }}
              className="px-3 py-1 rounded-lg border border-gray-200 dark:border-white/10 text-xs text-gray-500">Cancelar</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setEditing(true)}
          className="w-full text-left text-sm text-gray-500 dark:text-gray-400 italic hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
          {meta.observacoes || <span className="text-gray-300 dark:text-gray-600">Clique para adicionar uma observação…</span>}
        </button>
      )}
    </div>
  )
}
