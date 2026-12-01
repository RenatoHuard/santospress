'use server'

import { createClient } from '@supabase/supabase-js'

function sb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key || key === 'sua_service_role_key_aqui') throw new Error('SERVICE_KEY_NOT_SET')
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key)
}

export interface Contato {
  id: string
  nome: string
  cargo: string | null
  cargo_equipe: string | null
  email: string | null
  foto_url: string | null
  tipo: 'atendente' | 'lider'
}

export interface ClippingResumo {
  id: string
  titulo: string | null
  veiculo_nome: string | null
  formato: string | null
  data_publicacao: string | null
  url: string | null
}

export interface ReleaseResumo {
  id: string
  titulo: string
  resumo: string | null
  data_envio: string | null
  created_at: string
}

export interface PostResumo {
  id: string
  titulo: string
  slug: string
  resumo: string | null
  capa_url: string | null
  publicado_em: string | null
}

export interface ClienteDashboard {
  id: string
  nome: string
  razao_social: string | null
  status: string
  created_at: string
  metricas: {
    atendidas: number
    emAndamento: number
    publicacoes: number
  }
  contatos: Contato[]
  clippingsRecentes: ClippingResumo[]
  releases: ReleaseResumo[]
  posts: PostResumo[]
}

async function buildDashboard(
  client: ReturnType<typeof sb>,
  cli: { id: string; nome_fantasia: string | null; razao_social: string | null; status: string; created_at: string; atendente_id: string | null; equipe_id: string | null },
): Promise<ClienteDashboard> {
  const [{ count: atendidas }, { count: emAndamento }, { count: publicacoes }, clippingsRes, releasesRes, postsRes, atendenteRes, lideresRes] =
    await Promise.all([
      client
        .from('spress_demandas')
        .select('*', { count: 'exact', head: true })
        .eq('cliente_id', cli.id)
        .not('concluida_em', 'is', null),
      client
        .from('spress_demandas')
        .select('*', { count: 'exact', head: true })
        .eq('cliente_id', cli.id)
        .is('concluida_em', null),
      client
        .from('spress_clipping')
        .select('*', { count: 'exact', head: true })
        .eq('cliente_id', cli.id),
      client
        .from('spress_clipping')
        .select('id, titulo, formato, data_publicacao, url, veiculo:spress_veiculos_imprensa!veiculo_id(nome)')
        .eq('cliente_id', cli.id)
        .order('data_publicacao', { ascending: false })
        .limit(6),
      client
        .from('spress_pautas')
        .select('id, titulo, resumo, data_envio, created_at')
        .eq('cliente_id', cli.id)
        .order('created_at', { ascending: false })
        .limit(6),
      client
        .from('spress_blog_posts')
        .select('id, titulo, slug, resumo, capa_url, publicado_em')
        .eq('cliente_id', cli.id)
        .eq('status', 'publicado')
        .order('publicado_em', { ascending: false })
        .limit(6),
      cli.atendente_id
        ? client
            .from('spress_usuarios')
            .select('id, nome, cargo, email, foto_url')
            .eq('id', cli.atendente_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      cli.equipe_id
        ? client
            .from('spress_equipe_membros')
            .select('cargo_equipe, spress_usuarios(id, nome, cargo, email, foto_url)')
            .eq('equipe_id', cli.equipe_id)
            .is('parent_id', null)
        : Promise.resolve({ data: [] }),
    ])

  const contatos: Contato[] = []

  if (atendenteRes.data) {
    const a = atendenteRes.data as { id: string; nome: string; cargo: string | null; email: string | null; foto_url: string | null }
    contatos.push({ ...a, cargo_equipe: null, tipo: 'atendente' })
  }

  for (const m of (lideresRes.data ?? []) as unknown as { cargo_equipe: string | null; spress_usuarios: { id: string; nome: string; cargo: string | null; email: string | null; foto_url: string | null } }[]) {
    if (!m.spress_usuarios) continue
    if (contatos.find(c => c.id === m.spress_usuarios.id)) continue
    contatos.push({ ...m.spress_usuarios, cargo_equipe: m.cargo_equipe, tipo: 'lider' })
  }

  const clippingsRecentes: ClippingResumo[] = (clippingsRes.data ?? []).map((c: any) => ({
    id: c.id,
    titulo: c.titulo,
    veiculo_nome: (c.veiculo as { nome: string } | null)?.nome ?? null,
    formato: c.formato,
    data_publicacao: c.data_publicacao,
    url: c.url,
  }))

  const releases: ReleaseResumo[] = (releasesRes.data ?? []).map((r: any) => ({
    id: r.id,
    titulo: r.titulo,
    resumo: r.resumo ?? null,
    data_envio: r.data_envio ?? null,
    created_at: r.created_at,
  }))

  const posts: PostResumo[] = (postsRes.data ?? []).map((p: any) => ({
    id: p.id,
    titulo: p.titulo,
    slug: p.slug,
    resumo: p.resumo ?? null,
    capa_url: p.capa_url ?? null,
    publicado_em: p.publicado_em ?? null,
  }))

  return {
    id: cli.id,
    nome: cli.nome_fantasia || cli.razao_social || 'Cliente',
    razao_social: cli.razao_social,
    status: cli.status,
    created_at: cli.created_at,
    metricas: { atendidas: atendidas ?? 0, emAndamento: emAndamento ?? 0, publicacoes: publicacoes ?? 0 },
    contatos,
    clippingsRecentes,
    releases,
    posts,
  }
}

export async function getClienteDashboard(authUserId: string): Promise<ClienteDashboard | null> {
  const client = sb()
  const { data: cli } = await client
    .from('spress_clientes')
    .select('id, nome_fantasia, razao_social, status, created_at, atendente_id, equipe_id')
    .eq('auth_user_id', authUserId)
    .maybeSingle()
  if (!cli) return null
  return buildDashboard(client, cli)
}

export async function getClienteDashboardById(clienteId: string): Promise<ClienteDashboard | null> {
  const client = sb()
  const { data: cli } = await client
    .from('spress_clientes')
    .select('id, nome_fantasia, razao_social, status, created_at, atendente_id, equipe_id')
    .eq('id', clienteId)
    .maybeSingle()
  if (!cli) return null
  return buildDashboard(client, cli)
}

export interface ClienteCadastro {
  razao_social: string
  nome_fantasia: string | null
  cnpj: string | null
  segmento: string | null
  telefone: string | null
  email: string | null
  cidade: string | null
  uf: string | null
  site_url: string | null
  cep: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
}

export async function getClienteCadastro(authUserId: string): Promise<ClienteCadastro | null> {
  const { data } = await sb()
    .from('spress_clientes')
    .select('razao_social, nome_fantasia, cnpj, segmento, telefone, email, cidade, uf, site_url, cep, logradouro, numero, complemento, bairro')
    .eq('auth_user_id', authUserId)
    .maybeSingle()
  return data ?? null
}

export async function salvarClienteCadastro(
  authUserId: string,
  dados: Partial<ClienteCadastro>,
): Promise<{ sucesso: boolean; erro?: string }> {
  const { error } = await sb()
    .from('spress_clientes')
    .update({ ...dados, updated_at: new Date().toISOString() })
    .eq('auth_user_id', authUserId)
  if (error) return { sucesso: false, erro: error.message }
  return { sucesso: true }
}

export async function criarDemandaCliente(
  authUserId: string,
  dados: { titulo: string; descricao: string; tipo: string; prioridade: string },
): Promise<{ sucesso: boolean; erro?: string }> {
  const client = sb()

  const { data: cli } = await client
    .from('spress_clientes')
    .select('id, atendente_id')
    .eq('auth_user_id', authUserId)
    .maybeSingle()

  if (!cli) return { sucesso: false, erro: 'Cliente não encontrado.' }

  // Usa o primeiro quadro disponível, ou cria uma demanda sem quadro
  const { data: quadro } = await client
    .from('spress_quadros')
    .select('id')
    .limit(1)
    .maybeSingle()

  const { data: coluna } = quadro
    ? await client
        .from('spress_colunas')
        .select('id')
        .eq('quadro_id', quadro.id)
        .order('ordem')
        .limit(1)
        .maybeSingle()
    : { data: null }

  if (!quadro || !coluna) return { sucesso: false, erro: 'Nenhum quadro de trabalho configurado. Contate o atendimento.' }

  const { error } = await client.from('spress_demandas').insert({
    quadro_id: quadro.id,
    coluna_id: coluna.id,
    titulo: dados.titulo,
    descricao: dados.descricao,
    tipo: dados.tipo,
    prioridade: dados.prioridade,
    cliente_id: cli.id,
    atendente_id: cli.atendente_id ?? null,
    origem: 'portal_cliente',
    ordem: 0,
  })

  if (error) return { sucesso: false, erro: error.message }
  return { sucesso: true }
}
