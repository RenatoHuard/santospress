'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { getBrowserSupabase } from '@/lib/supabase-browser'
import { getClienteDashboard, getClienteDashboardById, type ClienteDashboard, type Contato, type ClippingResumo, type ReleaseResumo, type PostResumo } from './actions'
import { getSimulatedRole, getSimulatedClienteId } from '@/app/sistema/lib/simulador'

function tempoParcerias(createdAt: string): string {
  const inicio = new Date(createdAt)
  const agora = new Date()
  const meses =
    (agora.getFullYear() - inicio.getFullYear()) * 12 +
    (agora.getMonth() - inicio.getMonth())
  if (meses < 1) return 'Menos de 1 mês'
  if (meses < 12) return `${meses} ${meses === 1 ? 'mês' : 'meses'}`
  const anos = Math.floor(meses / 12)
  const resto = meses % 12
  if (resto === 0) return `${anos} ${anos === 1 ? 'ano' : 'anos'}`
  return `${anos} ${anos === 1 ? 'ano' : 'anos'} e ${resto} ${resto === 1 ? 'mês' : 'meses'}`
}

function MetricaCard({
  valor,
  label,
  sub,
  icon,
  accent,
}: {
  valor: string | number
  label: string
  sub?: string
  icon: React.ReactNode
  accent?: string
}) {
  return (
    <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-6 flex items-start gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accent ?? 'bg-navy/10 dark:bg-white/5'}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-900 dark:text-white leading-tight">{valor}</p>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function ContatoCard({ contato }: { contato: Contato }) {
  const iniciais = contato.nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase()

  const label = contato.tipo === 'atendente'
    ? 'Atendente da conta'
    : contato.cargo_equipe ?? 'Líder de equipe'

  return (
    <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-white/3 border border-gray-100 dark:border-white/5 rounded-xl">
      {contato.foto_url ? (
        <Image
          src={contato.foto_url}
          alt={contato.nome}
          width={44}
          height={44}
          className="w-11 h-11 rounded-full object-cover shrink-0"
        />
      ) : (
        <div className="w-11 h-11 rounded-full bg-navy dark:bg-gold/20 flex items-center justify-center shrink-0">
          <span className="text-sm font-bold text-white dark:text-gold">{iniciais}</span>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{contato.nome}</p>
        <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
        {contato.cargo && <p className="text-xs text-gray-400 dark:text-gray-600">{contato.cargo}</p>}
      </div>
      {contato.email && (
        <a
          href={`mailto:${contato.email}`}
          className="shrink-0 w-8 h-8 rounded-lg border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-400 hover:text-gold hover:border-gold/40 transition-colors"
          title={contato.email}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
        </a>
      )}
    </div>
  )
}

const FORMATO_LABEL: Record<string, string> = {
  materia: 'Matéria', nota: 'Nota', artigo: 'Artigo', entrevista: 'Entrevista',
  impresso: 'Impresso', reels: 'Reels', shorts: 'Shorts', video: 'Vídeo',
  post: 'Post', podcast: 'Podcast', outro: 'Outro',
}

function ClippingCard({ clipping }: { clipping: ClippingResumo }) {
  const titulo = clipping.titulo || 'Sem título'
  const data = clipping.data_publicacao
    ? new Date(clipping.data_publicacao + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    : null

  const card = (
    <div className={`group bg-white dark:bg-[#111] border rounded-2xl p-5 flex gap-4 transition-all ${
      clipping.url
        ? 'border-gray-100 dark:border-white/5 hover:border-gold/40 hover:shadow-md dark:hover:shadow-black/40 cursor-pointer'
        : 'border-gray-100 dark:border-white/5'
    }`}>
      <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0 mt-0.5">
        <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-white leading-snug line-clamp-2 group-hover:text-gold transition-colors">
          {titulo}
        </p>
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {clipping.veiculo_nome && (
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{clipping.veiculo_nome}</span>
          )}
          {clipping.veiculo_nome && data && <span className="text-gray-200 dark:text-white/10">•</span>}
          {data && <span className="text-xs text-gray-400 dark:text-gray-500">{data}</span>}
        </div>
        <div className="flex items-center justify-between mt-3">
          {clipping.formato && (
            <span className="text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-800/30 px-2.5 py-0.5 rounded-full font-medium">
              {FORMATO_LABEL[clipping.formato] ?? clipping.formato}
            </span>
          )}
          {clipping.url && (
            <span className="ml-auto flex items-center gap-1 text-xs font-semibold text-gold group-hover:underline">
              Ver publicação
              <svg className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </div>
  )

  return clipping.url
    ? <a href={clipping.url} target="_blank" rel="noopener noreferrer">{card}</a>
    : card
}

function ReleaseCard({ release }: { release: ReleaseResumo }) {
  const data = release.data_envio
    ? (() => { const [y, m, d] = release.data_envio.substring(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) })()
    : (() => { const dt = new Date(release.created_at); return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) })()

  return (
    <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-2xl p-5 flex gap-4">
      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0 mt-0.5">
        <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-white leading-snug line-clamp-2">{release.titulo}</p>
        {release.resumo && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{release.resumo}</p>
        )}
        <div className="flex items-center gap-2 mt-2">
          <span className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/30 px-2.5 py-0.5 rounded-full font-medium">Release</span>
          <span className="text-xs text-gray-400 dark:text-gray-500">{data}</span>
        </div>
      </div>
    </div>
  )
}

function PostCard({ post }: { post: PostResumo }) {
  const data = post.publicado_em
    ? (() => { const [y, m, d] = post.publicado_em.substring(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) })()
    : null

  const card = (
    <div className={`group bg-white dark:bg-[#111] border rounded-2xl overflow-hidden flex gap-0 transition-all ${
      post.slug
        ? 'border-gray-100 dark:border-white/5 hover:border-gold/40 hover:shadow-md dark:hover:shadow-black/40 cursor-pointer'
        : 'border-gray-100 dark:border-white/5'
    }`}>
      {post.capa_url && (
        <div className="w-24 shrink-0 bg-gray-100 dark:bg-white/5 overflow-hidden">
          <img src={post.capa_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        </div>
      )}
      <div className="flex-1 min-w-0 p-4">
        <p className="text-sm font-semibold text-gray-900 dark:text-white leading-snug line-clamp-2 group-hover:text-gold transition-colors">{post.titulo}</p>
        {post.resumo && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{post.resumo}</p>
        )}
        <div className="flex items-center gap-2 mt-2">
          <span className="text-xs bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/30 px-2.5 py-0.5 rounded-full font-medium">Post</span>
          {data && <span className="text-xs text-gray-400 dark:text-gray-500">{data}</span>}
        </div>
      </div>
    </div>
  )

  return post.slug
    ? <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer">{card}</a>
    : card
}

const STATUS_CLS: Record<string, string> = {
  ativo:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  inativo:  'bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400',
  suspenso: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

export default function ClienteDashboardPage() {
  const router = useRouter()
  const [dashboard, setDashboard] = useState<ClienteDashboard | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getBrowserSupabase().auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.replace('/login'); return }
      try {
        let d = await getClienteDashboard(user.id)
        if (!d) {
          const simulatedRole = getSimulatedRole()
          const simulatedClienteId = getSimulatedClienteId()
          if (simulatedRole === 'cliente' && simulatedClienteId) {
            d = await getClienteDashboardById(simulatedClienteId)
          }
        }
        if (!d) { router.replace('/login'); return }
        setDashboard(d)
        setLoading(false)
      } catch (err) {
        console.error('[cliente/page] erro ao carregar dashboard:', err)
        router.replace('/login')
      }
    })
  }, [router])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-7 h-7 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!dashboard) return null

  const { nome, razao_social, status, created_at, metricas, contatos, clippingsRecentes, releases, posts } = dashboard
  const total = metricas.atendidas + metricas.emAndamento

  return (
    <div className="space-y-8">

      {/* Cabeçalho + ações compactas */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-gray-400 dark:text-gray-500">Bem-vindo,</p>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-0.5">{nome}</h1>
          {razao_social && razao_social !== nome && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{razao_social}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap self-start mt-1">
          {status && (
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${STATUS_CLS[status] ?? STATUS_CLS.inativo}`}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
          )}
          <Link
            href="/cliente/demanda"
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-gold hover:bg-gold/90 text-white px-3 py-1.5 rounded-full transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Nova Demanda
          </Link>
          <Link
            href="/cliente/cadastro"
            className="inline-flex items-center gap-1.5 text-xs font-medium border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-gold/40 hover:text-gold px-3 py-1.5 rounded-full transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
            </svg>
            Atualizar Cadastro
          </Link>
          <Link
            href="/cliente/depoimento"
            className="inline-flex items-center gap-1.5 text-xs font-medium border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-gold/40 hover:text-gold px-3 py-1.5 rounded-full transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
            </svg>
            Depoimento
          </Link>
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricaCard
          valor={tempoParcerias(created_at)}
          label="Tempo de parceria"
          sub={`Desde ${new Date(created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`}
          accent="bg-navy/10 dark:bg-navy/30"
          icon={
            <svg className="w-5 h-5 text-navy dark:text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
          }
        />
        <MetricaCard
          valor={metricas.atendidas}
          label="Solicitações atendidas"
          sub={total > 0 ? `${Math.round((metricas.atendidas / total) * 100)}% do total` : undefined}
          accent="bg-emerald-100 dark:bg-emerald-900/30"
          icon={
            <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <MetricaCard
          valor={metricas.emAndamento}
          label="Em andamento"
          sub="Demandas abertas"
          accent="bg-gold/10 dark:bg-gold/10"
          icon={
            <svg className="w-5 h-5 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <MetricaCard
          valor={metricas.publicacoes}
          label="Publicações"
          sub="Clippings registrados"
          accent="bg-purple-100 dark:bg-purple-900/30"
          icon={
            <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
            </svg>
          }
        />
      </div>

      {/* Clippings recentes */}
      {clippingsRecentes.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-3">
            Clippings &amp; Publicações na Mídia
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {clippingsRecentes.map(c => (
              <ClippingCard key={c.id} clipping={c} />
            ))}
          </div>
        </div>
      )}

      {/* Releases */}
      {releases.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-3">
            Releases Enviados
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {releases.map(r => (
              <ReleaseCard key={r.id} release={r} />
            ))}
          </div>
        </div>
      )}

      {/* Posts do blog */}
      {posts.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-3">
            Posts Publicados
          </h2>
          <div className="flex flex-col gap-3">
            {posts.map(p => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </div>
      )}

      {/* Vazio geral */}
      {clippingsRecentes.length === 0 && releases.length === 0 && posts.length === 0 && (
        <div className="bg-gray-50 dark:bg-white/3 border border-gray-100 dark:border-white/5 rounded-2xl p-6 text-sm text-gray-400 dark:text-gray-500">
          Nenhuma publicação ou release registrado ainda.
        </div>
      )}

      {/* Contatos */}
      {contatos.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-4">
            Seus Contatos na Santos Press
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {contatos.map(c => <ContatoCard key={c.id} contato={c} />)}
          </div>
        </div>
      )}

      {contatos.length === 0 && (
        <div className="bg-gold/5 dark:bg-gold/10 border border-gold/20 rounded-2xl p-6 flex items-start gap-4">
          <svg className="w-5 h-5 text-gold shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Equipe sendo configurada</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Sua equipe de atendimento será exibida aqui assim que for designada.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
