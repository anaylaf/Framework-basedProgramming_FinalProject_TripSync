
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export interface TravelFile {
  id: string;
  tripId: string;
  uploadedById: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  createdAt: string;
  uploadedBy?: {
    id: string;
    name: string;
  };
}

interface FilesResponse {
  message: string;
  files: TravelFile[];
}

interface UploadResponse {
  message: string;
  file: TravelFile;
}

async function getToken() {
  const token = localStorage.getItem("tripsync_token");

  if (!token) {
    throw new Error("You are not logged in.");
  }

  return token;
}

async function handleError(response: Response) {
  const result = await response.json();

  throw new Error(
    Array.isArray(result.message)
      ? result.message.join(", ")
      : result.message || "Something went wrong.",
  );
}

export async function getTravelFiles(
  tripId: string,
): Promise<TravelFile[]> {
  const token = await getToken();

  const response = await fetch(
    `${API_URL}/trips/${tripId}/files`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    await handleError(response);
  }

  const result: FilesResponse = await response.json();
  return result.files;
}

export async function uploadTravelFile(
  tripId: string,
  file: File,
): Promise<TravelFile> {
  const token = await getToken();
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    `${API_URL}/trips/${tripId}/files`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
  );

  if (!response.ok) {
    await handleError(response);
  }

  const result: UploadResponse = await response.json();
  return result.file;
}

export async function viewTravelFile(
  tripId: string,
  fileId: string,
): Promise<Blob> {
  const token = await getToken();

  const response = await fetch(
    `${API_URL}/trips/${tripId}/files/${fileId}/view`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    await handleError(response);
  }

  return response.blob();
}

export async function deleteTravelFile(
  tripId: string,
  fileId: string,
) {
  const token = await getToken();

  const response = await fetch(
    `${API_URL}/trips/${tripId}/files/${fileId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    await handleError(response);
  }

  return response.json();
}
