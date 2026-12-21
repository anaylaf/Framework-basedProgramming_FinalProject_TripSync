
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export interface Invitation {
  id: string;
  tripId: string;
  senderId: string;
  inviteeId: string | null;
  inviteeEmail: string;
  status: string;
  expiresAt: string;
  respondedAt: string | null;
  createdAt: string;
}

interface CreateInvitationResponse {
  message: string;
  emailSent: boolean;
  invitation: Invitation;
}

async function getAuthHeaders() {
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

export async function createInvitation(
  tripId: string,
  email: string,
): Promise<CreateInvitationResponse> {
  const response = await fetch(`${API_URL}/invitations`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify({
      tripId,
      email,
    }),
  });

  return handleResponse(response);
}

export async function acceptInvitation(token: string) {
  const response = await fetch(`${API_URL}/invitations/accept`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify({ token }),
  });

  return handleResponse(response);
}

export async function declineInvitation(token: string) {
  const response = await fetch(`${API_URL}/invitations/decline`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify({ token }),
  });

  return handleResponse(response);
}
