import { configureChains, createConfig } from 'wagmi';
import { arbitrum, mainnet, sepolia } from 'wagmi/chains';
import { InjectedConnector } from 'wagmi/connectors/injected';
import { publicProvider } from 'wagmi/providers/public';
import { defineChain } from 'viem';

// Configuración de Scroll Mainnet
const scroll = defineChain({
  id: 534352,
  name: 'Scroll',
  network: 'scroll',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.scroll.io'],
      webSocket: ['wss://wss-rpc.scroll.io'],
    },
    public: {
      http: ['https://rpc.scroll.io'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Scrollscan',
      url: 'https://scrollscan.com',
    },
  },
});

// Configuración de Scroll Sepolia Testnet
const scrollSepolia = defineChain({
  id: 534351,
  name: 'Scroll Sepolia',
  network: 'scroll-sepolia',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://sepolia-rpc.scroll.io'],
      webSocket: ['wss://wss-sepolia-rpc.scroll.io'],
    },
    public: {
      http: ['https://sepolia-rpc.scroll.io'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Scrollscan Sepolia',
      url: 'https://sepolia.scrollscan.com',
    },
  },
  testnet: true,
});

export const { chains, publicClient, webSocketPublicClient } = configureChains(
  [arbitrum, scroll, mainnet, sepolia, scrollSepolia],
  [publicProvider()],
);

export const wagmiConfig = createConfig({
  autoConnect: false, // No conectar automáticamente al cargar
  connectors: [
    new InjectedConnector({
      chains,
      options: {
        shimDisconnect: true,
        name: 'MetaMask', // Especificar nombre para mejor detección
      },
    }),
  ],
  publicClient,
  webSocketPublicClient,
});


