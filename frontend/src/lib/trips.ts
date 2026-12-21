
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export interface TripMember {
  id: string;
  tripId: string;
  userId: string;
  role: "OWNER" | "MEMBER";
  joinedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface Trip {
  id: string;
  title: string;
  destination: string;
  description: string | null;
  startDate: string;
  endDate: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  members: TripMember[];
  _count: {
    activities: number;
    proposals: number;
  };
}

export interface CreateTripData {
  title: string;
  destination: string;
  description?: string;
  startDate: string;
  endDate: string;
}

interface TripsResponse {
  message: string;
  trips: Trip[];
  pagination?: unknown;
}

interface TripResponse {
  message: string;
  trip: Trip;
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

async function getErrorMessage(response: Response) {
  const result = await response.json();

  return Array.isArray(result.message)
    ? result.message.join(", ")
    : result.message || "Something went wrong.";
}

export async function getTrips(): Promise<Trip[]> {
  const response = await fetch(`${API_URL}/trips`, {
    method: "GET",
    headers: await getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const result: TripsResponse = await response.json();

  return result.trips;
}

export async function createTrip(
  data: CreateTripData,
): Promise<Trip> {
  const response = await fetch(`${API_URL}/trips`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const result: TripResponse = await response.json();

  return result.trip;
}

export async function getTripById(id: string): Promise<Trip> {
  const response = await fetch(`${API_URL}/trips/${id}`, {
    method: "GET",
    headers: await getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const result: TripResponse = await response.json();

  return result.trip;
}
