import Link from "next/link";
import { notFound } from "next/navigation";
import PerformanceCharts from "./PerformanceCharts";
import {
  getAthletesV2,
  getAthleteHistoryV2,
  getAthletePerformanceV2,
} from "../../../lib/db-v2";
import { getRankingsV2 } from "../../../lib/db-v2";
import { requireAthleteAccess } from "../../../lib/auth";
import AthleteAvatar from "../../../components/AthleteAvatar";

export const dynamic = "force-dynamic";

const medalLabels = new Map([
  ["GOLD", "Emas"],
  ["SILVER", "Perak"],
  ["BRONZE", "Perunggu"],
  ["NONE", "Tanpa Medali"],
]);

function calculateAge(birthDate: string) {
  if (!birthDate) return null;

  const [year, month, day] = birthDate
    .split("-")
    .map(Number);

  if (!year || !month || !day) return null;

  const today = new Date();

  let age = today.getFullYear() - year;

  if (
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month &&
      today.getDate() < day)
  ) {
    age--;
  }

  return age >= 0 ? age : null;
}

export default async function AthleteProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const athleteId = Number(id);
  const user = await requireAthleteAccess(athleteId);

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    notFound();
  }

  const athlete = getAthletesV2().find(
    item => item.id === athleteId
  );

  if (!athlete) {
    notFound();
  }

  const history = getAthleteHistoryV2(athleteId);
  const performance = getAthletePerformanceV2(athleteId);
  const age = calculateAge(athlete.birth_date);

  const totals = history.reduce(
    (acc, event) => ({
      matches: acc.matches + event.match_count,
      wins: acc.wins + event.wins,
      losses: acc.losses + event.losses,
      scored: acc.scored + event.total_scored,
      conceded: acc.conceded + event.total_conceded,
    }),
    {
      matches: 0,
      wins: 0,
      losses: 0,
      scored: 0,
      conceded: 0,
    }
  );

  const winRate =
    totals.matches > 0
      ? `${((totals.wins / totals.matches) * 100).toFixed(1)}%`
      : "—";

  const categoryRanking =
    athlete.category_id !== null
      ? getRankingsV2(athlete.category_id).find(
          (row) => row.athlete_id === athlete.id
        )
      : undefined;

  const rankingHistory = history.filter(
    event =>
      event.category_id === athlete.category_id &&
      event.ranking_points !== null
  );

  const rankingPoints = rankingHistory.reduce(
    (total, event) =>
      total + (event.ranking_points ?? 0),
    0
  );

  const initials = athlete.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join("");

  const biodata = [
    {
      label: "ID Atlet",
      value: athlete.athlete_code,
    },
    {
      label: "Tanggal Lahir",
      value: athlete.birth_date,
    },
    {
      label: "Usia",
      value: age === null ? "—" : `${age} tahun`,
    },
    {
      label: "Kewarganegaraan",
      value: athlete.nationality,
    },
    {
      label: "Perguruan",
      value: athlete.dojo,
    },
    {
      label: "Pengcab / Klub",
      value: athlete.club,
    },
    {
      label: "Pengprov",
      value: athlete.province,
    },
    {
      label: "Kategori Aktif",
      value: athlete.category_name,
    },
  ];

  const statistics = [
    { label: "Total Pertandingan", value: totals.matches },
    { label: "Menang", value: totals.wins },
    { label: "Kalah", value: totals.losses },
    { label: "Persentase Kemenangan", value: winRate },
    { label: "Poin Memasukkan", value: totals.scored },
    { label: "Poin Kemasukan", value: totals.conceded },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-[1400px] p-6">
      <Link
        href="/v2/atlet"
        className="text-blue-400 hover:underline"
      >
        ← Kembali ke Daftar Atlet
      </Link>

      <section className="mt-6 rounded-xl bg-[#131827] p-6">
        <div className="flex flex-wrap items-center gap-6">
           <AthleteAvatar
              athleteId={athlete.id}
              name={athlete.name}
              photoPath={athlete.photo_path}
              size={128}
           />

          <div>
            <p className="text-sm text-slate-400">
              {athlete.athlete_code}
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              {athlete.name}
            </h1>

            <p className="mt-2 text-blue-400">
              {athlete.category_name}
            </p>

            <p className="mt-1 text-slate-400">
              {athlete.nationality} — {athlete.province}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 border-t border-slate-800 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {biodata.map(item => (
            <div key={item.label}>
              <p className="text-sm text-slate-400">
                {item.label}
              </p>

              <p className="mt-2 font-semibold">
                {item.value || "—"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-blue-900 bg-blue-950/20 p-6">
        <h2 className="mb-5 text-lg font-semibold text-blue-300">
          Ranking Kategori Aktif
        </h2>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-slate-400">
              Posisi Ranking
            </p>

            <p className="mt-2 text-4xl font-bold text-blue-400">
              {categoryRanking
                ? `#${categoryRanking.ranking}`
                : "—"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Total Poin Ranking
            </p>

            <p className="mt-2 text-4xl font-bold">
              {rankingHistory.length > 0
                ? rankingPoints
                : "—"}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-blue-900 pt-4">
          <p className="text-sm text-slate-400">
            {athlete.category_name ?? "Belum memiliki kategori"}
          </p>

          {athlete.category_id !== null && (
            <Link
              href={`/v2/ranking?category=${athlete.category_id}`}
              className="mt-3 inline-block text-sm text-blue-400 hover:underline"
            >
              Lihat ranking kategori →
            </Link>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">
          Ringkasan Performa
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Akumulasi pertandingan dari seluruh event dan kategori.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statistics.map(stat => (
            <div
              key={stat.label}
              className="rounded-xl bg-[#131827] p-5"
            >
              <p className="text-sm text-slate-400">
                {stat.label}
              </p>

              <p className="mt-3 text-3xl font-bold">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {user.role !== "admin" && (
  <div className="mt-6">
    <Link
      href={`/v2/atlet/${athleteId}/evaluasi`}
      className="inline-block rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
    >
      Evaluasi Pelatih
    </Link>
  </div>
)}
    {user.role === "admin" && (
  <div className="mt-6">
    <Link
      href={`/v2/atlet/${athleteId}/kelola-foto`}
      className="inline-block rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold"
    >
      Kelola Foto Profil
    </Link>
  </div>
)}
      <PerformanceCharts matches={performance} />

      <section className="mt-8 overflow-x-auto rounded-xl bg-[#131827] p-6">
        <h2 className="mb-5 text-xl font-bold">
          Riwayat Event ({history.length})
        </h2>

        <table className="w-full text-left">
          <thead className="border-b border-slate-700 text-slate-400">
            <tr>
              <th className="p-3">Kejuaraan</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Tanggal</th>
              <th className="p-3">Pertandingan</th>
              <th className="p-3">Medali</th>
              <th className="p-3">Poin Ranking</th>
            </tr>
          </thead>

          <tbody>
            {history.map(event => (
              <tr
                key={event.id}
                className="border-b border-slate-800"
              >
                <td className="p-3">
                  <Link
                    href={`/v2/atlet/${athleteId}/event/${event.id}`}
                    className="font-semibold text-blue-400 hover:underline"
                  >
                    {event.event_name}
                  </Link>

                  <p className="mt-1 text-xs text-slate-400">
                    {event.location}
                  </p>
                </td>

                <td className="p-3">
                  {event.category_name}
                </td>

                <td className="p-3">
                  {event.start_date}
                </td>

                <td className="p-3">
                  {event.match_count}
                </td>

                <td className="p-3">
                  {medalLabels.get(event.medal ?? "") ??
                    "Belum dicatat"}
                </td>

                <td className="p-3 font-semibold">
                  {event.ranking_points ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {history.length === 0 && (
          <p className="py-8 text-center text-slate-400">
            Atlet belum memiliki riwayat event.
          </p>
        )}
      </section>
    </main>
  );
}