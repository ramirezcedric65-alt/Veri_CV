'use client';

import { useNetwork, useSwitchNetwork } from 'wagmi';
import { arbitrum } from 'wagmi/chains';

// Configuración de Scroll (igual que en wagmiConfig.ts)
const scrollChainId = 534352;
const scrollSepoliaChainId = 534351;

const chains = [
  { id: arbitrum.id, name: 'Arbitrum', icon: '🔷' },
  { id: scrollChainId, name: 'Scroll', icon: '📜' },
  { id: 1, name: 'Ethereum', icon: '💎' },
  { id: scrollSepoliaChainId, name: 'Scroll Sepolia', icon: '🧪' },
];

export default function ChainSelector() {
  const { chain } = useNetwork();
  const { switchNetwork, isLoading, error } = useSwitchNetwork();

  const currentChain = chains.find((c) => c.id === chain?.id);
  const supportedChains = chains.filter((c) => switchNetwork && switchNetwork(c.id));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-600">Red actual:</span>
        {currentChain ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">
            <span>{currentChain.icon}</span>
            <span>{currentChain.name}</span>
          </span>
        ) : (
          <span className="text-xs text-amber-600">Red no soportada</span>
        )}
      </div>

      {!currentChain && switchNetwork && (
        <div className="flex flex-wrap gap-2">
          <p className="text-xs text-slate-500 w-full">Cambiar a una red soportada:</p>
          {supportedChains.map((chainOption) => (
            <button
              key={chainOption.id}
              onClick={() => switchNetwork(chainOption.id)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-brand-50 to-purple-50 border border-brand-200 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 hover:border-brand-300 transition-all duration-300 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{chainOption.icon}</span>
              <span>{chainOption.name}</span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
          Error al cambiar de red: {error.message}
        </div>
      )}

      {!switchNetwork && (
        <p className="text-xs text-amber-600">
          Tu wallet no soporta cambio de red. Cambia manualmente en MetaMask.
        </p>
      )}
    </div>
  );
}

