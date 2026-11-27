'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getBrowserSupabase } from '@/lib/supabase-browser'
import { getSimulatedRole, getSimulatedClienteId, setSimulatedRole, setSimulatedClienteId } from '@/app/sistema/lib/simulador'

export function ClienteNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [isSimulating, setIsSimulating] = useState(false)

  useEffect(() => {
    setIsSimulating(getSimulatedRole() === 'cliente' && !!getSimulatedClienteId())
  }, [])

  async function handleLogout() {
    await getBrowserSupabase().auth.signOut()
    router.push('/login')
  }

  function handleVoltarSistema() {
    setSimulatedRole(null)
    setSimulatedClienteId(null)
    window.location.href = '/sistema'
  }

  const isSubPage = pathname !== '/cliente'

  return (
    <>
      {isSimulating && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-700/40 px-6 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Visualizando como cliente (modo simulação)
          </div>
          <button
            onClick={handleVoltarSistema}
            className="text-xs text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-300 font-medium flex items-center gap-1 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Voltar ao Sistema
          </button>
        </div>
      )}

      <nav className="border-b border-gray-100 dark:border-white/5 bg-white dark:bg-[#111]">
        <div className="max-w-5xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center">
            {isSubPage && (
              <Link
                href="/cliente"
                className="flex items-center gap-1.5 mr-4 text-sm text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors py-4"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Voltar
              </Link>
            )}
            <Link
              href="/cliente"
              className={`px-1 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                !isSubPage
                  ? 'border-gold text-gold'
                  : 'border-transparent text-gray-400 dark:text-gray-500'
              }`}
            >
              Dashboard
            </Link>
          </div>

          {!isSimulating && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-xs text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors py-1.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
              Sair
            </button>
          )}
        </div>
      </nav>
    </>
  )
}
