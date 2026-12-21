
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getProfile, type AuthUser } from "@/lib/auth";
import { getTripById, type Trip } from "@/lib/trips";
import ItinerarySection from "@/components/ItinerarySection";
import ProposalsSection from "@/components/ProposalsSection";
import InviteMemberSection from "@/components/InviteMemberSection";
import NotificationBell from "@/components/NotificationBell";
import TravelFilesSection from "@/components/TravelFilesSection";

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function TripDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f8f9fc]">
          <p className="text-sm text-gray-500">
            Loading trip details...
          </p>
        </main>
      }
    >
      <TripDetailContent />
    </Suspense>
  );
}

function TripDetailContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const tripId = params.id;

  const [user, setUser] = useState<AuthUser | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isUpcoming, setIsUpcoming] = useState<boolean | null>(null);

  useEffect(() => {
    async function loadTrip() {
      try {
        const profile = await getProfile();
        setUser(profile);

        const tripData = await getTripById(tripId);
        setTrip(tripData);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const endDate = new Date(tripData.endDate);
        setIsUpcoming(endDate >= today);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load trip.";

        if (
          message === "You are not logged in." ||
          message.toLowerCase().includes("unauthorized")
        ) {
          localStorage.removeItem("tripsync_token");
          localStorage.removeItem("tripsync_user");
          router.replace("/login");
          return;
        }

        setError(message);
      } finally {
        setLoading(false);
      }
    }

    if (tripId) {
      loadTrip();
    }
  }, [tripId, router]);

  function handleActivitiesChange(count: number) {
    setTrip((currentTrip) => {
        if (!currentTrip) return currentTrip;

        return {
        ...currentTrip,
        _count: {
            ...currentTrip._count,
            activities: count,
        },
        };
    });
    }

  function handleLogout() {
    localStorage.removeItem("tripsync_token");
    localStorage.removeItem("tripsync_user");
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f9fc]">
        <p className="text-sm text-gray-500">
          Loading trip details...
        </p>
      </main>
    );
  }

  if (error || !trip || !user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f8f9fc] p-6">
        <div className="text-4xl">😕</div>
        <h1 className="text-xl font-semibold text-gray-800">
          Unable to open this trip
        </h1>
        <p className="text-sm text-gray-500">
          {error || "Trip not found."}
        </p>
        <button
          onClick={() => router.push("/")}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Back to dashboard
        </button>
      </main>
    );
  }

  const isOwner = trip.ownerId === user.id;

  return (
    <main className="min-h-screen bg-[#f8f9fc]">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4 md:px-10">
        <a
          href="/"
          className="text-2xl font-bold tracking-tight text-gray-900"
        >
          Trip<span className="text-indigo-600">Sync</span>
        </a>

        <div className="flex items-center gap-4">
            <NotificationBell />

            <span className="hidden text-sm text-gray-600 sm:block">
                {user.name}
            </span>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f9ddcd] font-semibold text-gray-700">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <button
            onClick={handleLogout}
            className="text-sm text-gray-500 hover:text-red-600"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        <button
          onClick={() => router.push("/")}
          className="mb-6 text-sm font-medium text-gray-500 hover:text-indigo-600"
        >
          ← Back to dashboard
        </button>

        {/* Trip heading */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="relative flex min-h-52 items-center justify-center bg-gradient-to-br from-indigo-100 via-purple-100 to-orange-100">
            <span className="text-7xl">✈️</span>

            <span className="absolute right-6 top-5 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-indigo-700">
              {isUpcoming ? "Upcoming trip" : "Past trip"}
            </span>
          </div>

          <div className="p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="mb-2 text-sm font-medium text-indigo-600">
                  YOUR TRIP
                </p>

                <h1 className="text-3xl font-bold text-gray-900">
                  {trip.title}
                </h1>

                <p className="mt-2 text-gray-500">
                  ⌖ {trip.destination}
                </p>
              </div>

              <span className="rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
                {isOwner ? "OWNER" : "MEMBER"}
              </span>
            </div>

            <div className="mt-7 grid gap-5 border-t border-gray-100 pt-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  Start date
                </p>
                <p className="mt-1 font-semibold text-gray-800">
                  {formatDate(trip.startDate)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  End date
                </p>
                <p className="mt-1 font-semibold text-gray-800">
                  {formatDate(trip.endDate)}
                </p>
              </div>
            </div>

            {trip.description && (
              <div className="mt-6 border-t border-gray-100 pt-6">
                <h2 className="mb-2 font-semibold text-gray-800">
                  About this trip
                </h2>

                <p className="whitespace-pre-wrap text-sm leading-6 text-gray-600">
                  {trip.description}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Trip statistics */}
        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Members</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {trip.members?.length ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">
              Itinerary activities
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {trip._count?.activities ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Proposals</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {trip._count?.proposals ?? 0}
            </p>
          </div>
        </section>

        {/* Members */}
        <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Travel buddies
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                People joining this adventure.
              </p>
            </div>

            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-600">
              {trip.members?.length ?? 0} members
            </span>
          </div>

          {trip.members && trip.members.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {trip.members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                      {member.user.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-800">
                        {member.user.name}
                        {member.userId === user.id && (
                          <span className="ml-2 text-xs text-gray-400">
                            (You)
                          </span>
                        )}
                      </p>

                      <p className="truncate text-xs text-gray-500">
                        {member.user.email}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                      member.role === "OWNER"
                        ? "bg-orange-50 text-orange-600"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-gray-500">
              No members found.
            </p>
          )}
        </section>

        {/* Invite Members */}
        <InviteMemberSection
        tripId={trip.id}
        isOwner={isOwner}
        />

        <ItinerarySection tripId={trip.id} onActivitiesChange={handleActivitiesChange}/>

        <ProposalsSection
        tripId={trip.id}
        userId={user.id}
        isOwner={isOwner}
        tripStartDate={trip.startDate}
        tripEndDate={trip.endDate}
        />

        <TravelFilesSection
        tripId={trip.id}
        userId={user.id}
        />
      </div>
    </main>
  );
}
