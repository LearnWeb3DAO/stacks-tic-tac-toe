"use client";

import { useStacks } from "@/hooks/use-stacks";
import { type Proposal } from "@/lib/contract";
import { abbreviateAddress } from "@/lib/stx-utils";
import { useState } from "react";

type ProposalsListProps = {
  proposals: Proposal[];
};

export function ProposalsList({ proposals }: ProposalsListProps) {
  if (proposals.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <p className="text-gray-400">No proposals yet. Be the first to create one!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-4">Active Proposals</h2>
      {proposals.map((proposal) => (
        <ProposalCard key={proposal.id} proposal={proposal} />
      ))}
    </div>
  );
}

function ProposalCard({ proposal }: { proposal: Proposal }) {
  const { userData, handleVote } = useStacks();
  const [isVoting, setIsVoting] = useState(false);

  const totalVotes = proposal.yesVotes + proposal.noVotes;
  const yesPercentage = totalVotes > 0 ? (proposal.yesVotes / totalVotes) * 100 : 0;
  const noPercentage = totalVotes > 0 ? (proposal.noVotes / totalVotes) * 100 : 0;

  const onVote = async (voteYes: boolean) => {
    setIsVoting(true);
    try {
      await handleVote(proposal.id, voteYes);
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold mb-2">{proposal.title}</h3>
          <p className="text-gray-400 mb-3">{proposal.description}</p>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>Proposed by {abbreviateAddress(proposal.proposer)}</span>
            <span>•</span>
            <span>Block #{proposal.createdAt}</span>
            {!proposal.isActive && (
              <>
                <span>•</span>
                <span className="text-red-400 font-medium">CLOSED</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-green-400">Yes</span>
              <span className="text-gray-400">{proposal.yesVotes} votes ({yesPercentage.toFixed(1)}%)</span>
            </div>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all duration-300"
                style={{ width: `${yesPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-red-400">No</span>
              <span className="text-gray-400">{proposal.noVotes} votes ({noPercentage.toFixed(1)}%)</span>
            </div>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-red-500 transition-all duration-300"
                style={{ width: `${noPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {proposal.isActive && (
        <div className="mt-4 flex gap-3">
          {userData ? (
            <>
              <button
                onClick={() => onVote(true)}
                disabled={isVoting}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-4 py-2 rounded-lg font-medium transition-colors"
              >
                {isVoting ? "Voting..." : "Vote Yes"}
              </button>
              <button
                onClick={() => onVote(false)}
                disabled={isVoting}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-4 py-2 rounded-lg font-medium transition-colors"
              >
                {isVoting ? "Voting..." : "Vote No"}
              </button>
            </>
          ) : (
            <div className="flex-1 text-center py-2 text-gray-500">
              Connect your wallet to vote
            </div>
          )}
        </div>
      )}
    </div>
  );
}
