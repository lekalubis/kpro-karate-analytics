import Link from "next/link";
import { getAthletes, getMatches } from "./lib/db";
import { calculateAnalytics } from "./lib/analytics";
import PerformanceCharts from "./components/PerformanceCharts";

export const dynamic = "force-dynamic";

type DashboardProps = {
  searchParams: Promise<{
    atlet?: string | string[];
  }>;
};

export default async function Home({
  searchParams,
}: DashboardProps) {
  const params = await searchParams;

  const athletes = getAthletes();
  const allMatches = getMatches();

  const selectedAthlete = athletes.find(
    (athlete) => String(athlete.id) === params.atlet
  );

  const matches = selectedAthlete
    ? allMatches.filter(
        (match) => match.athlete_id === selectedAthlete.id
      )
    : allMatches;

  const stats = calculateAnalytics(matches);

  const format = (value: number | null) =>
    value === null
      ? "—"
      : new Intl.NumberFormat("id-ID", {
          maximumFractionDigits: 1,
        }).format(value);

  const percent = (value: number | null) =>
    value === null ? "—" : `${format(value)}%`;

  const cards = [
    {
      label: "Total Pertandingan",
      value: stats.totalMatches,
      detail: `${stats.wins} menang · ${stats.losses} kalah`,
    },
    {
      label: "Persentase Kemenangan",
      value: percent(stats.winRate),
      detail: "Win rate",
    },
    {
      label: "Total Poin Masuk",
      value: stats.totalScored,
      detail: "Points scored",
    },
    {
      label: "Total Poin Lawan",
      value: stats.totalConceded,
      detail: "Points conceded",
    },
    {
      label: "Selisih Poin",
      value: stats.pointDifferential > 0
        ? `+${stats.pointDifferential}`
        : stats.pointDifferential,
      detail: "Point differential",
    },
    {
      label: "Rata-rata Poin Masuk",
      value: format(stats.averageScored),
      detail: "Per pertandingan",
    },
    {
      label: "Rata-rata Poin Lawan",
      value: format(stats.averageConceded),
      detail: "Per pertandingan",
    },
    {
      label: "Proporsi Poin",
      value: percent(stats.pointShare),
      detail: "Dari keseluruhan poin",
    },
  ];

  return (
    <main className="min-h-screen mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">

      <h1 className="text-3xl font-bold">
        Analitik Performa Karate
      </h1>

      <p className="mt-2 text-gray-400">
        Dasbor performa atlet — Data simulasi
      </p>

      <form
        action="/"
        method="get"
        className="mt-6 flex flex-wrap items-center gap-3"
      >
        <label htmlFor="atlet">Filter Atlet:</label>

        <select
          id="atlet"
          name="atlet"
          defaultValue={selectedAthlete?.id ?? ""}
          className="rounded-lg border border-gray-700 bg-[#131827] p-3"
        >
          <option value="">Seluruh Atlet</option>

          {athletes.map((athlete) => (
            <option key={athlete.id} value={athlete.id}>
              {athlete.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-5 py-3"
        >
          Tampilkan
        </button>

        <Link href="/" className="text-gray-400">
          Reset Filter
        </Link>
      </form>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl bg-[#131827] p-6"
          >
            <p className="text-gray-400">{card.label}</p>
            <p className="mt-2 text-4xl font-bold">
              {card.value}
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {card.detail}
            </p>
          </div>
        ))}
      </div>
<PerformanceCharts
  matches={matches}
  wins={stats.wins}
  losses={stats.losses}
/>
      <div className="mt-8 overflow-x-auto rounded-xl bg-[#131827] p-6">
        <h2 className="mb-6 text-xl font-bold">
          Riwayat Pertandingan
        </h2>

        <table className="w-full text-left">
          <thead className="text-gray-400">
            <tr className="border-b border-gray-700">
              <th className="p-3">Tanggal</th>
              <th className="p-3">Atlet</th>
              <th className="p-3">Lawan</th>
              <th className="p-3">Kejuaraan</th>
              <th className="p-3">Skor</th>
              <th className="p-3">Hasil</th>
            </tr>
          </thead>

          <tbody>
            {matches.map((match) => (
              <tr
                key={match.id}
                className="border-b border-gray-800"
              >
                <td className="p-3">{match.match_date}</td>
                <td className="p-3">{match.athlete_name}</td>
                <td className="p-3">{match.opponent}</td>
                <td className="p-3">{match.event}</td>
                <td className="p-3">
                  {match.scored} - {match.conceded}
                </td>
                <td className={`p-3 ${
                  match.result === "W"
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {match.result === "W" ? "Menang" : "Kalah"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {matches.length === 0 && (
          <p className="py-8 text-center text-gray-400">
            Belum ada data pertandingan untuk atlet ini.
          </p>
        )}
      </div>
    </main>
  );
}