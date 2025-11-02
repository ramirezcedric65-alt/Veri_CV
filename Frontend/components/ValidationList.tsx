'use client';

import { useCallback, useState } from 'react';
import { ethers } from 'ethers';

import { formatDate, truncateAddress } from '@/lib/format';
import type { ValidationRecord } from '@/types/validation';

type ValidationListProps = {
  validations: ValidationRecord[];
};

type VerificationStatus = 'idle' | 'checking' | 'valid' | 'invalid' | 'error';

export default function ValidationList({ validations }: ValidationListProps) {
  const [verifications, setVerifications] = useState<Record<string, VerificationStatus>>({});

  const verifySignature = useCallback(async (validation: ValidationRecord) => {
    setVerifications((current) => ({ ...current, [validation.signature]: 'checking' }));

    try {
      const recoveredAddress = ethers.utils.verifyMessage(validation.message, validation.signature);
      const isValid = recoveredAddress.toLowerCase() === validation.address.toLowerCase();

      setVerifications((current) => ({
        ...current,
        [validation.signature]: isValid ? 'valid' : 'invalid',
      }));
    } catch (error) {
      console.error('Error al verificar la firma', error);
      setVerifications((current) => ({ ...current, [validation.signature]: 'error' }));
    }
  }, []);

  if (!validations.length) {
    return (
      <section className="card flex flex-col gap-4 animate-fade-in-up hover-lift">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-brand-600 animate-pulse"></div>
            <h2 className="text-xl font-semibold text-slate-900">3. Historial de validaciones</h2>
          </div>
          <p className="text-sm text-slate-500">
            Aún no tienes validaciones guardadas. Firma un mensaje para construir tu reputación verificable.
          </p>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="text-center space-y-3">
            <svg className="w-16 h-16 mx-auto text-slate-300 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-sm text-slate-400">No hay validaciones aún</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="card flex flex-col gap-6 animate-fade-in-up hover-lift">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-brand-600 animate-pulse"></div>
          <h2 className="text-xl font-semibold text-slate-900">3. Historial de validaciones</h2>
        </div>
        <p className="text-sm text-slate-500">
          Estas validaciones están almacenadas localmente. Cada una incluye el hash del mensaje, la firma y un hash de transacción simulado.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {validations.map((validation, index) => {
          const status = verifications[validation.signature] ?? 'idle';
          const explorerUrl = `https://arbiscan.io/tx/${validation.txHash}`;

          return (
            <article
              key={`${validation.signature}-${validation.timestamp}`}
              className="group flex flex-col gap-4 rounded-xl border-2 border-slate-200 bg-gradient-to-br from-white to-slate-50/50 p-6 shadow-md transition-all duration-300 hover:border-brand-300 hover:shadow-xl hover:scale-[1.01] animate-fade-in-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <header className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                    ✅ Validación firmada
                  </span>
                </div>
                <span className="text-sm text-slate-600 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Por {validation.ens ?? truncateAddress(validation.address)} · {formatDate(validation.timestamp)}
                </span>
              </header>

              <div className="rounded-lg bg-slate-50/80 p-4 border border-slate-100">
                <p className="text-base leading-relaxed text-slate-800 italic">
                  &ldquo;{validation.message.includes('\n\n') ? validation.message.split('\n\n')[1] : validation.message}&rdquo;
                </p>
              </div>

              <dl className="grid gap-3 text-xs text-slate-500 sm:grid-cols-2">
                <div className="flex flex-col gap-1 rounded-lg bg-slate-100/50 p-3 border border-slate-200">
                  <dt className="font-semibold text-slate-600 mb-1">Hash del mensaje</dt>
                  <dd className="break-all font-mono text-[11px] text-slate-700">{validation.hash}</dd>
                </div>
                <div className="flex flex-col gap-1 rounded-lg bg-slate-100/50 p-3 border border-slate-200">
                  <dt className="font-semibold text-slate-600 mb-1">Firma</dt>
                  <dd className="break-all font-mono text-[11px] text-slate-700">{validation.signature}</dd>
                </div>
                <div className="flex flex-col gap-1 rounded-lg bg-slate-100/50 p-3 border border-slate-200 sm:col-span-2">
                  <dt className="font-semibold text-slate-600 mb-1">Hash de transacción (simulado)</dt>
                  <dd className="break-all font-mono text-[11px] text-slate-700">{validation.txHash}</dd>
                </div>
              </dl>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
                <a
                  href={explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group/link inline-flex items-center gap-2 text-sm font-semibold text-brand-600 transition-all duration-300 hover:text-brand-700 hover:gap-3"
                >
                  <span>Ver en Arbiscan (simulado)</span>
                  <span aria-hidden className="text-xs transition-transform group-hover/link:translate-x-1">↗</span>
                </a>

                <button
                  onClick={() => verifySignature(validation)}
                  disabled={status === 'checking'}
                  className={`group inline-flex items-center justify-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    status === 'valid'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:shadow-md'
                      : status === 'invalid'
                      ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 hover:shadow-md'
                      : status === 'checking'
                      ? 'border-brand-200 bg-brand-50 text-brand-600 cursor-wait'
                      : 'border-brand-200 bg-white text-brand-600 hover:border-brand-300 hover:bg-brand-50 hover:shadow-md'
                  } hover:scale-105 active:scale-95 disabled:hover:scale-100`}
                >
                  {status === 'checking' && (
                    <>
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Verificando…</span>
                    </>
                  )}
                  {status === 'idle' && (
                    <>
                      <svg className="w-4 h-4 transition-transform group-hover:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Verificar firma</span>
                    </>
                  )}
                  {status === 'valid' && (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Firma válida ✅</span>
                    </>
                  )}
                  {status === 'invalid' && (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Firma inválida ⚠️</span>
                    </>
                  )}
                  {status === 'error' && (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Error al verificar</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}


