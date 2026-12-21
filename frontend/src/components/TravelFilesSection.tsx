
"use client";

import { useEffect, useRef, useState } from "react";
import {
  getTravelFiles,
  uploadTravelFile,
  deleteTravelFile,
  viewTravelFile,
  type TravelFile,
} from "@/lib/travel-files";

interface TravelFilesSectionProps {
  tripId: string;
  userId: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileIcon(mimeType: string) {
  if (mimeType === "application/pdf") return "📕";
  if (mimeType.startsWith("image/")) return "🖼️";
  return "📄";
}

export default function TravelFilesSection({
  tripId,
}: TravelFilesSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<TravelFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [previewUrl, setPreviewUrl] = useState("");
  const [previewName, setPreviewName] = useState("");
  const [previewType, setPreviewType] = useState("");

  async function loadFiles() {
    try {
      const data = await getTravelFiles(tripId);
      setFiles(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load files.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFiles();
  }, [tripId]);

  // Clean up preview URL when the modal closes or changes
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(
        "File type not allowed. Use PDF, JPG, PNG, DOC, or DOCX.",
      );
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      await uploadTravelFile(tripId, file);
      setSuccess(`${file.name} uploaded successfully!`);
      await loadFiles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload file.",
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleView(file: TravelFile) {
    setError("");
    setViewing(true);

    try {
      const blob = await viewTravelFile(tripId, file.id);
      const url = URL.createObjectURL(blob);

      setPreviewUrl(url);
      setPreviewName(file.originalName);
      setPreviewType(file.mimeType);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to view file.",
      );
    } finally {
      setViewing(false);
    }
  }

  function closePreview() {
    setPreviewUrl("");
    setPreviewName("");
    setPreviewType("");
  }

  async function handleDelete(file: TravelFile) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${file.originalName}"?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteTravelFile(tripId, file.id);
      setFiles((current) =>
        current.filter((item) => item.id !== file.id),
      );
      setSuccess("File deleted successfully.");

      if (previewName === file.originalName) {
        closePreview();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete file.",
      );
    }
  }

  return (
    <>
      <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 text-2xl">📁</div>
            <h2 className="text-xl font-bold text-gray-900">
              Travel Files
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Keep your important travel documents in one place.
            </p>
          </div>

          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "+ Upload file"}
          </button>

          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            onChange={handleUpload}
            className="hidden"
          />
        </div>

        <p className="mb-4 text-xs text-gray-400">
          Supported formats: PDF, JPG, PNG, DOC, DOCX. Maximum size: 10 MB.
        </p>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading files...
          </p>
        ) : files.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 px-6 py-10 text-center">
            <div className="mb-3 text-4xl">📂</div>
            <h3 className="font-semibold text-gray-800">
              No files uploaded yet
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Upload tickets, itineraries, or other travel documents.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xl">
                    {getFileIcon(file.mimeType)}
                  </div>

                  <div className="min-w-0">
                    <p className="break-all text-sm font-semibold text-gray-800">
                      {file.originalName}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {formatFileSize(file.sizeBytes)}
                      {" · "}
                      Uploaded by {file.uploadedBy?.name ?? "Unknown"}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleView(file)}
                    disabled={viewing}
                    className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-50"
                  >
                    {viewing ? "Loading..." : "View"}
                  </button>

                  <button
                    onClick={() => handleDelete(file)}
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* File preview modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={closePreview}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4">
              <h3 className="min-w-0 break-all text-sm font-semibold text-gray-800">
                {previewName}
              </h3>

              <button
                onClick={closePreview}
                className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100"
              >
                ✕ Close
              </button>
            </div>

            <div className="flex min-h-[200px] items-center justify-center overflow-auto bg-gray-50 p-4">
              {previewType.startsWith("image/") ? (
                <img
                  src={previewUrl}
                  alt={previewName}
                  className="max-h-[70vh] max-w-full rounded-lg object-contain"
                />
              ) : previewType === "application/pdf" ? (
                <iframe
                  src={previewUrl}
                  title={previewName}
                  className="h-[70vh] w-full rounded-lg bg-white"
                />
              ) : (
                <p className="text-sm text-gray-500">
                  Preview is not supported for this file type.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
