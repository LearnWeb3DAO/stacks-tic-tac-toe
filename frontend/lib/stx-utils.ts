export function abbreviateAddress(address: string) {
  return `${address.substring(0, 5)}...${address.substring(36)}`;
}

export function abbreviateTxnId(txnId: string) {
  return `${txnId.substring(0, 5)}...${txnId.substring(62)}`;
}

export function explorerAddress(address: string) {
  return `https://explorer.hiro.so/address/${address}?chain=testnet`;
}

export function waitForTransaction(txId: string) {
  const baseUrl = "https://api.testnet.hiro.so";
  const url = `${baseUrl}/extended/v1/tx/${txId}`;
  let attempts = 0;
  const maxAttempts = 24; // Poll for 2 minutes

  return new Promise((resolve, reject) => {
    const interval = setInterval(async () => {
      if (attempts >= maxAttempts) {
        clearInterval(interval);
        reject(new Error("Transaction confirmation timed out."));
        return;
      }
      attempts++;

      try {
        const response = await fetch(url);
        if (!response.ok) {
          // Not found yet, continue polling
          return;
        }
        const data = await response.json();
        if (data.tx_status === "success") {
          clearInterval(interval);
          resolve(data);
        } else if (
          data.tx_status.includes("abort") ||
          data.tx_status.includes("failed")
        ) {
          clearInterval(interval);
          reject(new Error(`Transaction failed: ${data.tx_status}`));
        }
      } catch (error) {
        clearInterval(interval);
        reject(error);
      }
    }, 5000); // Poll every 5 seconds
  });
}

export async function getStxBalance(address: string) {
  const baseUrl = "https://api.testnet.hiro.so";
  const url = `${baseUrl}/extended/v1/address/${address}/stx`;

  try {
    const response = await fetch(url).then((res) => res.json());
    const balance = parseInt(response.balance);
    return isNaN(balance) ? 0 : balance;
  } catch (e) {
    console.error(e);
    return 0;
  }
}

// Convert a raw STX amount to a human readable format by respecting the 6 decimal places
export function formatStx(amount: number) {
  if (isNaN(amount)) {
    return 0;
  }
  return parseFloat((amount / 10 ** 6).toFixed(2));
}

// Convert a human readable STX balance to the raw amount
export function parseStx(amount: number) {
  return amount * 10 ** 6;
}
