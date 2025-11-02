'use client';

import { FormEvent, useMemo, useState } from 'react';
import { ethers } from 'ethers';
import { useAccount, useSignMessage } from 'wagmi';

import type { ValidationRecord } from '@/types/validation';
import VideoAuthModal from '@/components/VideoAuthModal';

type ValidationFormProps = {
  onValidationCreated: (validation: ValidationRecord) => void;
  hasDuplicate: (message: string) => boolean;
  ensName?: string | null;
};

function createFakeTxHash() {
  const prefix = 'abc123';
  const remainingLength = 64 - prefix.length;

  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const buffer = new Uint8Array(remainingLength / 2);
    window.crypto.getRandomValues(buffer);
    const randomPart = Array.from(buffer)
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('');
    return `0x${prefix}${randomPart}`;
  }

  const fallback = Array.from({ length: remainingLength }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `0x${prefix}${fallback}`;
}

export default function ValidationForm({ onValidationCreated, hasDuplicate, ensName }: ValidationFormProps) {
  const { address, isConnected } = useAccount();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [pendingVideoData, setPendingVideoData] = useState<{
    videoBlob: Blob;
    videoHash: string;
    word: string;
  } | null>(null);

  const { signMessageAsync, isLoading } = useSignMessage();

  const isDisabled = useMemo(() => {
    if (!isConnected) return true;
    return message.trim().length === 0 || isLoading;
  }, [isConnected, isLoading, message]);

  const resetStatus = () => {
    setStatus('idle');
    setStatusMessage('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetStatus();

    if (!isConnected || !address) {
      setStatus('error');
      setStatusMessage('Debes conectar tu wallet antes de firmar.');
      return;
    }

    if (!message.trim()) {
      setStatus('error');
      setStatusMessage('Escribe un mensaje de validación antes de firmar.');
      return;
    }

    if (hasDuplicate(message)) {
      setStatus('error');
      setStatusMessage('Ya has firmado este mensaje con tu wallet.');
      return;
    }

    // Abrir modal de video antes de firmar
    setIsVideoModalOpen(true);
  };

  const handleVideoConfirm = async (videoData: { videoBlob: Blob; videoHash: string; word: string }) => {
    setPendingVideoData(videoData);
    setIsVideoModalOpen(false);

    if (!isConnected || !address) {
      setStatus('error');
      setStatusMessage('Debes conectar tu wallet antes de firmar.');
      return;
    }

    if (!message.trim()) {
      setStatus('error');
      setStatusMessage('Escribe un mensaje de validación antes de firmar.');
      return;
    }

    try {
      // Construir mensaje con hash del video
      const messageWithVideoHash = `VeriCV Validación:\nHash del video: ${videoData.videoHash}\nPalabra: ${videoData.word}\n\n${message.trim()}`;

      const signature = await signMessageAsync({ message: messageWithVideoHash });
      const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(messageWithVideoHash));

      const newValidation: ValidationRecord = {
        message: messageWithVideoHash, // Guardar el mensaje completo que se firmó para verificación correcta
        hash,
        signature,
        address,
        ens: ensName ?? null,
        timestamp: Date.now(),
        txHash: createFakeTxHash(),
        videoHash: videoData.videoHash,
        word: videoData.word,
      };

      // Guardar opcionalmente en localStorage (solo en cliente)
      if (typeof window !== 'undefined') {
        try {
          const validationKey = `vericv_validation_${address}_${Date.now()}`;
          const validationData = {
            ...newValidation,
            videoHash: videoData.videoHash,
            word: videoData.word,
            signature,
          };
          window.localStorage.setItem(validationKey, JSON.stringify(validationData));
        } catch (storageError) {
          console.warn('Error al guardar en localStorage:', storageError);
        }
      }

      onValidationCreated(newValidation);
      setStatus('success');
      setStatusMessage('¡Validación firmada y guardada localmente!');
      setMessage('');
      setPendingVideoData(null);
    } catch (error) {
      console.error('Error al firmar el mensaje', error);
      setStatus('error');
      setStatusMessage(
        error instanceof Error ? error.message : 'No se pudo firmar el mensaje. Intenta nuevamente.',
      );
      setPendingVideoData(null);
    }
  };

  const handleVideoModalClose = () => {
    setIsVideoModalOpen(false);
    // No hacer nada si cancelan el modal
  };

  return (
    <section className="card flex flex-col gap-5 animate-fade-in-up hover-lift">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-brand-600 animate-pulse"></div>
          <h2 className="text-xl font-semibold text-slate-900">2. Firma una validación</h2>
        </div>
        <p className="text-sm text-slate-500">
          Describe la colaboración o reconocimiento. El mensaje se firmará con tu wallet para crear una prueba verificable.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <label className="flex flex-col gap-2 text-sm text-slate-600">
          <span className="font-medium">Mensaje de validación</span>
          <textarea
            value={message}
            onChange={(event) => {
              if (status !== 'idle') resetStatus();
              setMessage(event.target.value);
            }}
            placeholder="Ejemplo: Confirmo que Cedric trabajó conmigo en VeriCV (Frontend)"
            className="min-h-[160px] w-full rounded-xl border-2 border-slate-200 bg-white/90 backdrop-blur-sm px-4 py-3 text-base text-slate-900 shadow-sm transition-all duration-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:shadow-md disabled:opacity-50 disabled:cursor-not-allowed resize-none"
            disabled={!isConnected || isLoading}
          />
          {message.length > 0 && (
            <span className="text-xs text-slate-400 text-right">
              {message.length} caracteres
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={isDisabled}
          className="group relative inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-600 via-purple-600 to-brand-600 px-8 py-4 text-sm font-semibold text-white shadow-lg transition-all duration-400 hover:shadow-xl hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:hover:scale-100 disabled:hover:shadow-lg overflow-hidden"
          style={{ backgroundSize: '200% 200%' }}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Firmando mensaje…</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 transition-transform group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              <span>Firmar y guardar validación</span>
            </>
          )}
        </button>
      </form>

      {!isConnected && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 animate-fade-in">
          <svg className="w-5 h-5 text-amber-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-sm text-amber-700">
            Conecta tu wallet para habilitar la firma de mensajes.
          </p>
        </div>
      )}

      {status !== 'idle' && (
        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm animate-fade-in shadow-md ${
            status === 'success'
              ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700'
              : 'border-red-200 bg-gradient-to-r from-red-50 to-rose-50 text-red-600'
          }`}
        >
          {status === 'success' ? (
            <svg className="w-5 h-5 flex-shrink-0 animate-bounce-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
          <p className="font-medium">{statusMessage}</p>
        </div>
      )}

      <p className="text-xs text-slate-400">
        Las validaciones se guardan únicamente en este dispositivo mediante localStorage. Puedes exportarlas copiando la información de la lista.
      </p>

      <VideoAuthModal
        isOpen={isVideoModalOpen}
        onClose={handleVideoModalClose}
        onConfirm={handleVideoConfirm}
      />
    </section>
  );
}

