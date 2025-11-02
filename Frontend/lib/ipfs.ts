/**
 * Integración con IPFS usando Pinata
 * 
 * Pasos para configurar:
 * 1. Crear cuenta en https://pinata.cloud/
 * 2. Obtener API Key y Secret Key
 * 3. Configurar variables de entorno:
 *    NEXT_PUBLIC_PINATA_API_KEY=tu_api_key
 *    NEXT_PUBLIC_PINATA_SECRET_KEY=tu_secret_key
 */

/**
 * Subir un blob (video, imagen, etc.) a IPFS usando Pinata
 */
export async function uploadToIPFS(blob: Blob, fileName?: string): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_PINATA_API_KEY;
  const secretKey = process.env.NEXT_PUBLIC_PINATA_SECRET_KEY;

  if (!apiKey || !secretKey) {
    throw new Error('Pinata API keys no configuradas. Configura NEXT_PUBLIC_PINATA_API_KEY y NEXT_PUBLIC_PINATA_SECRET_KEY en .env.local');
  }

  // Crear FormData
  const formData = new FormData();
  formData.append('file', blob, fileName || 'video.webm');

  // Metadata opcional
  const metadata = JSON.stringify({
    name: fileName || 'VeriCV Video',
    keyvalues: {
      app: 'VeriCV',
      type: 'video-selfie',
      timestamp: Date.now().toString(),
    },
  });
  formData.append('pinataMetadata', metadata);

  // Opciones de pinning
  const pinataOptions = JSON.stringify({
    cidVersion: 1,
    wrapWithDirectory: false,
  });
  formData.append('pinataOptions', pinataOptions);

  try {
    const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        pinata_api_key: apiKey,
        pinata_secret_api_key: secretKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Error al subir a IPFS: ${error}`);
    }

    const data = await response.json();
    return `ipfs://${data.IpfsHash}`;
  } catch (error) {
    console.error('Error al subir a IPFS:', error);
    throw error;
  }
}

/**
 * Subir JSON metadata a IPFS
 */
export async function uploadMetadataToIPFS(metadata: {
  message: string;
  videoHash: string;
  word: string;
  timestamp: number;
  address: string;
}): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_PINATA_API_KEY;
  const secretKey = process.env.NEXT_PUBLIC_PINATA_SECRET_KEY;

  if (!apiKey || !secretKey) {
    throw new Error('Pinata API keys no configuradas');
  }

  const jsonContent = JSON.stringify(metadata);

  try {
    const response = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        pinata_api_key: apiKey,
        pinata_secret_api_key: secretKey,
      },
      body: JSON.stringify({
        pinataContent: metadata,
        pinataMetadata: {
          name: `vericv-${metadata.address}-${metadata.timestamp}`,
          keyvalues: {
            app: 'VeriCV',
            type: 'validation',
          },
        },
        pinataOptions: {
          cidVersion: 1,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Error al subir metadata a IPFS: ${error}`);
    }

    const data = await response.json();
    return `ipfs://${data.IpfsHash}`;
  } catch (error) {
    console.error('Error al subir metadata a IPFS:', error);
    throw error;
  }
}

/**
 * Obtener URL pública de IPFS
 * Puedes usar diferentes gateways:
 * - https://ipfs.io/ipfs/{hash}
 * - https://gateway.pinata.cloud/ipfs/{hash}
 * - https://{hash}.ipfs.w3s.link
 */
export function getIPFSUrl(ipfsHash: string): string {
  // Remover prefijo ipfs:// si existe
  const hash = ipfsHash.replace('ipfs://', '');
  
  // Usar Pinata gateway para mejor rendimiento
  return `https://gateway.pinata.cloud/ipfs/${hash}`;
  
  // Alternativa: usar IPFS público
  // return `https://ipfs.io/ipfs/${hash}`;
}

