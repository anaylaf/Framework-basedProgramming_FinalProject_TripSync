
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export interface Activity {
  id: string;
  tripId: string;
  createdById: string;
  title: string;
  location: string;
  description: string | null;
  startAt: string;
  endAt: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ActivityData {
  title: string;
  location: string;
  description?: string;
  startTime: string;
  endTime: string;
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

export async function getActivities(
  tripId: string,
): Promise<Activity[]> {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/itinerary`,
    {
      headers: await getHeaders(),
    },
  );

  const result = await handleResponse(response);
  return result.activities;
}

export async function createActivity(
  tripId: string,
  data: ActivityData,
): Promise<Activity> {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/itinerary`,
    {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify(data),
    },
  );

  const result = await handleResponse(response);
  return result.activity;
}

export async function updateActivity(
  tripId: string,
  activityId: string,
  data: ActivityData,
): Promise<Activity> {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/itinerary/${activityId}`,
    {
      method: "PATCH",
      headers: await getHeaders(),
      body: JSON.stringify(data),
    },
  );

  const result = await handleResponse(response);
  return result.activity;
}

export async function deleteActivity(
  tripId: string,
  activityId: string,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/trips/${tripId}/itinerary/${activityId}`,
    {
      method: "DELETE",
      headers: await getHeaders(),
    },
  );

  await handleResponse(response);
}
