'use client';

import ConnectWallet from '@/components/ConnectWallet';
import ValidationForm from '@/components/ValidationForm';
import ValidationList from '@/components/ValidationList';
import { useValidations } from '@/hooks/useValidations';
import { useAccount, useEnsName } from 'wagmi';

export default function HomePage() {
  const { address } = useAccount();
  const { data: ensName } = useEnsName({
    address,
    enabled: Boolean(address),
    chainId: 1,
  });
  const { validations, addValidation, hasDuplicate, isHydrated } = useValidations();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-12 lg:gap-8 lg:py-16 relative overflow-hidden">
      {/* Fondo animado con múltiples capas */}
      <div className="fixed inset-0 bg-gradient-to-br from-indigo-100 via-purple-100/70 to-pink-100/50 -z-10 animate-fade-in" />
      <div className="fixed inset-0 bg-gradient-to-t from-slate-200/60 via-transparent to-transparent -z-10" />
      <div className="fixed inset-0 bg-gradient-to-bl from-blue-100/30 via-transparent to-purple-100/30 -z-10 animate-gradient-shift" style={{ backgroundSize: '200% 200%', animation: 'gradient-shift 8s ease infinite' }} />
      
      {/* Partículas decorativas flotantes mejoradas */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="particle absolute rounded-full opacity-30 animate-float"
            style={{
              left: `${5 + i * 8}%`,
              top: `${10 + (i % 4) * 25}%`,
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${15 + (i % 5) * 5}s`,
              width: `${3 + i % 4}px`,
              height: `${3 + i % 4}px`,
              background: i % 3 === 0 ? 'rgba(67, 56, 202, 0.4)' : i % 3 === 1 ? 'rgba(139, 92, 246, 0.4)' : 'rgba(236, 72, 153, 0.4)',
              boxShadow: `0 0 ${5 + i % 3}px ${i % 3 === 0 ? 'rgba(67, 56, 202, 0.6)' : i % 3 === 1 ? 'rgba(139, 92, 246, 0.6)' : 'rgba(236, 72, 153, 0.6)'}`,
            }}
          />
        ))}
      </div>
      <header className="flex flex-col items-center gap-6 text-center animate-fade-in-up relative">
        <span className="badge-glow inline-flex items-center gap-2 rounded-full border-2 border-brand-300/60 bg-gradient-to-r from-brand-100 via-purple-100 to-pink-100 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-brand-800 shadow-lg backdrop-blur-md hover:shadow-xl hover:scale-105 transition-all duration-300 animate-bounce-in">
          <div className="h-2 w-2 rounded-full bg-brand-600 animate-pulse shadow-lg shadow-brand-600/50"></div>
          <span className="font-extrabold">Hackathon · VeriCV</span>
          <div className="h-2 w-2 rounded-full bg-purple-600 animate-pulse shadow-lg shadow-purple-600/50" style={{ animationDelay: '0.5s' }}></div>
        </span>
        <div className="space-y-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl animate-fade-in relative inline-block">
            <span className="bg-gradient-to-r from-brand-600 via-purple-600 to-pink-600 bg-clip-text text-transparent hover:scale-105 transition-transform duration-300 inline-block cursor-default" style={{ textShadow: 'none', filter: 'none', WebkitTextFillColor: 'transparent', WebkitBackgroundClip: 'text' }}>VeriCV</span>
            <span className="block text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-700 mt-2 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              — Historial verificado en blockchain
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-700 sm:text-lg leading-relaxed font-medium animate-fade-in-up hover:text-slate-800 transition-colors duration-300" style={{ animationDelay: '0.3s' }}>
            Conecta tu wallet, firma validaciones laborales y comparte enlaces verificables en segundos. 
            <span className="block mt-2 text-brand-600 font-semibold hover:text-brand-700 transition-colors duration-300">Referencias y pruebas de colaboración en proyectos Web3.</span>
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-6 lg:gap-8">
        <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          <ConnectWallet ensName={ensName} />
        </div>

        <div className="animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
          <ValidationForm
            ensName={ensName}
            onValidationCreated={addValidation}
            hasDuplicate={(message) => hasDuplicate(message, address)}
          />
        </div>

        <div className="animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
          {isHydrated ? (
            <ValidationList validations={validations} />
          ) : (
            <section className="card flex items-center justify-center py-8">
              <div className="flex flex-col items-center gap-3">
                <svg className="animate-spin h-8 w-8 text-brand-600" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="text-sm text-slate-500 font-medium">Cargando historial guardado…</p>
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}


