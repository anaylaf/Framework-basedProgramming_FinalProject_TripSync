
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export type ProposalStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "IMPLEMENTED";

export type VoteChoice = "YES" | "NO";

export interface ProposalVote {
  id: string;
  proposalId: string;
  userId: string;
  choice: VoteChoice;
}

export interface Proposal {
  id: string;
  tripId: string;
  createdById: string;
  title: string;
  location: string;
  description: string;
  status: ProposalStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
  };
  votes: ProposalVote[];
}

export interface CreateProposalData {
  title: string;
  location: string;
  description: string;
}

async function getHeaders() {
  const token = localStorage.getItem("tripsync_token");

  if (!token) {
    throw new Error("You are not logged in.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function handleResponse(response: Response) {
  const result = await response.json();

  if (!response.ok) {
    const message = Array.isArray(result.message)
      ? result.message.join(", ")
      : result.message || "Something went wrong.";

    throw new Error(message);
  }

  return result;
}

export async function getProposals(
  tripId: string,
): Promise<Proposal[]> {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/proposals?page=1&limit=100&sortBy=createdAt&order=desc`,
    {
      headers: await getHeaders(),
    },
  );

  const result = await handleResponse(response);
  return result.proposals;
}

export async function createProposal(
  tripId: string,
  data: CreateProposalData,
): Promise<Proposal> {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/proposals`,
    {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify(data),
    },
  );

  const result = await handleResponse(response);
  return result.proposal;
}

export async function voteProposal(
  tripId: string,
  proposalId: string,
  choice: VoteChoice,
) {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/proposals/${proposalId}/vote`,
    {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify({ choice }),
    },
  );

  return handleResponse(response);
}

export async function decideProposal(
  tripId: string,
  proposalId: string,
  status: "ACCEPTED" | "REJECTED",
) {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/proposals/${proposalId}/decision`,
    {
      method: "PATCH",
      headers: await getHeaders(),
      body: JSON.stringify({ status }),
    },
  );

  return handleResponse(response);
}

export async function implementProposal(
  tripId: string,
  proposalId: string,
  startAt: string,
  endAt: string,
) {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/proposals/${proposalId}/implement`,
    {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify({ startAt, endAt }),
    },
  );

  return handleResponse(response);
}
