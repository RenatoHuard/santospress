'use client'

import { useState, useEffect, useRef } from 'react'
import { ROLES_SIMULAVEIS, getSimulatedRole, setSimulatedRole, setSimulatedClienteId } from '../lib/simulador'
import { getClientes } from '../actions/clientes'

type ClienteItem = { id: string; razao_social: string; nome_fantasia: string }

export function SimularPerfilDropdown() {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState<string | null>(null)
  const [pickingCliente, setPickingCliente] = useState(false)
  const [clientes, setClientes] = useState<ClienteItem[]>([])
  const [busca, setBusca] = useState('')
  const [loadingClientes, setLoadingClientes] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buscaRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setCurrent(getSimulatedRole())
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
        setPickingCliente(false)
        setBusca('')
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function switchRole(key: string) {
    if (key === 'cliente') {
      setPickingCliente(true)
      setBusca('')
      if (clientes.length === 0) {
        setLoadingClientes(true)
        getClientes().then(data => {
          setClientes(data as ClienteItem[])
          setLoadingClientes(false)
          setTimeout(() => buscaRef.current?.focus(), 50)
        })
      } else {
        setTimeout(() => buscaRef.current?.focus(), 50)
      }
      return
    }
    setSimulatedRole(key === 'admin' ? null : key)
    setSimulatedClienteId(null)
    setOpen(false)
    window.location.href = '/sistema'
  }

  function entrarComoCliente(c: ClienteItem) {
    setSimulatedRole('cliente')
    setSimulatedClienteId(c.id)
    setOpen(false)
    setPickingCliente(false)
    window.location.href = '/cliente'
  }

  const activeKey = current ?? 'admin'
  const activeRole = ROLES_SIMULAVEIS.find(r => r.key === activeKey)!
  const isSimulating = !!current

  const clientesFiltrados = busca.trim()
    ? clientes.filter(c =>
        (c.nome_fantasia || c.razao_social).toLowerCase().includes(busca.toLowerCase()) ||
        c.razao_social.toLowerCase().includes(busca.toLowerCase())
      )
    : clientes

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => { setOpen(o => !o); setPickingCliente(false); setBusca('') }}
        title="Alternar visualização de perfil"
        className={`flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 transition-colors ${
          isSimulating
            ? 'border-amber-400/60 text-amber-500 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30'
            : 'border-gray-200 dark:border-white/8 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-300'
        }`}
      >
        {isSimulating && (
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
        )}
        <span className="hidden sm:inline">
          {isSimulating ? `👁 ${activeRole.label}` : 'Alternar user'}
        </span>
        <span className="sm:hidden">
          {isSimulating ? `👁 ${activeRole.label}` : '👁'}
        </span>
        <svg className="w-3 h-3 opacity-50 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 bg-white dark:bg-[#1a1a1a] border border-gray-100 dark:border-white/8 rounded-xl shadow-lg z-50 overflow-hidden"
          style={{ width: pickingCliente ? '240px' : '192px' }}>

          {!pickingCliente ? (
            <div className="py-1.5">
              <p className="text-[10px] uppercase tracking-widest text-gray-400 dark:text-gray-600 px-3 pt-1.5 pb-2">
                Simular perfil
              </p>
              {ROLES_SIMULAVEIS.map(r => {
                const isActive = activeKey === r.key
                return (
                  <button
                    key={r.key}
                    onClick={() => switchRole(r.key)}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 transition-colors hover:bg-gray-50 dark:hover:bg-white/5 ${
                      isActive ? 'font-semibold' : ''
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-gold' : 'bg-transparent'}`} />
                    <span className={r.cor}>{r.label}</span>
                    {r.key === 'admin' && (
                      <span className="ml-auto text-[10px] text-gray-400 dark:text-gray-600">real</span>
                    )}
                    {r.key === 'cliente' && (
                      <svg className="ml-auto w-3 h-3 text-gray-300 dark:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col" style={{ maxHeight: '320px' }}>
              {/* Header */}
              <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100 dark:border-white/5">
                <button
                  onClick={() => { setPickingCliente(false); setBusca('') }}
                  className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <span className="text-[10px] uppercase tracking-widest text-gray-400 dark:text-gray-600 flex-1">
                  Escolher cliente
                </span>
              </div>

              {/* Busca */}
              <div className="px-2 py-1.5 border-b border-gray-100 dark:border-white/5">
                <input
                  ref={buscaRef}
                  value={busca}
                  onChange={e => setBusca(e.target.value)}
                  placeholder="Buscar cliente..."
                  className="w-full text-xs bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/8 rounded-lg px-2.5 py-1.5 outline-none focus:border-gold/50 placeholder-gray-400 dark:placeholder-gray-600 text-gray-700 dark:text-gray-300"
                />
              </div>

              {/* Lista */}
              <div className="overflow-y-auto flex-1" style={{ minHeight: '80px' }}>
                {loadingClientes ? (
                  <div className="flex justify-center py-6">
                    <span className="w-4 h-4 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : clientesFiltrados.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">Nenhum cliente encontrado</p>
                ) : (
                  clientesFiltrados.map(c => (
                    <button
                      key={c.id}
                      onClick={() => entrarComoCliente(c)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                    >
                      <p className="text-gray-800 dark:text-gray-200 truncate font-medium">
                        {c.nome_fantasia || c.razao_social}
                      </p>
                      {c.nome_fantasia && c.nome_fantasia !== c.razao_social && (
                        <p className="text-gray-400 truncate">{c.razao_social}</p>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
