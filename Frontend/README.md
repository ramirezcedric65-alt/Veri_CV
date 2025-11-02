# 🔐 VeriCV

**Historial Verificado en Blockchain**

VeriCV es una plataforma Web3 descentralizada para verificar y certificar habilidades laborales en blockchain. Permite a usuarios crear validaciones verificables mediante firmas digitales, video autenticación con reconocimiento de voz, y almacenamiento descentralizado en IPFS.

![Next.js](https://img.shields.io/badge/Next.js-14.1.0-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-18.2.0-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2.2-3178C6?style=for-the-badge&logo=typescript)
![Wagmi](https://img.shields.io/badge/Wagmi-1.4.13-FF6B6B?style=for-the-badge)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.3.3-38B2AC?style=for-the-badge&logo=tailwind-css)

## ✨ Características Principales

- 🔗 **Conexión Multi-Wallet**: Soporte para MetaMask y wallets compatibles con EIP-1193
- 🌐 **Multi-Chain**: Integrado con Arbitrum, Scroll, Ethereum Mainnet y Sepolia
- 📹 **Autenticación por Video**: Validación de identidad mediante grabación de video y reconocimiento de voz
- 🎤 **Reconocimiento de Voz**: Validación en tiempo real de palabras habladas usando Web Speech API
- ✍️ **Firmas Digitales**: Firma de mensajes con `signMessage` para validaciones verificables
- 📦 **IPFS Integration**: Almacenamiento descentralizado de videos y metadata usando Pinata
- 📝 **Smart Contracts**: Contratos inteligentes en Solidity para verificación on-chain
- 🎨 **UI Moderna**: Interfaz con animaciones, gradientes y diseño responsive
- 💾 **Almacenamiento Local**: Historial de validaciones guardado en `localStorage`

## 🚀 Instalación y Configuración

### Requisitos Previos

- Node.js 18 o superior
- npm, pnpm o yarn
- MetaMask u otra wallet compatible instalada en el navegador

### Instalación

1. Clona el repositorio:
```bash
git clone <repository-url>
cd VeriCV/Frontend
```

2. Instala las dependencias:
```bash
npm install
```

3. Configura las variables de entorno (opcional):
Crea un archivo `.env.local` en la raíz del proyecto:
```env
NEXT_PUBLIC_PINATA_API_KEY=tu_api_key_de_pinata
NEXT_PUBLIC_PINATA_SECRET_API_KEY=tu_secret_api_key_de_pinata
```

4. Ejecuta el servidor de desarrollo:
```bash
npm run dev
```

5. Abre [http://localhost:3000](http://localhost:3000) en tu navegador

## 📖 Uso

### Flujo de Validación

1. **Conectar Wallet**
   - Haz clic en "Conectar wallet"
   - Se abrirá MetaMask automáticamente para seleccionar tu cuenta
   - Acepta la conexión en MetaMask

2. **Crear Validación**
   - Completa el formulario con:
     - **Habilidad**: La habilidad que deseas verificar (ej: "Configuración de routers")
     - **Descripción**: Detalles adicionales sobre la validación
   - Haz clic en "Firmar validación"

3. **Autenticación por Video**
   - Se abrirá un modal para grabación de video
   - Lee la palabra que aparece en pantalla
   - El sistema validará que dijiste la palabra correcta usando reconocimiento de voz
   - Si la palabra es correcta, se procederá con la firma

4. **Firmar Mensaje**
   - MetaMask solicitará tu firma para el mensaje
   - Revisa y confirma la firma

5. **Resultado**
   - Tu validación se guardará en `localStorage`
   - Verás el hash de la transacción (simulado) y enlaces al explorador de bloques

### Verificar Validaciones

- Todas tus validaciones se muestran en la sección "Historial de validaciones"
- Cada validación muestra:
  - Fecha y hora
  - Habilidad verificada
  - Descripción
  - Hash de la transacción
  - Estado de la firma

## 🏗️ Estructura del Proyecto

```
Frontend/
├── app/
│   ├── layout.tsx          # Layout principal con providers
│   ├── page.tsx            # Página principal
│   ├── globals.css         # Estilos globales y animaciones
│   └── bachend/
│       └── Prueba.sol      # Smart Contract (SkillVerification)
├── components/
│   ├── ConnectWallet.tsx   # Componente de conexión de wallet
│   ├── ValidationForm.tsx  # Formulario de validación
│   ├── ValidationList.tsx  # Lista de validaciones
│   ├── VideoAuthModal.tsx  # Modal de autenticación por video
│   ├── ChainSelector.tsx   # Selector de red blockchain
│   └── providers/
│       └── Providers.tsx  # Providers de Wagmi y React Query
├── hooks/
│   ├── useValidations.ts   # Hook para manejar validaciones locales
│   └── useContract.ts      # Hook para interactuar con smart contracts
├── lib/
│   ├── wagmiConfig.ts     # Configuración de Wagmi y chains
│   ├── contractConfig.ts   # ABI y direcciones de contratos
│   ├── ipfs.ts            # Utilidades para IPFS
│   ├── hashVideo.ts       # Hash de videos para verificación
│   └── format.ts          # Utilidades de formateo
└── types/
    └── validation.ts      # Tipos TypeScript para validaciones
```

## 🛠️ Stack Tecnológico

### Frontend
- **Next.js 14**: Framework React con App Router
- **React 18**: Biblioteca UI
- **TypeScript**: Tipado estático
- **TailwindCSS**: Framework CSS utility-first

### Web3
- **Wagmi**: Hooks de React para Ethereum
- **Viem**: Cliente TypeScript para Ethereum
- **Ethers.js**: Utilidades para firmas y verificación

### Almacenamiento
- **IPFS/Pinata**: Almacenamiento descentralizado
- **localStorage**: Almacenamiento local del navegador

### Blockchain
- **Arbitrum**: Layer 2 de Ethereum
- **Scroll**: Layer 2 zkEVM
- **Ethereum**: Mainnet y Sepolia Testnet

### Smart Contracts
- **Solidity**: Lenguaje para contratos inteligentes
- **EIP-712**: Estándar para firmas estructuradas

## 🔧 Configuración Avanzada

### Agregar Nuevas Redes Blockchain

Edita `lib/wagmiConfig.ts` y agrega nuevas chains:

```typescript
import { defineChain } from 'viem';

const nuevaRed = defineChain({
  id: 123456,
  name: 'Nueva Red',
  network: 'nueva-red',
  nativeCurrency: {
    decimals: 18,
    name: 'ETH',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc-url.com'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Explorer',
      url: 'https://explorer-url.com',
    },
  },
});
```

### Configurar Smart Contract

1. Actualiza `lib/contractConfig.ts` con:
   - ABI completo del contrato
   - Direcciones del contrato por Chain ID

2. Configura las variables de entorno si es necesario

3. Usa los hooks en `hooks/useContract.ts` para interactuar con el contrato

### Integración con IPFS

1. Obtén tus credenciales de Pinata en [pinata.cloud](https://pinata.cloud/)
2. Agrega las variables de entorno:
   ```env
   NEXT_PUBLIC_PINATA_API_KEY=tu_api_key
   NEXT_PUBLIC_PINATA_SECRET_API_KEY=tu_secret_key
   ```
3. Las funciones en `lib/ipfs.ts` están listas para usar

## 📝 Scripts Disponibles

```bash
# Desarrollo
npm run dev          # Inicia servidor de desarrollo en http://localhost:3000

# Producción
npm run build        # Construye la aplicación para producción
npm run start        # Inicia servidor de producción

# Linting
npm run lint         # Ejecuta ESLint
```

## 🎨 Personalización

### Colores y Tema

Edita `tailwind.config.ts` para personalizar:
- Colores de marca
- Fuentes
- Espaciado
- Breakpoints responsive

### Animaciones

Las animaciones personalizadas están definidas en `app/globals.css`:
- `animate-fade-in`
- `animate-slide-up`
- `animate-float`
- `animate-gradient-shift`

## 🔒 Seguridad

- Las firmas se realizan completamente en el cliente
- No se almacenan claves privadas
- Las validaciones se verifican usando `ethers.utils.verifyMessage`
- Los contratos inteligentes incluyen protección contra replay attacks (EIP-712)

## 📚 Documentación Adicional

- [Guía de Integración](./INTEGRACION_GUIA.md): Guía paso a paso para integrar smart contracts
- [Recomendaciones](./RECOMENDACIONES.md): Recomendaciones para implementación en Arbitrum y Scroll

## 🤝 Contribución

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto fue desarrollado para un hackathon. Ver el archivo `LICENSE` para más detalles.

## 🙏 Agradecimientos

- [Wagmi](https://wagmi.sh/) - Hooks de React para Ethereum
- [Viem](https://viem.sh/) - Cliente TypeScript para Ethereum
- [Pinata](https://pinata.cloud/) - Servicio de IPFS
- [MetaMask](https://metamask.io/) - Wallet de Ethereum

## 📞 Contacto

Para preguntas o sugerencias, abre un issue en el repositorio.

---

**Desarrollado con ❤️ para el ecosistema Web3**
