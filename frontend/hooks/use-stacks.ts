import {
  createGameTxOptions,
  joinGameTxOptions,
  playMoveTxOptions,
} from "@/lib/contract";
import {
  AppConfig,
  openContractCall,
  showConnect,
  UserData,
  UserSession,
} from "@stacks/connect";
import { STACKS_TESTNET } from "@stacks/network";
import { useEffect, useState } from "react";

const appDetails = {
  name: "Tic Tac Toe",
  icon: "https://stacks.org/favicon.ico",
};

export function useStacks() {
  const [userData, setUserData] = useState<UserData | null>(null);

  const appConfig = new AppConfig(["store_write"]);
  const userSession = new UserSession({ appConfig });

  function connectWallet() {
    showConnect({
      appDetails,
      onFinish: () => {
        window.location.reload();
      },
      userSession,
    });
  }

  function disconnectWallet() {
    userSession.signUserOut();
    setUserData(null);
  }

  async function handleCreateGame(
    betAmount: number,
    moveIndex: number,
    move: number
  ) {
    try {
      if (!userData) throw new Error("User not connected");

      const options = createGameTxOptions(betAmount, moveIndex, move);

      await openContractCall({
        ...options,
        appDetails,
        network: STACKS_TESTNET,
        onFinish: (data) => {
          console.log("Transaction submitted:", data.txId);
          alert(`Game creation transaction submitted! TxID: ${data.txId}`);
        },
        onCancel: () => {
          console.log("Transaction cancelled");
        },
      });
    } catch (error) {
      console.error("Error creating game:", error);
      alert(`Error: ${(error as Error).message}`);
    }
  }

  async function handleJoinGame(
    gameId: number,
    moveIndex: number,
    move: number
  ) {
    try {
      if (!userData) throw new Error("User not connected");

      const options = joinGameTxOptions(gameId, moveIndex, move);

      await openContractCall({
        ...options,
        appDetails,
        network: STACKS_TESTNET,
        onFinish: (data) => {
          console.log("Transaction submitted:", data.txId);
          alert(`Join game transaction submitted! TxID: ${data.txId}`);
        },
        onCancel: () => {
          console.log("Transaction cancelled");
        },
      });
    } catch (error) {
      console.error("Error joining game:", error);
      alert(`Error: ${(error as Error).message}`);
    }
  }

  async function handlePlayMove(
    gameId: number,
    moveIndex: number,
    move: number
  ) {
    try {
      if (!userData) throw new Error("User not connected");

      const options = playMoveTxOptions(gameId, moveIndex, move);

      await openContractCall({
        ...options,
        appDetails,
        network: STACKS_TESTNET,
        onFinish: (data) => {
          console.log("Transaction submitted:", data.txId);
          alert(`Move transaction submitted! TxID: ${data.txId}`);
        },
        onCancel: () => {
          console.log("Transaction cancelled");
        },
      });
    } catch (error) {
      console.error("Error playing move:", error);
      alert(`Error: ${(error as Error).message}`);
    }
  }

  useEffect(() => {
    if (userSession.isSignInPending()) {
      userSession.handlePendingSignIn().then((userData) => {
        setUserData(userData);
      });
    } else if (userSession.isUserSignedIn()) {
      setUserData(userSession.loadUserData());
    }
  }, []);

  return {
    userData,
    handleCreateGame,
    handleJoinGame,
    handlePlayMove,
    connectWallet,
    disconnectWallet,
  };
}