import {
  approveUndo,
  createNewGame,
  joinGame,
  Move,
  play,
  requestUndo,
} from "@/lib/contract";
import { getStxBalance, waitForTransaction } from "@/lib/stx-utils";
import {
  AppConfig,
  openContractCall,
  showConnect,
  type UserData,
  UserSession,
} from "@stacks/connect";
import { PostConditionMode } from "@stacks/transactions";
import { useEffect, useState } from "react";

const appDetails = {
  name: "Tic Tac Toe",
  icon: "https://cryptologos.cc/logos/stacks-stx-logo.png",
};

export function useStacks() {
  const appConfig = new AppConfig(["store_write"]);
  const userSession = new UserSession({ appConfig });

  const [userData, setUserData] = useState<UserData | null>(null);
  const [stxBalance, setStxBalance] = useState(0);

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
    move: Move
  ) {
    if (typeof window === "undefined") return;
    if (moveIndex < 0 || moveIndex > 8) {
      window.alert("Invalid move. Please make a valid move.");
      return;
    }
    if (betAmount === 0) {
      window.alert("Please make a bet");
      return;
    }

    try {
      if (!userData) throw new Error("User not connected");
      const txOptions = await createNewGame(betAmount, moveIndex, move);
      await openContractCall({
        ...txOptions,
        appDetails,
        onFinish: async (data) => {
          window.alert(
            `Transaction submitted with ID: ${data.txId}. Waiting for confirmation...`
          );
          try {
            await waitForTransaction(data.txId);
            window.alert("Game created! Page will now reload.");
            window.location.reload();
          } catch (e: any) {
            console.error(e);
            window.alert(`Transaction failed to confirm: ${e.message}`);
          }
        },
        onCancel: () => {
          window.alert("Transaction cancelled.");
        },
        postConditionMode: PostConditionMode.Allow,
      });
    } catch (_err) {
      const err = _err as Error;
      console.error(err);
      window.alert(err.message);
    }
  }

  async function handleJoinGame(gameId: number, moveIndex: number, move: Move) {
    if (typeof window === "undefined") return;
    if (moveIndex < 0 || moveIndex > 8) {
      window.alert("Invalid move. Please make a valid move.");
      return;
    }

    try {
      if (!userData) throw new Error("User not connected");
      const txOptions = await joinGame(gameId, moveIndex, move);
      await openContractCall({
        ...txOptions,
        appDetails,
        onFinish: async (data) => {
          window.alert(
            `Transaction submitted with ID: ${data.txId}. Waiting for confirmation...`
          );
          try {
            await waitForTransaction(data.txId);
            window.alert("Game joined! Page will now reload.");
            window.location.reload();
          } catch (e: any) {
            console.error(e);
            window.alert(`Transaction failed to confirm: ${e.message}`);
          }
        },
        onCancel: () => {
          window.alert("Transaction cancelled.");
        },
        postConditionMode: PostConditionMode.Allow,
      });
    } catch (_err) {
      const err = _err as Error;
      console.error(err);
      window.alert(err.message);
    }
  }

  async function handlePlayGame(gameId: number, moveIndex: number, move: Move) {
    if (typeof window === "undefined") return;
    if (moveIndex < 0 || moveIndex > 8) {
      window.alert("Invalid move. Please make a valid move.");
      return;
    }

    try {
      if (!userData) throw new Error("User not connected");
      const txOptions = await play(gameId, moveIndex, move);
      await openContractCall({
        ...txOptions,
        appDetails,
        onFinish: async (data) => {
          window.alert(
            `Transaction submitted with ID: ${data.txId}. Waiting for confirmation...`
          );
          try {
            await waitForTransaction(data.txId);
            window.alert("Move played! Page will now reload.");
            window.location.reload();
          } catch (e: any) {
            console.error(e);
            window.alert(`Transaction failed to confirm: ${e.message}`);
          }
        },
        onCancel: () => {
          window.alert("Transaction cancelled.");
        },
        postConditionMode: PostConditionMode.Allow,
      });
    } catch (_err) {
      const err = _err as Error;
      console.error(err);
      window.alert(err.message);
    }
  }

  async function handleRequestUndo(gameId: number) {
    if (typeof window === "undefined") return;

    try {
      if (!userData) throw new Error("User not connected");
      const txOptions = await requestUndo(gameId);
      await openContractCall({
        ...txOptions,
        appDetails,
        onFinish: async (data) => {
          window.alert(
            `Transaction submitted with ID: ${data.txId}. Waiting for confirmation...`
          );
          try {
            await waitForTransaction(data.txId);
            window.alert("Undo request sent! Page will now reload.");
            window.location.reload();
          } catch (e: any) {
            console.error(e);
            window.alert(`Transaction failed to confirm: ${e.message}`);
          }
        },
        onCancel: () => {
          window.alert("Transaction cancelled.");
        },
        postConditionMode: PostConditionMode.Allow,
      });
    } catch (_err) {
      const err = _err as Error;
      console.error(err);
      window.alert(err.message);
    }
  }

  async function handleApproveUndo(gameId: number) {
    if (typeof window === "undefined") return;

    try {
      if (!userData) throw new Error("User not connected");
      const txOptions = await approveUndo(gameId);
      await openContractCall({
        ...txOptions,
        appDetails,
        onFinish: async (data) => {
          window.alert(
            `Transaction submitted with ID: ${data.txId}. Waiting for confirmation...`
          );
          try {
            await waitForTransaction(data.txId);
            window.alert("Undo approved! Page will now reload.");
            window.location.reload();
          } catch (e: any) {
            console.error(e);
            window.alert(`Transaction failed to confirm: ${e.message}`);
          }
        },
        onCancel: () => {
          window.alert("Transaction cancelled.");
        },
        postConditionMode: PostConditionMode.Allow,
      });
    } catch (_err) {
      const err = _err as Error;
      console.error(err);
      window.alert(err.message);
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

  useEffect(() => {
    if (userData) {
      const address = userData.profile.stxAddress.testnet;
      getStxBalance(address).then((balance) => {
        setStxBalance(balance);
      });
    }
  }, [userData]);

  return {
    userData,
    stxBalance,
    connectWallet,
    disconnectWallet,
    handleCreateGame,
    handleJoinGame,
    handlePlayGame,
    handleRequestUndo,
    handleApproveUndo,
  };
}