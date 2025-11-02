'use client';

import { useMemo } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';

import { truncateAddress } from '@/lib/format';

// Declarar window.ethereum para TypeScript
declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      request: (args: { method: string; params?: any[] }) => Promise<any>;
    };
  }
}

type ConnectWalletProps = {
  ensName?: string | null;
};

export default function ConnectWallet({ ensName }: ConnectWalletProps) {
  const account = useAccount();
  const { address, status } = account;
  const { disconnect } = useDisconnect();
  const { connect, connectors, error, isLoading, pendingConnector } = useConnect();

  const primaryConnector = useMemo(() => {
    const ready = connectors.find((connector) => connector.ready);
    return ready ?? connectors[0];
  }, [connectors]);

  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting' || isLoading;

  const handleConnect = async () => {
    // Verificar si MetaMask está instalado
    if (typeof window !== 'undefined' && !window.ethereum) {
      alert('MetaMask no está instalado. Por favor, instala MetaMask desde https://metamask.io/');
      window.open('https://metamask.io/download/', '_blank');
      return;
    }

    if (!primaryConnector) {
      console.error('No hay conector disponible');
      alert('No se encontró una wallet compatible. Asegúrate de tener MetaMask instalado.');
      return;
    }
    
    try {
      // FORZAR apertura de MetaMask siempre
      if (window.ethereum && window.ethereum.isMetaMask) {
        // Si hay una conexión activa, desconectar primero para forzar nueva selección
        if (isConnected) {
          disconnect();
          // Esperar un momento para que se complete la desconexión
          await new Promise(resolve => setTimeout(resolve, 300));
        }

        // Método 1: Solicitar permisos - esto SIEMPRE abre MetaMask
        try {
          await window.ethereum.request({ 
            method: 'wallet_requestPermissions',
            params: [{ eth_accounts: {} }]
          });
        } catch (permError: any) {
          // Si falla, intentar con eth_requestAccounts
          if (permError.code !== 4001) {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
          } else {
            // Usuario rechazó permisos
            return;
          }
        }

        // Método 2: Solicitar cuentas - esto también abre MetaMask si no hay permisos
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        
        // Pequeña pausa para asegurar que MetaMask se abra
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Después de que el usuario acepte en MetaMask, conectar con Wagmi
        await connect({ connector: primaryConnector });
      } else {
        // Si no es MetaMask, usar directamente el conector de Wagmi
        await connect({ connector: primaryConnector });
      }
    } catch (err: any) {
      console.error('Error al conectar:', err);
      if (err?.code === 4001) {
        // Usuario rechazó la conexión - no mostrar alerta adicional
        return;
      } else {
        alert('Error al conectar la wallet. Por favor, intenta nuevamente.');
      }
    }
  };

  const handleDisconnect = () => {
    disconnect();
  };

  return (
    <section className="card flex flex-col gap-4 animate-fade-in-up hover-lift">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-brand-600 animate-pulse"></div>
          <h2 className="text-xl font-semibold text-slate-900">1. Conecta tu wallet</h2>
        </div>
        <p className="text-sm text-slate-500">
          Usa MetaMask u otro proveedor compatible para comenzar a firmar validaciones verificables.
        </p>
      </div>

      {isConnected && address ? (
        <div className="flex flex-col gap-3 rounded-xl bg-gradient-to-br from-emerald-50 to-green-50 p-5 border border-emerald-200/50 animate-fade-in shadow-md">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-sm font-medium text-emerald-700">Wallet conectada</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold text-slate-900 bg-white/60 px-3 py-1.5 rounded-lg border border-emerald-200/50">
              {ensName ?? truncateAddress(address)}
            </span>
          </div>
          <button
            onClick={handleDisconnect}
            className="inline-flex w-fit items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all duration-300 hover:border-red-300 hover:bg-red-50 hover:text-red-700 hover:scale-105 active:scale-95 shadow-sm"
          >
            <span>Desconectar</span>
          </button>
        </div>
      ) : (
        <button
          onClick={handleConnect}
          disabled={!primaryConnector || isConnecting}
          className="group relative inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-600 via-purple-600 to-brand-600 px-8 py-4 text-sm font-semibold text-white shadow-lg transition-all duration-400 hover:shadow-xl hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:hover:scale-100 disabled:hover:shadow-lg overflow-hidden"
          style={{ backgroundSize: '200% 200%' }}
        >
          {isConnecting ? (
            <>
              <svg 
                className="animate-spin h-4 w-4" 
                fill="none" 
                viewBox="0 0 24 24"
              >
                <circle 
                  className="opacity-25" 
                  cx="12" 
                  cy="12" 
                  r="10" 
                  stroke="currentColor" 
                  strokeWidth={4}
                />
                <path 
                  className="opacity-75" 
                  fill="currentColor" 
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>{`Conectando${pendingConnector ? ` con ${pendingConnector.name}` : '…'}`}</span>
            </>
          ) : (
            <>
              <svg 
                className="w-4 h-4 transition-transform group-hover:rotate-12" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              <span>{`Conectar wallet${primaryConnector ? ` (${primaryConnector.name})` : ''}`}</span>
            </>
          )}
        </button>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          <p className="font-semibold">Error al conectar wallet:</p>
          <p>{error.message}</p>
          {error.name && <p className="text-xs mt-1">Tipo: {error.name}</p>}
        </div>
      )}

      {!primaryConnector && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 animate-fade-in">
          <p className="text-sm text-amber-700 font-semibold mb-2">
            MetaMask no está instalado
          </p>
          <p className="text-xs text-amber-600 mb-3">
            Para usar esta aplicación, necesitas instalar MetaMask.
          </p>
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-sm font-semibold transition-all duration-300 hover:scale-105 active:scale-95 shadow-md"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            <span>Instalar MetaMask</span>
          </a>
        </div>
      )}
    </section>
  );
}


