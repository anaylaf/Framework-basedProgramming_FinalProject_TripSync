
"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  acceptInvitation,
  declineInvitation,
} from "@/lib/invitations";

function AcceptInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleAccept() {
    if (!token) {
      setError("Invalid invitation link.");
      return;
    }

    if (!localStorage.getItem("tripsync_token")) {
      setError("Please log in using the invited email account first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const result = await acceptInvitation(token);

      setMessage("Invitation accepted! Redirecting to your trip...");

      setTimeout(() => {
        router.push(`/trips/${result.tripId}`);
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to accept invitation.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDecline() {
    if (!token) {
      setError("Invalid invitation link.");
      return;
    }

    if (!localStorage.getItem("tripsync_token")) {
      setError("Please log in using the invited email account first.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to decline this invitation?",
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await declineInvitation(token);

      setMessage("Invitation declined successfully.");

      setTimeout(() => {
        router.push("/");
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to decline invitation.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f9fc] p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-5xl">😕</div>
          <h1 className="text-xl font-bold text-gray-900">
            Invalid invitation
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            The invitation link is missing its token.
          </p>
          <button
            onClick={() => router.push("/")}
            className="mt-6 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f9fc] p-6">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <div className="mb-5 text-6xl">✈️</div>

        <h1 className="text-2xl font-bold text-gray-900">
          You're invited!
        </h1>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          Someone has invited you to join their trip on TripSync.
          Accept the invitation and start planning your adventure together!
        </p>

        {!localStorage.getItem("tripsync_token") && (
          <div className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
            Please log in using the email address that received this invitation.
            After logging in, reopen the invitation link.
            <button
              onClick={() => router.push("/login")}
              className="mt-3 block w-full font-semibold underline"
            >
              Go to login
            </button>
          </div>
        )}

        {message && (
          <div className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3">
          <button
            onClick={handleAccept}
            disabled={loading || !localStorage.getItem("tripsync_token")}
            className="w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Processing..." : "Accept Invitation"}
          </button>

          <button
            onClick={handleDecline}
            disabled={loading || !localStorage.getItem("tripsync_token")}
            className="w-full rounded-lg border border-gray-200 px-5 py-3 font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Decline Invitation
          </button>
        </div>

        <p className="mt-6 text-xs text-gray-400">
          Invitation links expire after 7 days.
        </p>
      </div>
    </main>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f8f9fc]">
          <p className="text-sm text-gray-500">
            Loading invitation...
          </p>
        </main>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  );
}
