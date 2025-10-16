"use client";

import { getAllProposals, type Proposal } from "@/lib/contract";
import { ProposalsList } from "@/components/proposals-list";
import { CreateProposal } from "@/components/create-proposal";
import { useEffect, useState } from "react";

export default function VotingPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProposals = async () => {
    setLoading(true);
    try {
      const data = await getAllProposals();
      setProposals(data);
    } catch (error) {
      console.error("Error loading proposals:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProposals();
  }, []);

  return (
    <section className="flex flex-col items-center py-20">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold">Community Voting</h1>
        <span className="text-sm text-gray-500">
          Propose and vote on game improvements
        </span>
      </div>

      <div className="w-full max-w-4xl space-y-8">
        <CreateProposal onProposalCreated={loadProposals} />
        {loading ? (
          <div className="text-center text-gray-400">Loading proposals...</div>
        ) : (
          <ProposalsList proposals={proposals} onVoted={loadProposals} />
        )}
      </div>
    </section>
  );
}
