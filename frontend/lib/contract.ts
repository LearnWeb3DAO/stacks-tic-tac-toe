import { STACKS_TESTNET } from "@stacks/network";
import {
  BooleanCV,
  boolCV,
  cvToValue,
  fetchCallReadOnlyFunction,
  ListCV,
  OptionalCV,
  principalCV,
  PrincipalCV,
  stringAsciiCV,
  StringAsciiCV,
  TupleCV,
  uintCV,
  UIntCV,
} from "@stacks/transactions";

const CONTRACT_ADDRESS = "STA43VC8660WWNRHHWSXGK2VR4BVHGWN0Z63FXGD";
const CONTRACT_NAME = "tic-tac-toe";
const VOTING_CONTRACT_NAME = "voting";

type GameCV = {
  "player-one": PrincipalCV;
  "player-two": OptionalCV<PrincipalCV>;
  "is-player-one-turn": BooleanCV;
  "bet-amount": UIntCV;
  board: ListCV<UIntCV>;
  winner: OptionalCV<PrincipalCV>;
};

export type Game = {
  id: number;
  "player-one": string;
  "player-two": string | null;
  "is-player-one-turn": boolean;
  "bet-amount": number;
  board: number[];
  winner: string | null;
};

export enum Move {
  EMPTY = 0,
  X = 1,
  O = 2,
}

export const EMPTY_BOARD = [
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
];

export async function getAllGames() {
  // Fetch the latest-game-id from the contract
  const latestGameIdCV = (await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "get-latest-game-id",
    functionArgs: [],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  })) as UIntCV;

  // Convert the uintCV to a JS/TS number type
  const latestGameId = parseInt(latestGameIdCV.value.toString());

  // Loop from 0 to latestGameId-1 and fetch the game details for each game
  const games: Game[] = [];
  for (let i = 0; i < latestGameId; i++) {
    const game = await getGame(i);
    if (game) games.push(game);
  }
  return games;
}

export async function getGame(gameId: number) {
  // Use the get-game read only function to fetch the game details for the given gameId
  const gameDetails = await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "get-game",
    functionArgs: [uintCV(gameId)],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  });

  const responseCV = gameDetails as OptionalCV<TupleCV<GameCV>>;
  // If we get back a none, then the game does not exist and we return null
  if (responseCV.type === "none") return null;
  // If we get back a value that is not a tuple, something went wrong and we return null
  if (responseCV.value.type !== "tuple") return null;

  // If we got back a GameCV tuple, we can convert it to a Game object
  const gameCV = responseCV.value.value;

  const game: Game = {
    id: gameId,
    "player-one": gameCV["player-one"].value,
    "player-two":
      gameCV["player-two"].type === "some"
        ? gameCV["player-two"].value.value
        : null,
    "is-player-one-turn": cvToValue(gameCV["is-player-one-turn"]),
    "bet-amount": parseInt(gameCV["bet-amount"].value.toString()),
    board: gameCV["board"].value.map((cell) => parseInt(cell.value.toString())),
    winner:
      gameCV["winner"].type === "some" ? gameCV["winner"].value.value : null,
  };
  return game;
}

export async function createNewGame(
  betAmount: number,
  moveIndex: number,
  move: Move
) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "create-game",
    functionArgs: [uintCV(betAmount), uintCV(moveIndex), uintCV(move)],
  };

  return txOptions;
}

export async function joinGame(gameId: number, moveIndex: number, move: Move) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "join-game",
    functionArgs: [uintCV(gameId), uintCV(moveIndex), uintCV(move)],
  };

  return txOptions;
}

export async function play(gameId: number, moveIndex: number, move: Move) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "play",
    functionArgs: [uintCV(gameId), uintCV(moveIndex), uintCV(move)],
  };

  return txOptions;
}

// Voting Contract Functions

type ProposalCV = {
  title: StringAsciiCV;
  description: StringAsciiCV;
  proposer: PrincipalCV;
  "yes-votes": UIntCV;
  "no-votes": UIntCV;
  "is-active": BooleanCV;
  "created-at": UIntCV;
};

export type Proposal = {
  id: number;
  title: string;
  description: string;
  proposer: string;
  yesVotes: number;
  noVotes: number;
  isActive: boolean;
  createdAt: number;
};

export async function getProposalCount() {
  const response = await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: VOTING_CONTRACT_NAME,
    functionName: "get-proposal-count",
    functionArgs: [],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  });

  // get-proposal-count returns (ok uint), so we need to unwrap it
  const countCV = response as any;
  if (countCV.type === "ok") {
    return parseInt(countCV.value.value.toString());
  }
  return 0;
}

export async function getProposal(proposalId: number): Promise<Proposal | null> {
  const proposalDetails = await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: VOTING_CONTRACT_NAME,
    functionName: "get-proposal",
    functionArgs: [uintCV(proposalId)],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  });

  const responseCV = proposalDetails as OptionalCV<TupleCV<ProposalCV>>;

  if (responseCV.type === "none") return null;
  if (responseCV.value.type !== "tuple") return null;

  const proposalCV = responseCV.value.value;

  const proposal: Proposal = {
    id: proposalId,
    title: proposalCV.title.value,
    description: proposalCV.description.value,
    proposer: proposalCV.proposer.value,
    yesVotes: parseInt(proposalCV["yes-votes"].value.toString()),
    noVotes: parseInt(proposalCV["no-votes"].value.toString()),
    isActive: cvToValue(proposalCV["is-active"]),
    createdAt: parseInt(proposalCV["created-at"].value.toString()),
  };

  return proposal;
}

export async function getAllProposals(): Promise<Proposal[]> {
  const count = await getProposalCount();
  const proposals: Proposal[] = [];

  for (let i = 0; i < count; i++) {
    const proposal = await getProposal(i);
    if (proposal) proposals.push(proposal);
  }

  return proposals;
}

export async function createProposal(title: string, description: string) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: VOTING_CONTRACT_NAME,
    functionName: "create-proposal",
    functionArgs: [
      stringAsciiCV(title),
      stringAsciiCV(description),
    ],
  };

  return txOptions;
}

export async function vote(proposalId: number, voteYes: boolean) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: VOTING_CONTRACT_NAME,
    functionName: "vote",
    functionArgs: [
      uintCV(proposalId),
      boolCV(voteYes),
    ],
  };

  return txOptions;
}

export async function hasVoted(proposalId: number, voterAddress: string): Promise<boolean> {
  const voteDetails = await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: VOTING_CONTRACT_NAME,
    functionName: "has-voted",
    functionArgs: [
      uintCV(proposalId),
      principalCV(voterAddress),
    ],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  });

  return cvToValue(voteDetails as BooleanCV);
}
