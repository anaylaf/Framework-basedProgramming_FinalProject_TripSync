
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

async function request(
  endpoint: string,
  method = "GET",
) {
  const token = localStorage.getItem("tripsync_token");

  if (!token) {
    throw new Error("You are not logged in.");
  }

  const response = await fetch(`${API_URL}/notifications${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      Array.isArray(result.message)
        ? result.message.join(", ")
        : result.message || "Something went wrong.",
    );
  }

  return result;
}

export async function getNotifications(): Promise<Notification[]> {
  const result = await request("");
  return result.notifications;
}

export async function getUnreadNotifications() {
  const result = await request("/unread");

  return {
    notifications: result.notifications as Notification[],
    unreadCount: result.unreadCount as number,
  };
}

export async function markNotificationAsRead(id: string) {
  return request(`/${id}/read`, "PATCH");
}

export async function markAllNotificationsAsRead() {
  return request("/read-all", "PATCH");
}

export async function deleteNotification(id: string) {
  return request(`/${id}`, "DELETE");
}
