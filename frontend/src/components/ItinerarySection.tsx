
"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ActivityData,
  getActivities,
  createActivity,
  updateActivity,
  deleteActivity,
} from "@/lib/itinerary";

interface Props {
  tripId: string;
  onActivitiesChange?: (count: number) => void;
}

const emptyForm = {
  title: "",
  location: "",
  description: "",
  startTime: "",
  endTime: "",
};

function toLocalDateTime(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ItinerarySection({
  tripId,
  onActivitiesChange,
}: Props) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  async function loadActivities() {
    try {
      setLoading(true);
      const data = await getActivities(tripId);
      setActivities(data);
      onActivitiesChange?.(data.length);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load itinerary.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadActivities();
  }, [tripId]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function openEditForm(activity: Activity) {
    setEditingId(activity.id);
    setForm({
      title: activity.title,
      location: activity.location,
      description: activity.description || "",
      startTime: toLocalDateTime(activity.startAt),
      endTime: toLocalDateTime(activity.endAt),
    });
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");

    if (
      new Date(form.endTime) <= new Date(form.startTime)
    ) {
      setError("End time must be after start time.");
      return;
    }

    const data: ActivityData = {
      title: form.title.trim(),
      location: form.location.trim(),
      description: form.description.trim(),
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateActivity(tripId, editingId, data);
      } else {
        await createActivity(tripId, data);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadActivities();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save activity.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(activityId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this activity?",
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteActivity(tripId, activityId);
      await loadActivities();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete activity.",
      );
    }
  }

  const groupedActivities = activities.reduce<
    Record<string, Activity[]>
  >((groups, activity) => {
    const date = formatDate(activity.startAt);

    if (!groups[date]) {
      groups[date] = [];
    }

    groups[date].push(activity);
    return groups;
  }, {});

  return (
    <section className="mt-8">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Itinerary
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Plan your activities together.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Add Activity
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 space-y-4 rounded-2xl border border-gray-200 bg-white p-5"
        >
          <h3 className="font-semibold text-gray-900">
            {editingId ? "Edit Activity" : "New Activity"}
          </h3>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Activity title
            </label>
            <input
              required
              maxLength={100}
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
              placeholder="e.g. Visit the beach"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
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
              onChange={(e) =>
                setForm({ ...form, location: e.target.value })
              }
              placeholder="e.g. Kuta Beach"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Description (optional)
            </label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({
                  ...form,
                  description: e.target.value,
                })
              }
              placeholder="Add some details..."
              rows={2}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Start time
              </label>
              <input
                required
                type="datetime-local"
                value={form.startTime}
                onChange={(e) =>
                  setForm({
                    ...form,
                    startTime: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                End time
              </label>
              <input
                required
                type="datetime-local"
                value={form.endTime}
                onChange={(e) =>
                  setForm({
                    ...form,
                    endTime: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Add Activity"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setError("");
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
          Loading itinerary...
        </p>
      ) : activities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center">
          <p className="text-3xl">🗓️</p>
          <h3 className="mt-3 font-semibold text-gray-800">
            No activities yet
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Start planning your trip by adding an activity.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedActivities).map(
            ([date, dayActivities]) => (
              <div key={date}>
                <h3 className="mb-3 text-sm font-bold text-gray-700">
                  {date}
                </h3>

                <div className="space-y-3">
                  {dayActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="rounded-xl border border-gray-200 bg-white p-4"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-indigo-600">
                            {formatTime(activity.startAt)} –{" "}
                            {formatTime(activity.endAt)}
                          </p>

                          <h4 className="mt-1 font-semibold text-gray-900">
                            {activity.title}
                          </h4>

                          <p className="mt-1 text-sm text-gray-600">
                            📍 {activity.location}
                          </p>

                          {activity.description && (
                            <p className="mt-2 text-sm text-gray-500">
                              {activity.description}
                            </p>
                          )}

                          {activity.createdBy && (
                            <p className="mt-2 text-xs text-gray-400">
                              Added by {activity.createdBy.name}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 gap-2">
                          <button
                            onClick={() =>
                              openEditForm(activity)
                            }
                            className="h-fit rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() =>
                              handleDelete(activity.id)
                            }
                            className="h-fit rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </section>
  );
}
