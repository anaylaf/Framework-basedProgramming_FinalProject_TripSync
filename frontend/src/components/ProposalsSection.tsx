
"use client";

import { useEffect, useState } from "react";
import {
  Proposal,
  VoteChoice,
  getProposals,
  createProposal,
  voteProposal,
  decideProposal,
  implementProposal,
} from "@/lib/proposals";

interface Props {
  tripId: string;
  userId: string;
  isOwner: boolean;
  tripStartDate: string;
  tripEndDate: string;
}

const emptyForm = {
  title: "",
  location: "",
  description: "",
};

function toLocalDateTime(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function ProposalsSection({
  tripId,
  userId,
  isOwner,
  tripStartDate,
  tripEndDate,
}: Props) {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [implementingId, setImplementingId] = useState<string | null>(null);
  const [implementationTimes, setImplementationTimes] = useState({
    startAt: "",
    endAt: "",
  });

  async function loadProposals() {
    try {
      setLoading(true);
      const data = await getProposals(tripId);
      setProposals(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load proposals.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProposals();
  }, [tripId]);

  async function handleCreate(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");

    try {
      setSaving(true);

      await createProposal(tripId, {
        title: form.title.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
      });

      setForm(emptyForm);
      setShowForm(false);
      await loadProposals();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create proposal.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleVote(
    proposalId: string,
    choice: VoteChoice,
  ) {
    try {
      setError("");
      await voteProposal(tripId, proposalId, choice);
      await loadProposals();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit vote.",
      );
    }
  }

  async function handleDecision(
    proposalId: string,
    status: "ACCEPTED" | "REJECTED",
  ) {
    const confirmed = window.confirm(
      `Are you sure you want to ${status.toLowerCase()} this proposal?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      await decideProposal(tripId, proposalId, status);
      await loadProposals();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to decide proposal.",
      );
    }
  }

  async function handleImplement(proposalId: string) {
    if (
      !implementationTimes.startAt ||
      !implementationTimes.endAt
    ) {
      setError("Please select both start and end time.");
      return;
    }

    if (
      new Date(implementationTimes.endAt) <=
      new Date(implementationTimes.startAt)
    ) {
      setError("End time must be after start time.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await implementProposal(
        tripId,
        proposalId,
        new Date(implementationTimes.startAt).toISOString(),
        new Date(implementationTimes.endAt).toISOString(),
      );

      setImplementingId(null);
      setImplementationTimes({
        startAt: "",
        endAt: "",
      });

      await loadProposals();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to implement proposal.",
      );
    } finally {
      setSaving(false);
    }
  }

  function getVoteCount(
    proposal: Proposal,
    choice: VoteChoice,
  ) {
    return proposal.votes.filter(
      (vote) => vote.choice === choice,
    ).length;
  }

  function getMyVote(proposal: Proposal) {
    return proposal.votes.find(
      (vote) => vote.userId === userId,
    )?.choice;
  }

  const pendingCount = proposals.filter(
    (proposal) => proposal.status === "PENDING",
  ).length;

  return (
    <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Proposals & Voting
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Share ideas and decide activities together.
          </p>
        </div>

        <button
          onClick={() => {
            setShowForm(!showForm);
            setError("");
          }}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New Proposal
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-indigo-50 p-4">
          <p className="text-xs text-indigo-600">Total proposals</p>
          <p className="mt-1 text-2xl font-bold text-indigo-800">
            {proposals.length}
          </p>
        </div>

        <div className="rounded-xl bg-orange-50 p-4">
          <p className="text-xs text-orange-600">Waiting for decision</p>
          <p className="mt-1 text-2xl font-bold text-orange-800">
            {pendingCount}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5"
        >
          <h3 className="font-semibold text-gray-900">
            Suggest an activity
          </h3>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Activity title
            </label>
            <input
              required
              maxLength={100}
              value={form.title}
              onChange={(event) =>
                setForm({
                  ...form,
                  title: event.target.value,
                })
              }
              placeholder="e.g. Snorkeling at Gili Trawangan"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Location
            </label>
            <input
              required
              maxLength={150}
              value={form.location}
              onChange={(event) =>
                setForm({
                  ...form,
                  location: event.target.value,
                })
              }
              placeholder="e.g. Gili Trawangan"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Description
            </label>
            <textarea
              required
              value={form.description}
              onChange={(event) =>
                setForm({
                  ...form,
                  description: event.target.value,
                })
              }
              placeholder="Why should we do this activity?"
              rows={3}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Submitting..." : "Submit Proposal"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm);
              }}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-gray-500">
          Loading proposals...
        </p>
      ) : proposals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center">
          <p className="text-3xl">💡</p>
          <h3 className="mt-3 font-semibold text-gray-800">
            No proposals yet
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Be the first to suggest an activity!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {proposals.map((proposal) => {
            const myVote = getMyVote(proposal);
            const yesCount = getVoteCount(proposal, "YES");
            const noCount = getVoteCount(proposal, "NO");

            return (
              <article
                key={proposal.id}
                className="rounded-xl border border-gray-200 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-gray-900">
                      {proposal.title}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      📍 {proposal.location}
                    </p>
                    <p className="mt-2 text-xs text-gray-400">
                      Proposed by {proposal.createdBy.name}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      proposal.status === "PENDING"
                        ? "bg-orange-50 text-orange-700"
                        : proposal.status === "ACCEPTED"
                          ? "bg-green-50 text-green-700"
                          : proposal.status === "IMPLEMENTED"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-red-50 text-red-700"
                    }`}
                  >
                    {proposal.status}
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                  {proposal.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <span className="rounded-lg bg-green-50 px-3 py-2 font-medium text-green-700">
                    👍 YES: {yesCount}
                  </span>
                  <span className="rounded-lg bg-red-50 px-3 py-2 font-medium text-red-700">
                    👎 NO: {noCount}
                  </span>
                </div>

                {proposal.status === "PENDING" && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <p className="mb-2 text-xs text-gray-500">
                      {myVote
                        ? `Your vote: ${myVote}. You can change it.`
                        : "What do you think about this idea?"}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() =>
                          handleVote(proposal.id, "YES")
                        }
                        className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                          myVote === "YES"
                            ? "bg-green-600 text-white"
                            : "border border-green-200 text-green-700 hover:bg-green-50"
                        }`}
                      >
                        👍 Yes
                      </button>

                      <button
                        onClick={() =>
                          handleVote(proposal.id, "NO")
                        }
                        className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                          myVote === "NO"
                            ? "bg-red-600 text-white"
                            : "border border-red-200 text-red-700 hover:bg-red-50"
                        }`}
                      >
                        👎 No
                      </button>
                    </div>
                  </div>
                )}

                {isOwner && proposal.status === "PENDING" && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                    <button
                      onClick={() =>
                        handleDecision(proposal.id, "ACCEPTED")
                      }
                      className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                    >
                      Accept
                    </button>

                    <button
                      onClick={() =>
                        handleDecision(proposal.id, "REJECTED")
                      }
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {isOwner && proposal.status === "ACCEPTED" && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    {implementingId !== proposal.id ? (
                      <button
                        onClick={() => {
                          setImplementingId(proposal.id);
                          setImplementationTimes({
                            startAt: toLocalDateTime(
                              tripStartDate,
                            ).slice(0, 10) + "T09:00",
                            endAt: toLocalDateTime(
                              tripStartDate,
                            ).slice(0, 10) + "T10:00",
                          });
                          setError("");
                        }}
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                      >
                        Add to itinerary
                      </button>
                    ) : (
                      <div className="space-y-3 rounded-xl bg-indigo-50 p-4">
                        <p className="text-sm font-semibold text-indigo-900">
                          Choose activity schedule
                        </p>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">
                              Start time
                            </label>
                            <input
                              type="datetime-local"
                              min={toLocalDateTime(tripStartDate)}
                              max={toLocalDateTime(tripEndDate)}
                              value={implementationTimes.startAt}
                              onChange={(event) =>
                                setImplementationTimes({
                                  ...implementationTimes,
                                  startAt: event.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">
                              End time
                            </label>
                            <input
                              type="datetime-local"
                              min={toLocalDateTime(tripStartDate)}
                              max={toLocalDateTime(tripEndDate)}
                              value={implementationTimes.endAt}
                              onChange={(event) =>
                                setImplementationTimes({
                                  ...implementationTimes,
                                  endAt: event.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() =>
                              handleImplement(proposal.id)
                            }
                            disabled={saving}
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            {saving
                              ? "Adding..."
                              : "Confirm & Add"}
                          </button>

                          <button
                            onClick={() =>
                              setImplementingId(null)
                            }
                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
