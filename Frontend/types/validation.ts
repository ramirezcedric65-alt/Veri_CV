export type ValidationRecord = {
  message: string;
  hash: string;
  signature: string;
  address: string;
  timestamp: number;
  txHash: string;
  ens?: string | null;
  videoHash?: string;
  word?: string;
};


