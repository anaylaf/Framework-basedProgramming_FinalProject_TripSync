
"use client";

import { useState } from "react";
import { createInvitation } from "@/lib/invitations";

interface InviteMemberSectionProps {
  tripId: string;
  isOwner: boolean;
}

export default function InviteMemberSection({
  tripId,
  isOwner,
}: InviteMemberSectionProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const result = await createInvitation(tripId, email.trim());

      if (result.emailSent) {
        setMessage(
          `Invitation successfully sent to ${result.invitation.inviteeEmail}.`,
        );
      } else {
        setMessage(
          `Invitation created, but the email could not be sent. Please check your email configuration.`,
        );
      }

      setEmail("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to send invitation.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (!isOwner) {
    return null;
  }

  return (
    <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <div className="mb-2 text-2xl">✉️</div>

        <h2 className="text-xl font-bold text-gray-900">
          Invite travel buddies
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Invite your friends to join this trip and plan together.
        </p>
      </div>

      <form onSubmit={handleInvite} className="space-y-3">
        <label
          htmlFor="invite-email"
          className="block text-sm font-medium text-gray-700"
        >
          Friend's email address
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="invite-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="friend@example.com"
            required
            className="min-w-0 flex-1 rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />

          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send invitation"}
          </button>
        </div>
      </form>

      {message && (
        <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <p className="mt-4 text-xs text-gray-400">
        Invitations expire after 7 days.
      </p>
    </section>
  );
}
