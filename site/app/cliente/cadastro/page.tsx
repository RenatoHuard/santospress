'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { getBrowserSupabase } from '@/lib/supabase-browser'
import { getClienteCadastro, salvarClienteCadastro, type ClienteCadastro } from '../actions'

const INPUT =
  'w-full bg-gray-50 dark:bg-[#0a0a0a] border border-gray-200 dark:border-white/8 text-gray-900 dark:text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-gold/50 focus:ring-2 focus:ring-gold/15 transition placeholder:text-gray-400 dark:placeholder:text-gray-600'

const LABEL = 'block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5'

function ReadField({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className={LABEL}>{label}</p>
      <p className="text-sm text-gray-900 dark:text-white px-4 py-3 bg-gray-50 dark:bg-white/3 border border-gray-100 dark:border-white/5 rounded-xl min-h-[46px]">
        {value || <span className="text-gray-400 dark:text-gray-600 italic">Não informado</span>}
      </p>
    </div>
  )
}

function EditField({
  label,
  name,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string
  name: keyof ClienteCadastro
  value: string
  onChange: (n: keyof ClienteCadastro, v: string) => void
  type?: string
  placeholder?: string
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <input
        type={type}
        className={INPUT}
        value={value}
        onChange={e => onChange(name, e.target.value)}
        placeholder={placeholder}
      />
    </div>
  )
}

export default function ClienteCadastroPage() {
  const router = useRouter()
  const [authId, setAuthId] = useState<string | null>(null)
  const [saved, setSaved] = useState<ClienteCadastro | null>(null)
  const [draft, setDraft] = useState<ClienteCadastro | null>(null)
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [sucesso, setSucesso] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    getBrowserSupabase().auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.replace('/login'); return }
      setAuthId(user.id)
      const d = await getClienteCadastro(user.id)
      const initial: ClienteCadastro = d ?? {
        razao_social: '', nome_fantasia: null, cnpj: null, segmento: null,
        telefone: null, email: null, cidade: null, uf: null, site_url: null,
        cep: null, logradouro: null, numero: null, complemento: null, bairro: null,
      }
      setSaved(initial)
      setLoading(false)
    })
  }, [router])

  function startEdit() {
    setDraft(saved ? { ...saved } : null)
    setSucesso(false)
    setErro(null)
    setEditing(true)
  }

  function cancelEdit() {
    setDraft(null)
    setEditing(false)
    setErro(null)
  }

  function set(name: keyof ClienteCadastro, value: string) {
    setDraft(prev => prev ? { ...prev, [name]: value || null } : prev)
    setErro(null)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!authId || !draft) return
    startTransition(async () => {
      const res = await salvarClienteCadastro(authId, draft)
      if (res.sucesso) {
        setSaved(draft)
        setDraft(null)
        setEditing(false)
        setSucesso(true)
        setErro(null)
      } else {
        setErro(res.erro ?? 'Erro ao salvar.')
      }
    })
  }

  const v = (k: keyof ClienteCadastro) => (editing ? draft : saved)?.[k] ?? null

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-7 h-7 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const data = editing ? draft : saved

  return (
    <div className="max-w-2xl">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Meu Cadastro</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {editing
              ? 'Edite os campos e clique em Salvar para confirmar as alterações.'
              : 'Dados cadastrais da sua empresa.'}
          </p>
        </div>
        {!editing && (
          <button
            onClick={startEdit}
            className="flex items-center gap-2 text-sm font-semibold border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-gold/40 hover:text-gold px-4 py-2 rounded-xl transition-colors shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
            </svg>
            Editar
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Empresa */}
        <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-6 space-y-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Empresa</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              {editing
                ? <EditField label="Razão Social" name="razao_social" value={v('razao_social') as string ?? ''} onChange={set} />
                : <ReadField label="Razão Social" value={v('razao_social') as string | null} />}
            </div>
            {editing
              ? <EditField label="Nome Fantasia" name="nome_fantasia" value={v('nome_fantasia') as string ?? ''} onChange={set} />
              : <ReadField label="Nome Fantasia" value={v('nome_fantasia') as string | null} />}
            {editing
              ? <EditField label="CNPJ" name="cnpj" value={v('cnpj') as string ?? ''} onChange={set} placeholder="00.000.000/0000-00" />
              : <ReadField label="CNPJ" value={v('cnpj') as string | null} />}
            {editing
              ? <EditField label="Segmento" name="segmento" value={v('segmento') as string ?? ''} onChange={set} placeholder="Ex: Saúde, Varejo…" />
              : <ReadField label="Segmento" value={v('segmento') as string | null} />}
            {editing
              ? <EditField label="Site" name="site_url" value={v('site_url') as string ?? ''} onChange={set} type="url" placeholder="https://…" />
              : <ReadField label="Site" value={v('site_url') as string | null} />}
          </div>
        </div>

        {/* Contato */}
        <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-6 space-y-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Contato</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {editing
              ? <EditField label="E-mail" name="email" value={v('email') as string ?? ''} onChange={set} type="email" />
              : <ReadField label="E-mail" value={v('email') as string | null} />}
            {editing
              ? <EditField label="Telefone" name="telefone" value={v('telefone') as string ?? ''} onChange={set} placeholder="(13) 99999-9999" />
              : <ReadField label="Telefone" value={v('telefone') as string | null} />}
          </div>
        </div>

        {/* Endereço */}
        <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-6 space-y-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Endereço</p>
          <div className="grid sm:grid-cols-3 gap-4">
            {editing
              ? <EditField label="CEP" name="cep" value={v('cep') as string ?? ''} onChange={set} placeholder="00000-000" />
              : <ReadField label="CEP" value={v('cep') as string | null} />}
            <div className="sm:col-span-2">
              {editing
                ? <EditField label="Logradouro" name="logradouro" value={v('logradouro') as string ?? ''} onChange={set} />
                : <ReadField label="Logradouro" value={v('logradouro') as string | null} />}
            </div>
            {editing
              ? <EditField label="Número" name="numero" value={v('numero') as string ?? ''} onChange={set} />
              : <ReadField label="Número" value={v('numero') as string | null} />}
            <div className="sm:col-span-2">
              {editing
                ? <EditField label="Complemento" name="complemento" value={v('complemento') as string ?? ''} onChange={set} />
                : <ReadField label="Complemento" value={v('complemento') as string | null} />}
            </div>
            {editing
              ? <EditField label="Bairro" name="bairro" value={v('bairro') as string ?? ''} onChange={set} />
              : <ReadField label="Bairro" value={v('bairro') as string | null} />}
            {editing
              ? <EditField label="Cidade" name="cidade" value={v('cidade') as string ?? ''} onChange={set} />
              : <ReadField label="Cidade" value={v('cidade') as string | null} />}
            {editing
              ? <EditField label="UF" name="uf" value={v('uf') as string ?? ''} onChange={set} placeholder="SP" />
              : <ReadField label="UF" value={v('uf') as string | null} />}
          </div>
        </div>

        {sucesso && (
          <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 rounded-xl px-4 py-3">
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Dados salvos com sucesso!
          </div>
        )}

        {erro && (
          <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/30 rounded-xl px-4 py-3">
            {erro}
          </div>
        )}

        {editing && (
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 bg-gold hover:bg-gold/90 disabled:opacity-60 text-white font-semibold rounded-xl transition-colors text-sm"
            >
              {isPending ? 'Salvando…' : 'Salvar'}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              disabled={isPending}
              className="px-6 py-2.5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/20 font-medium rounded-xl transition-colors text-sm"
            >
              Cancelar
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
