"use client";

import { useStacks } from "@/hooks/use-stacks";
import { abbreviateAddress } from "@/lib/stx-utils";
import Link from "next/link";
import { useEffect, useState } from "react";

export function Navbar() {
  const { userData, connectWallet, disconnectWallet } = useStacks();
  const [mounted, setMounted] = useState(false);

  // Fix SSR hydration issue - only render wallet info after mounting
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <nav className="flex w-full items-center justify-between gap-4 p-4 h-16 border-b border-gray-500 bg-gray-900">
      <Link
        href="/"
        className="text-2xl font-bold hover:text-blue-400 transition-colors"
      >
        TicTacToe 🎲
      </Link>

      <div className="flex items-center gap-8">
        <Link
          href="/"
          className="text-gray-300 hover:text-gray-50 transition-colors"
        >
          Home
        </Link>
        <Link
          href="/create"
          className="text-gray-300 hover:text-gray-50 transition-colors"
        >
          Games
        </Link>
      </div>

      <div className="flex items-center gap-2">
        {!mounted ? (
          // Show loading skeleton while mounting to prevent hydration mismatch
          <div className="h-10 w-32 bg-gray-800 rounded-lg animate-pulse" />
        ) : userData ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              {abbreviateAddress(userData.profile.stxAddress.testnet)}
            </button>
            <button
              type="button"
              onClick={disconnectWallet}
              className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={connectWallet}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            Connect Wallet
          </button>
        )}
      </div>
    </nav>
  );
}