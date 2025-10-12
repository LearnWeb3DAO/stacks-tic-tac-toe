export function abbreviateAddress(address: string) {
  return `${address.substring(0, 5)}...${address.substring(address.length - 5)}`;
}

export function abbreviateTxnId(txnId: string) {
  return `${txnId.substring(0, 5)}...${txnId.substring(txnId.length - 5)}`;
}

/**
 * Formats STX microSTX amounts into human-readable STX with proper decimals
 * @param microStx - Amount in microSTX (1 STX = 1,000,000 microSTX)
 * @returns Formatted string (e.g., "0.0001" for 100 microSTX)
 */
export function formatStx(microStx: number): string {
  const stx = microStx / 1_000_000;
  return stx.toFixed(6).replace(/\.?0+$/, ""); // Remove trailing zeros
}