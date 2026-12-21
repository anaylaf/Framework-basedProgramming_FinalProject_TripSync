
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface AuthResponse {
  message: string;
  user: AuthUser;
  accessToken: string;
}

async function authRequest(
  endpoint: string,
  data: Record<string, string>,
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/auth/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    const message = Array.isArray(result.message)
      ? result.message.join(", ")
      : result.message || "Something went wrong.";

    throw new Error(message);
  }

  localStorage.setItem("tripsync_token", result.accessToken);
  localStorage.setItem("tripsync_user", JSON.stringify(result.user));

  return result;
}

export function login(email: string, password: string) {
  return authRequest("login", { email, password });
}

export function register(
  name: string,
  email: string,
  password: string,
) {
  return authRequest("register", { name, email, password });
}

export async function getProfile(): Promise<AuthUser> {
  const token = localStorage.getItem("tripsync_token");

  if (!token) {
    throw new Error("You are not logged in.");
  }

  const response = await fetch(`${API_URL}/auth/profile`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to get profile.");
  }

  return result;
}
