# 📚 Guía de Integración con Smart Contract

## 🚀 Paso a Paso para Implementar

### 1. **Configurar Direcciones del Contrato**

Edita `Frontend/lib/contractConfig.ts` y reemplaza las direcciones del contrato:

```typescript
export const contractAddresses = {
  [arbitrum.id]: '0xTU_CONTRATO_EN_ARBITRUM', // Reemplazar después de deploy
  [mainnet.id]: '0xTU_CONTRATO_EN_ETHEREUM', // Reemplazar después de deploy
  534352: '0xTU_CONTRATO_EN_SCROLL', // Scroll Mainnet
  534351: '0xTU_CONTRATO_EN_SCROLL_SEPOLIA', // Scroll Sepolia
} as const;
```

### 2. **Obtener ABI Completo del Contrato**

Después de compilar el contrato con Hardhat/Truffle, copia el ABI completo a `Frontend/lib/contractConfig.ts`:

```typescript
export const skillVerificationABI = [
  // ... ABI completo aquí
] as const;
```

### 3. **Configurar IPFS (Opcional)**

Si quieres subir videos a IPFS:

1. Crear cuenta en [Pinata](https://pinata.cloud/)
2. Obtener API Key y Secret Key
3. Crear archivo `.env.local` en `Frontend/`:

```env
NEXT_PUBLIC_PINATA_API_KEY=tu_api_key
NEXT_PUBLIC_PINATA_SECRET_KEY=tu_secret_key
```

### 4. **Usar Hooks en Componentes**

#### Ejemplo: Registrar Verificación en Blockchain

```typescript
'use client';

import { useVerifySkill } from '@/hooks/useContract';
import { uploadToIPFS } from '@/lib/ipfs';

export default function ValidationForm() {
  const { verifySkill, isLoading, isSuccess, error } = useVerifySkill();

  const handleSubmit = async (message: string, videoBlob: Blob) => {
    try {
      // 1. Subir video a IPFS (opcional)
      const ipfsHash = await uploadToIPFS(videoBlob, 'video.webm');
      
      // 2. Registrar en blockchain
      verifySkill({
        args: [
          '0xWALLET_VERIFICADA', // address verifiedWallet
          'Habilidad verificada', // string skill
          message, // string details
          ipfsHash, // string ipfsHash (o '' si no usas IPFS)
        ],
      });
    } catch (err) {
      console.error('Error:', err);
    }
  };

  return (
    <div>
      <button onClick={() => handleSubmit('Mensaje', videoBlob)} disabled={isLoading}>
        {isLoading ? 'Enviando...' : 'Verificar en Blockchain'}
      </button>
      
      {isSuccess && <p>✓ Verificación registrada en blockchain!</p>}
      {error && <p>Error: {error.message}</p>}
    </div>
  );
}
```

#### Ejemplo: Leer Verificaciones desde Blockchain

```typescript
'use client';

import { useSkillVerification } from '@/hooks/useContract';
import { useAccount } from 'wagmi';

export default function BlockchainValidations() {
  const { address } = useAccount();
  const { useGetVerifications, useGetWalletStats } = useSkillVerification();
  
  const { data: verificationIds, isLoading } = useGetVerifications(address);
  const { data: stats } = useGetWalletStats(address);

  if (isLoading) return <p>Cargando...</p>;

  return (
    <div>
      <h2>Estadísticas</h2>
      <p>Total: {stats?.totalVerifications}</p>
      <p>Activas: {stats?.activeVerifications}</p>
      
      <h2>Verificaciones</h2>
      {verificationIds?.map((id) => (
        <VerificationCard key={id.toString()} verificationId={id} />
      ))}
    </div>
  );
}
```

#### Ejemplo: Revocar Verificación

```typescript
'use client';

import { useRevokeVerification } from '@/hooks/useContract';

export default function RevokeButton({ verificationId }: { verificationId: bigint }) {
  const { revokeVerification, isLoading, isSuccess } = useRevokeVerification();

  return (
    <button
      onClick={() => revokeVerification({ args: [verificationId] })}
      disabled={isLoading}
    >
      {isLoading ? 'Revocando...' : 'Revocar Verificación'}
    </button>
  );
}
```

### 5. **Agregar Selector de Red a la UI**

Agrega el componente `ChainSelector` a tu página:

```typescript
import ChainSelector from '@/components/ChainSelector';

export default function HomePage() {
  return (
    <div>
      <ChainSelector />
      {/* ... resto de tu UI */}
    </div>
  );
}
```

### 6. **Integrar IPFS con VideoAuthModal**

Modifica `Frontend/components/VideoAuthModal.tsx`:

```typescript
import { uploadToIPFS } from '@/lib/ipfs';

// En handleConfirm:
const handleConfirm = async () => {
  if (recordedBlob && videoHash) {
    try {
      // Subir video a IPFS
      const ipfsHash = await uploadToIPFS(recordedBlob, 'video-selfie.webm');
      
      // Pasar ipfsHash al callback
      onConfirm({
        videoBlob: recordedBlob,
        videoHash,
        word,
        ipfsHash, // Agregar IPFS hash
      });
    } catch (err) {
      setError('Error al subir video a IPFS');
    }
  }
};
```

### 7. **Actualizar ValidationForm para usar Blockchain**

Modifica `Frontend/components/ValidationForm.tsx`:

```typescript
import { useVerifySkill } from '@/hooks/useContract';
import { useAccount } from 'wagmi';

export default function ValidationForm() {
  const { address, isConnected } = useAccount();
  const { verifySkill, isLoading: isVerifying, isSuccess: isVerifiedOnChain } = useVerifySkill();

  const handleVideoConfirm = async (videoData: {
    videoBlob: Blob;
    videoHash: string;
    word: string;
    ipfsHash?: string;
  }) => {
    if (!isConnected || !address) {
      setStatus('error');
      setStatusMessage('Debes conectar tu wallet primero.');
      return;
    }

    try {
      // Registrar en blockchain usando el contrato
      verifySkill({
        args: [
          address, // verifiedWallet (tu propia wallet)
          `Validación con video-selfie`, // skill
          message, // details
          videoData.ipfsHash || '', // ipfsHash
        ],
      });

      // Esperar a que se complete la transacción
      // useWaitForTransaction manejará esto automáticamente
      
    } catch (err: any) {
      setStatus('error');
      setStatusMessage(`Error: ${err.message}`);
    }
  };

  // ... resto del componente
}
```

## 🔍 Verificación de Implementación

### Checklist:

- [ ] Contrato desplegado en Arbitrum y/o Scroll
- [ ] Direcciones del contrato actualizadas en `contractConfig.ts`
- [ ] ABI completo del contrato agregado
- [ ] IPFS configurado (si se usa)
- [ ] Componente `ChainSelector` agregado a la UI
- [ ] Hooks `useContract` importados en componentes
- [ ] Funciones `verifySkill` y `revokeVerification` implementadas
- [ ] Lectura de verificaciones desde blockchain implementada

## 🐛 Solución de Problemas

### Error: "Contract address not found"
- Verifica que la red actual esté en `contractAddresses`
- Asegúrate de que el contrato esté desplegado en esa red

### Error: "Function not found"
- Verifica que el ABI esté completo y correcto
- Asegúrate de que el nombre de la función coincida exactamente

### Error: "Insufficient funds"
- Asegúrate de tener suficiente ETH en Arbitrum/Scroll para gas fees
- Los L2s tienen costos muy bajos, pero aún necesitas ETH

### Error: IPFS upload fails
- Verifica que las API keys estén correctas en `.env.local`
- Verifica que Pinata esté funcionando
- Considera usar un gateway alternativo

## 📊 Próximos Pasos

1. **Desplegar contrato** en Arbitrum y Scroll
2. **Actualizar direcciones** en `contractConfig.ts`
3. **Integrar en UI** usando los hooks creados
4. **Probar end-to-end** el flujo completo
5. **Optimizar gas costs** si es necesario

