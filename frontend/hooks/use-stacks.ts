"use client";

import { createNewGame, joinGame, Move, play, getRating } from "@/lib/contract";
import { getStxBalance } from "@/lib/stx-utils";
import {
  connect,
  disconnect,
  getLocalStorage,
  isConnected,
  request,
} from "@stacks/connect";
import { useEffect, useState } from "react";

export function useStacks() {
  const [userAddress, setUserAddress] = useState<string | null>(null);
  const [stxBalance, setStxBalance] = useState(0);
  const [mounted, setMounted] = useState(false);
  // Local copy of the player's rating that mirrors the contract's Elo map.
  const [eloRating, setEloRating] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // Check if user is already connected
    if (isConnected()) {
      const data = getLocalStorage();
      const addresses = Array.isArray(data?.addresses)
        ? data?.addresses
        : Array.isArray(data?.addresses?.stx)
        ? data?.addresses.stx
        : [];
      const stxAddressEntry = addresses.find((entry: any) => {
        const address = entry?.address;
        return (
          typeof address === "string" &&
          (address.startsWith("SP") || address.startsWith("ST"))
        );
      }) || addresses[0];
      if (stxAddressEntry?.address) {
        setUserAddress(stxAddressEntry.address);
      }
    }
  }, [mounted]);

  async function connectWallet() {
    try {
      const response = await connect();
      const stxAddressEntry = response?.addresses?.find?.((addr: any) => {
        const address = addr?.address;
        return (
          typeof address === "string" &&
          (address.startsWith("SP") || address.startsWith("ST"))
        );
      }) || response?.addresses?.[0];
      if (stxAddressEntry?.address) {
        setUserAddress(stxAddressEntry.address);
        // Show the default Elo immediately while the on-chain fetch resolves.
        setEloRating(1200);
      }
    } catch (err) {
      console.error("Error connecting wallet:", err);
      alert("Error connecting wallet: " + (err as Error).message);
    }
  }

  function disconnectWallet() {
    disconnect();
    setUserAddress(null);
    setStxBalance(0);
    // Clear the cached rating when no wallet is connected.
    setEloRating(null);
  }

  async function handleCreateGame(
    betAmount: number,
    moveIndex: number,
    move: Move
  ) {
    if (!mounted || !userAddress) return;
    if (moveIndex < 0 || moveIndex > 8) {
      alert("Invalid move");
      return;
    }
    if (betAmount === 0) {
      alert("Please make a bet");
      return;
    }

    try {
      const txOptions = await createNewGame(betAmount, moveIndex, move);
      const response = await request("stx_callContract", {
        contract: `${txOptions.contractAddress}.${txOptions.contractName}`,
        functionName: txOptions.functionName,
        functionArgs: txOptions.functionArgs,
        network: "testnet",
      });
      console.log("Transaction sent:", response);
      alert("Transaction sent! Check your wallet for confirmation.");
    } catch (err: any) {
      console.error("Error creating game:", err);
      alert("Error: " + err.message);
    }
  }

  async function handleJoinGame(gameId: number, moveIndex: number, move: Move) {
    if (!mounted || !userAddress) return;
    if (moveIndex < 0 || moveIndex > 8) {
      alert("Invalid move");
      return;
    }

    try {
      const txOptions = await joinGame(gameId, moveIndex, move);
      const response = await request("stx_callContract", {
        contract: `${txOptions.contractAddress}.${txOptions.contractName}`,
        functionName: txOptions.functionName,
        functionArgs: txOptions.functionArgs,
        network: "testnet",
      });
      console.log("Transaction sent:", response);
      alert("Transaction sent! Check your wallet for confirmation.");
    } catch (err: any) {
      console.error("Error joining game:", err);
      alert("Error: " + err.message);
    }
  }

  async function handlePlayGame(gameId: number, moveIndex: number, move: Move) {
    if (!mounted || !userAddress) return;
    if (moveIndex < 0 || moveIndex > 8) {
      alert("Invalid move");
      return;
    }

    try {
      const txOptions = await play(gameId, moveIndex, move);
      const response = await request("stx_callContract", {
        contract: `${txOptions.contractAddress}.${txOptions.contractName}`,
        functionName: txOptions.functionName,
        functionArgs: txOptions.functionArgs,
        network: "testnet",
      });
      console.log("Transaction sent:", response);
      alert("Transaction sent! Check your wallet for confirmation.");
    } catch (err: any) {
      console.error("Error playing game:", err);
      alert("Error: " + err.message);
    }
  }

  useEffect(() => {
    if (userAddress && mounted) {
      getStxBalance(userAddress).then(setStxBalance);
      // Seed the UI with the baseline rating before the contract call returns.
      setEloRating(1200);
      getRating(userAddress)
        // Replace the optimistic default with the real on-chain rating.
        .then(setEloRating)
        .catch(() => {
          // Keep the optimistic default if the read fails (e.g. offline or first game not yet stored).
        });
    } else {
      // Reset rating state when the wallet disconnects or the component unmounts before hydration.
      setEloRating(null);
    }
  }, [userAddress, mounted]);

  // Create a userData object that mimics the old API for compatibility with existing components
  const userData = userAddress
    ? {
        profile: {
          stxAddress: {
            testnet: userAddress,
            mainnet: userAddress,
          },
        },
      }
    : null;

  return {
    userData,
    stxBalance,
    eloRating,
    connectWallet,
    disconnectWallet,
    handleCreateGame,
    handleJoinGame,
    handlePlayGame,
  };
}