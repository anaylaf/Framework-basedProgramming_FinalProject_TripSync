
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getProfile, type AuthUser } from "@/lib/auth";
import { getTrips, type Trip } from "@/lib/trips";
import NotificationBell from "@/components/NotificationBell";

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDateOnly(date: string | Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All trips");
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      // Set today's date regardless of API success or failure.
      setToday(getDateOnly(new Date()));

      try {
        const profile = await getProfile();
        setUser(profile);

        const tripData = await getTrips();
        setTrips(tripData);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load dashboard.";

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

    loadDashboard();
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("tripsync_token");
    localStorage.removeItem("tripsync_user");
    router.replace("/login");
  }

  const filteredTrips = useMemo(() => {
    if (!today) return [];

    return trips.filter((trip) => {
      const matchesSearch =
        trip.title.toLowerCase().includes(search.toLowerCase()) ||
        trip.destination.toLowerCase().includes(search.toLowerCase());

      const endDate = getDateOnly(trip.endDate);
      const isUpcoming = endDate >= today;

      const matchesFilter =
        activeFilter === "All trips" ||
        (activeFilter === "Upcoming" && isUpcoming) ||
        (activeFilter === "Past" && !isUpcoming);

      return matchesSearch && matchesFilter;
    });
  }, [trips, search, activeFilter, today]);

  const upcomingTrips = today
    ? trips.filter(
        (trip) => getDateOnly(trip.endDate) >= today,
      ).length
    : 0;

  const totalTravelBuddies = trips.reduce(
    (total, trip) => total + (trip.members?.length ?? 0),
    0,
  );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f9fc]">
        <p className="text-sm text-gray-500">
          Loading your dashboard...
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f9fc] p-6">
        <div className="text-center">
          <p className="text-sm text-red-500">
            {error || "Unable to load your profile."}
          </p>

          <button
            onClick={() => router.push("/login")}
            className="mt-4 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to login
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f9fc]">
      {/* Navigation */}
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Trip<span className="text-indigo-600">Sync</span>
          </h1>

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
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Welcome */}
        <section className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-medium text-indigo-600">
              YOUR TRAVEL SPACE
            </p>

            <h2 className="text-3xl font-bold text-gray-900">
              Good morning, {user.name}!
            </h2>

            <p className="mt-2 text-gray-500">
              Ready to plan your next adventure?
            </p>
          </div>

          <button
            onClick={() => router.push("/trips/new")}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            + Create new trip
          </button>
        </section>

        {/* Statistics */}
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Total trips</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {trips.length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Upcoming trips</p>
            <p className="mt-2 text-3xl font-bold text-indigo-600">
              {upcomingTrips}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Travel buddies</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {totalTravelBuddies}
            </p>
          </div>
        </section>

        {/* Trips */}
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                My trips
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                All your travel plans in one place.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {["All trips", "Upcoming", "Past"].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    activeFilter === filter
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-gray-600 hover:bg-indigo-50"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {/* Search */}
          <div className="mb-5">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search trips by name or destination..."
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {filteredTrips.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center">
              <div className="mb-4 text-5xl">✈️</div>

              <h3 className="text-lg font-semibold text-gray-900">
                {trips.length === 0
                  ? "No trips yet"
                  : "No matching trips"}
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {trips.length === 0
                  ? "Start planning your first adventure!"
                  : "Try another search or filter."}
              </p>

              {trips.length === 0 && (
                <button
                  onClick={() => router.push("/trips/new")}
                  className="mt-5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Create your first trip
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredTrips.map((trip) => (
                <article
                  key={trip.id}
                  className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex h-36 items-center justify-center bg-gradient-to-br from-indigo-100 via-purple-100 to-orange-100">
                    <span className="text-6xl">✈️</span>
                  </div>

                  <div className="p-5">
                    <h3 className="text-lg font-bold text-gray-900">
                      {trip.title}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      ⌖ {trip.destination}
                    </p>

                    <div className="mt-4 space-y-2 text-xs text-gray-500">
                      <p>
                        📅 {formatDate(trip.startDate)} –{" "}
                        {formatDate(trip.endDate)}
                      </p>

                      <p>
                        👥 {trip.members?.length ?? 0} members
                      </p>
                    </div>

                    <button
                      onClick={() =>
                        router.push(`/trips/${trip.id}`)
                      }
                      className="mt-5 w-full rounded-lg bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
                    >
                      Open trip →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
