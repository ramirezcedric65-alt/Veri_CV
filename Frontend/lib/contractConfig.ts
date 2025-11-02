/**
 * Configuración del contrato SkillVerification
 * 
 * IMPORTANTE: Actualiza estas direcciones con las direcciones reales
 * del contrato desplegado en cada red.
 */

import { arbitrum, mainnet } from 'wagmi/chains';

// ABI del contrato SkillVerification (simplificado)
// TODO: Reemplazar con el ABI completo generado por Hardhat/Truffle
export const skillVerificationABI = [
  {
    inputs: [
      { internalType: 'address', name: 'verifiedWallet', type: 'address' },
      { internalType: 'string', name: 'skill', type: 'string' },
      { internalType: 'string', name: 'details', type: 'string' },
      { internalType: 'string', name: 'ipfsHash', type: 'string' },
    ],
    name: 'verifySkill',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'verificationId', type: 'uint256' }],
    name: 'revokeVerification',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'wallet', type: 'address' }],
    name: 'getVerificationsByWallet',
    outputs: [{ internalType: 'uint256[]', name: '', type: 'uint256[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'verificationId', type: 'uint256' }],
    name: 'getVerification',
    outputs: [
      {
        components: [
          { internalType: 'address', name: 'verifier', type: 'address' },
          { internalType: 'address', name: 'verified', type: 'address' },
          { internalType: 'string', name: 'skill', type: 'string' },
          { internalType: 'uint256', name: 'timestamp', type: 'uint256' },
          { internalType: 'string', name: 'details', type: 'string' },
          { internalType: 'string', name: 'ipfsHash', type: 'string' },
          { internalType: 'bool', name: 'revoked', type: 'bool' },
        ],
        internalType: 'struct SkillVerification.Verification',
        name: '',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'wallet', type: 'address' }],
    name: 'getWalletStats',
    outputs: [
      { internalType: 'uint256', name: 'totalVerifications', type: 'uint256' },
      { internalType: 'uint256', name: 'activeVerifications', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'wallet', type: 'address' }],
    name: 'getActiveVerifications',
    outputs: [
      {
        components: [
          { internalType: 'address', name: 'verifier', type: 'address' },
          { internalType: 'address', name: 'verified', type: 'address' },
          { internalType: 'string', name: 'skill', type: 'string' },
          { internalType: 'uint256', name: 'timestamp', type: 'uint256' },
          { internalType: 'string', name: 'details', type: 'string' },
          { internalType: 'string', name: 'ipfsHash', type: 'string' },
          { internalType: 'bool', name: 'revoked', type: 'bool' },
        ],
        internalType: 'struct SkillVerification.Verification[]',
        name: '',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'wallet', type: 'address' },
      { internalType: 'string', name: 'skill', type: 'string' },
    ],
    name: 'hasVerifiedSkill',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'uint256', name: 'verificationId', type: 'uint256' },
      { indexed: true, internalType: 'address', name: 'verifier', type: 'address' },
      { indexed: true, internalType: 'address', name: 'verified', type: 'address' },
      { indexed: false, internalType: 'string', name: 'skill', type: 'string' },
      { indexed: false, internalType: 'uint256', name: 'timestamp', type: 'uint256' },
      { indexed: false, internalType: 'string', name: 'details', type: 'string' },
      { indexed: false, internalType: 'string', name: 'ipfsHash', type: 'string' },
    ],
    name: 'SkillVerified',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'uint256', name: 'verificationId', type: 'uint256' },
      { indexed: true, internalType: 'address', name: 'revoker', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'timestamp', type: 'uint256' },
    ],
    name: 'VerificationRevoked',
    type: 'event',
  },
] as const;

// Direcciones del contrato en cada red
// TODO: Reemplazar con las direcciones reales después de desplegar
export const contractAddresses = {
  [arbitrum.id]: '0x0000000000000000000000000000000000000000', // Arbitrum - Actualizar después de deploy
  [mainnet.id]: '0x0000000000000000000000000000000000000000', // Ethereum - Actualizar después de deploy
  534352: '0x0000000000000000000000000000000000000000', // Scroll Mainnet - Actualizar después de deploy
  534351: '0x0000000000000000000000000000000000000000', // Scroll Sepolia - Actualizar después de deploy
} as const;

/**
 * Obtener la dirección del contrato para la red actual
 */
export function getContractAddress(chainId: number): `0x${string}` | undefined {
  return contractAddresses[chainId as keyof typeof contractAddresses];
}

