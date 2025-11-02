/**
 * Hook personalizado para interactuar con el contrato SkillVerification
 */

import { useAccount, useContractRead, useContractWrite, useWaitForTransaction } from 'wagmi';
import { skillVerificationABI, getContractAddress } from '@/lib/contractConfig';
import { useNetwork } from 'wagmi';

export function useSkillVerification() {
  const { address } = useAccount();
  const { chain } = useNetwork();
  const contractAddress = chain ? getContractAddress(chain.id) : undefined;

  // Leer verificaciones de una wallet
  const useGetVerifications = (walletAddress?: string) => {
    return useContractRead({
      address: contractAddress,
      abi: skillVerificationABI,
      functionName: 'getVerificationsByWallet',
      args: walletAddress ? [walletAddress as `0x${string}`] : undefined,
      enabled: Boolean(contractAddress && walletAddress),
    });
  };

  // Obtener una verificación específica
  const useGetVerification = (verificationId: bigint | undefined) => {
    return useContractRead({
      address: contractAddress,
      abi: skillVerificationABI,
      functionName: 'getVerification',
      args: verificationId !== undefined ? [verificationId] : undefined,
      enabled: Boolean(contractAddress && verificationId !== undefined),
    });
  };

  // Obtener estadísticas de una wallet
  const useGetWalletStats = (walletAddress?: string) => {
    return useContractRead({
      address: contractAddress,
      abi: skillVerificationABI,
      functionName: 'getWalletStats',
      args: walletAddress ? [walletAddress as `0x${string}`] : undefined,
      enabled: Boolean(contractAddress && walletAddress),
    });
  };

  // Obtener verificaciones activas de una wallet
  const useGetActiveVerifications = (walletAddress?: string) => {
    return useContractRead({
      address: contractAddress,
      abi: skillVerificationABI,
      functionName: 'getActiveVerifications',
      args: walletAddress ? [walletAddress as `0x${string}`] : undefined,
      enabled: Boolean(contractAddress && walletAddress),
    });
  };

  // Verificar si una wallet tiene una habilidad específica
  const useHasVerifiedSkill = (walletAddress?: string, skill?: string) => {
    return useContractRead({
      address: contractAddress,
      abi: skillVerificationABI,
      functionName: 'hasVerifiedSkill',
      args: walletAddress && skill ? [walletAddress as `0x${string}`, skill] : undefined,
      enabled: Boolean(contractAddress && walletAddress && skill),
    });
  };

  return {
    contractAddress,
    useGetVerifications,
    useGetVerification,
    useGetWalletStats,
    useGetActiveVerifications,
    useHasVerifiedSkill,
  };
}

// Hook para escribir en el contrato
export function useVerifySkill() {
  const { chain } = useNetwork();
  const contractAddress = chain ? getContractAddress(chain.id) : undefined;

  const {
    data: writeResult,
    write,
    isLoading: isWriting,
    error: writeError,
  } = useContractWrite({
    address: contractAddress,
    abi: skillVerificationABI,
    functionName: 'verifySkill',
  });

  const {
    isLoading: isWaiting,
    isSuccess,
    error: txError,
  } = useWaitForTransaction({
    hash: writeResult?.hash,
  });

  return {
    verifySkill: write,
    hash: writeResult?.hash,
    isLoading: isWriting || isWaiting,
    isSuccess,
    error: writeError || txError,
  };
}

// Hook para revocar una verificación
export function useRevokeVerification() {
  const { chain } = useNetwork();
  const contractAddress = chain ? getContractAddress(chain.id) : undefined;

  const {
    data: writeResult,
    write,
    isLoading: isWriting,
    error: writeError,
  } = useContractWrite({
    address: contractAddress,
    abi: skillVerificationABI,
    functionName: 'revokeVerification',
  });

  const {
    isLoading: isWaiting,
    isSuccess,
    error: txError,
  } = useWaitForTransaction({
    hash: writeResult?.hash,
  });

  return {
    revokeVerification: write,
    hash: writeResult?.hash,
    isLoading: isWriting || isWaiting,
    isSuccess,
    error: writeError || txError,
  };
}

