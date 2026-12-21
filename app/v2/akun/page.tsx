import Link from "next/link";
import AthleteAvatar from "../../components/AthleteAvatar";
import {
  requireUser,
  getAccessibleAthleteIds,
} from "../../lib/auth";

import {
  getAthletesV2,
  getAthleteHistoryV2,
  getRankingsV2,
  getAdminDashboardV2,
  getCoachDashboardV2,
} from "../../lib/db-v2";

export const dynamic = "force-dynamic";

const roleLabels = {
  admin: "Admin",
  coach: "Pelatih",
  athlete: "Atlet",
};

type StatCard = {
  label: string;
  value: string | number;
};

export default async function AccountPage() {
  const user = await requireUser();

  const allowedIds = getAccessibleAthleteIds(user);

  const athletes =
    user.role === "admin"
      ? []
      : getAthletesV2().filter(
          (athlete) => allowedIds?.has(athlete.id)
        );

  let statistics: StatCard[] = [];

  if (user.role === "admin") {
    const stats = getAdminDashboardV2();

    statistics = [
      {
        label: "Total Atlet",
        value: stats.athletes,
      },
      {
        label: "Total Event",
        value: stats.events,
      },
      {
        label: "Total Pertandingan",
        value: stats.matches,
      },
      {
        label: "Total Pengguna",
        value: stats.users,
      },
    ];
  }

  if (user.role === "coach") {
    const stats = getCoachDashboardV2(user.id);

    statistics = [
      {
        label: "Atlet Binaan",
        value: stats.athletes,
      },
      {
        label: "Pertandingan Atlet Binaan",
        value: stats.matches,
      },
      {
        label: "Evaluasi Saya",
        value: stats.evaluations,
      },
    ];
  }

  if (user.role === "athlete") {
    const athlete = athletes[0];

    const history = athlete
      ? getAthleteHistoryV2(athlete.id)
      : [];

    const totalMatches = history.reduce(
      (sum, event) => sum + event.match_count,
      0
    );

    const wins = history.reduce(
      (sum, event) => sum + event.wins,
      0
    );

    const ranking =
      athlete && athlete.category_id !== null
        ? getRankingsV2(athlete.category_id).find(
            (item) => item.athlete_id === athlete.id
          )
        : undefined;

    statistics = [
      {
        label: "Ranking Kategori Aktif",
        value: ranking ? `#${ranking.ranking}` : "—",
      },
      {
        label: "Total Poin Ranking",
        value: ranking?.total_points ?? "—",
      },
      {
        label: "Total Pertandingan",
        value: totalMatches,
      },
      {
        label: "Persentase Kemenangan",
        value:
          totalMatches > 0
            ? `${((wins / totalMatches) * 100).toFixed(1)}%`
            : "—",
      },
    ];
  }

  const displayedAthletes =
    user.role === "coach"
      ? athletes.slice(0, 2)
      : athletes;

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-3xl font-bold">
          Dasbor {roleLabels[user.role]}
        </h1>

        <p className="mt-2 text-slate-400">
          Selamat datang, {user.username}.
        </p>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((stat) => (
          <article
            key={stat.label}
            className="rounded-xl border border-slate-800 bg-[#131827] p-6"
          >
            <p className="text-sm text-slate-400">
              {stat.label}
            </p>

            <p className="mt-3 text-4xl font-bold">
              {stat.value}
            </p>
          </article>
        ))}
      </section>

      {user.role === "admin" && (
        <section className="mt-8 rounded-xl bg-[#131827] p-6">
          <h2 className="mb-5 text-xl font-bold">
            Akses Cepat
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                label: "Manajemen Atlet",
                href: "/v2/atlet",
              },
              {
                label: "Manajemen Event",
                href: "/v2/event",
              },
              {
                label: "Manajemen Pengguna",
                href: "/v2/pengguna",
              },
              {
                label: "Penugasan Atlet",
                href: "/v2/pengguna/penugasan",
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-slate-700 p-4 hover:border-blue-500 hover:bg-slate-800"
              >
                {item.label} →
              </Link>
            ))}
          </div>
        </section>
      )}

      {user.role !== "admin" && (
        <section
          id="atlet-binaan"
          className="mt-8 rounded-xl bg-[#131827] p-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              {user.role === "coach"
                ? `Atlet Binaan (${athletes.length})`
                : "Profil Saya"}
            </h2>

            {user.role === "coach" && (
              <Link
                href="/v2/atlet-binaan"
                className="text-sm font-medium text-blue-400 hover:underline"
              >
                Lihat Semua Atlet Binaan →
              </Link>
            )}
          </div>

          {displayedAthletes.length === 0 && (
            <p className="text-slate-400">
              Belum ada atlet yang terhubung.
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {displayedAthletes.map((athlete) => (
              <article
                key={athlete.id}
                className="rounded-xl border border-slate-700 bg-[#050816] p-5"
              >
                <AthleteAvatar
                  athleteId={athlete.id}
                  name={athlete.name}
                  photoPath={athlete.photo_path}
                  size={64}
                />

                <h3 className="mt-4 text-xl font-semibold">
                  {athlete.name}
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  {athlete.category_name}
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    href={`/v2/atlet/${athlete.id}`}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold"
                  >
                    Lihat Profil dan Performa
                  </Link>

                  <Link
                    href={`/v2/atlet/${athlete.id}/evaluasi`}
                    className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium"
                  >
                    Evaluasi Pelatih
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}