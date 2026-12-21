import Link from "next/link";
import { notFound } from "next/navigation";
import PerformanceCharts from "../../PerformanceCharts";
import {
  getAthletesV2,
  getAthleteHistoryV2,
  getAthleteEntryMatchesV2,
  getAthletePerformanceV2,
} from "../../../../../lib/db-v2";
import { requireAthleteAccess } from "../../../../../lib/auth";

export const dynamic = "force-dynamic";

const medalLabels = new Map([
  ["GOLD", "Emas"],
  ["SILVER", "Perak"],
  ["BRONZE", "Perunggu"],
  ["NONE", "Tanpa Medali"],
]);

const decisionLabels = new Map([
  ["SCORE", "Skor"],
  ["TIEBREAK", "Keputusan Skor Imbang"],
  ["DISQUALIFICATION", "Diskualifikasi"],
  ["OTHER", "Keputusan Lainnya"],
]);

function percentage(value: number, total: number) {
  return total > 0
    ? `${((value / total) * 100).toFixed(1)}%`
    : "—";
}

export default async function AthleteEventPage({
  params,
}: {
  params: Promise<{ id: string; entryId: string }>;
}) {
  const p = await params;

  const athleteId = Number(p.id);
  await requireAthleteAccess(athleteId);
  const entryId = Number(p.entryId);

  if (
    !Number.isSafeInteger(athleteId) || athleteId <= 0 ||
    !Number.isSafeInteger(entryId) || entryId <= 0
  ) {
    notFound();
  }

  const athlete = getAthletesV2().find(
    item => item.id === athleteId
  );

  const event = getAthleteHistoryV2(athleteId).find(
    item => item.id === entryId
  );

  if (!athlete || !event) {
    notFound();
  }

  const matches = getAthleteEntryMatchesV2(
    athleteId, entryId
  );
  const performance = getAthletePerformanceV2(
  athleteId, entryId
  );

  const summary = [
    {
      label: "Total Pertandingan",
      value: event.match_count,
    },
    {
      label: "Menang",
      value: event.wins,
    },
    {
      label: "Kalah",
      value: event.losses,
    },
    {
      label: "Persentase Kemenangan",
      value: percentage(event.wins, event.match_count),
    },
    {
      label: "Poin Memasukkan",
      value: event.total_scored,
    },
    {
      label: "Poin Kemasukan",
      value: event.total_conceded,
    },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-[1200px] p-6">

      <Link
        href={`/v2/atlet/${athleteId}`}
        className="text-blue-400 hover:underline"
      >
        ← Kembali ke Profil Atlet
      </Link>

      <section className="mt-6 rounded-xl bg-[#131827] p-6">

        <p className="text-sm text-blue-400">
          {athlete.name}
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          {event.event_name}
        </h1>

        <p className="mt-2 text-slate-400">
          {event.category_name}
        </p>

        <p className="mt-1 text-sm text-slate-400">
          {event.location} · {event.start_date}
          {event.end_date && ` — ${event.end_date}`}
        </p>

        <div className="mt-6 grid gap-4 border-t border-slate-800 pt-5 sm:grid-cols-2">

          <div>
            <p className="text-sm text-slate-400">
              Perolehan Medali
            </p>

            <p className="mt-2 text-2xl font-bold">
              {medalLabels.get(event.medal ?? "") ??
                "Belum dicatat"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Poin Ranking
            </p>

            <p className="mt-2 text-2xl font-bold">
              {event.ranking_points ?? "—"}
            </p>
          </div>

        </div>
      </section>

      <section className="mt-8">

        <h2 className="mb-4 text-xl font-bold">
          Performa pada Event
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {summary.map(item => (
            <div
              key={item.label}
              className="rounded-xl bg-[#131827] p-5"
            >
              <p className="text-sm text-slate-400">
                {item.label}
              </p>

              <p className="mt-3 text-3xl font-bold">
                {item.value}
              </p>
            </div>
          ))}

        </div>
      </section>
          <PerformanceCharts matches={performance} />
      <section className="mt-8">

        <h2 className="mb-5 text-xl font-bold">
          Riwayat Pertandingan ({matches.length})
        </h2>

        <div className="space-y-4">

          {matches.map(match => {

            const totalFor =
              match.yuko_for +
              match.wazaari_for +
              match.ippon_for;

            const totalAgainst =
              match.yuko_against +
              match.wazaari_against +
              match.ippon_against;

            const techniques = [
              {
                label: "Yuko",
                scored: match.yuko_for,
                conceded: match.yuko_against,
              },
              {
                label: "Waza-ari",
                scored: match.wazaari_for,
                conceded: match.wazaari_against,
              },
              {
                label: "Ippon",
                scored: match.ippon_for,
                conceded: match.ippon_against,
              },
            ];

            return (
              <div
                key={match.id}
                className="rounded-xl bg-[#131827] p-6"
              >

                <div className="flex flex-wrap items-center justify-between gap-4">

                  <div>
                    <p className="text-sm text-slate-400">
                      {match.round_name} · {match.match_date}
                    </p>

                    <h3 className="mt-2 text-lg font-bold">
                      vs {match.opponent_name}
                    </h3>

                    <p className={`mt-1 text-sm ${
                      match.side === "AKA"
                        ? "text-red-400"
                        : "text-blue-400"
                    }`}>
                      Posisi Atlet: {match.side}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-3xl font-bold">
                      {match.scored} - {match.conceded}
                    </p>

                    <p className={`mt-2 font-semibold ${
                      match.result === "W"
                        ? "text-green-400"
                        : "text-red-400"
                    }`}>
                      {match.result === "W" ? "Menang" : "Kalah"}
                    </p>
                  </div>

                </div>

                <details className="mt-5 border-t border-slate-800 pt-4">

                  <summary className="cursor-pointer text-blue-400">
                    Lihat Detail Pertandingan
                  </summary>

                  <div className="mt-5">

                    <p className="text-sm text-slate-400">
                      Jenis Keputusan: {
                        decisionLabels.get(match.decision_type)
                      }
                    </p>

                    <div className="mt-4 overflow-x-auto">

                      <table className="w-full text-center">

                        <thead className="text-slate-400">
                          <tr>
                            <th className="p-3 text-left">Teknik</th>
                            <th className="p-3">Memasukkan</th>
                            <th className="p-3">Persentase</th>
                            <th className="p-3">Kemasukan</th>
                            <th className="p-3">Persentase</th>
                          </tr>
                        </thead>

                        <tbody>
                          {techniques.map(technique => (
                            <tr
                              key={technique.label}
                              className="border-t border-slate-800"
                            >

                              <td className="p-3 text-left">
                                {technique.label}
                              </td>

                              <td className="p-3 text-green-400">
                                {technique.scored}
                              </td>

                              <td className="p-3">
  <div className="mx-auto max-w-[120px]">
    {percentage(technique.scored, totalFor)}

    <div className="mt-2 h-2 rounded-full bg-slate-800">
      <div
        className="h-full rounded-full bg-green-600"
        style={{
          width: `${totalFor > 0
            ? (technique.scored / totalFor) * 100
            : 0}%`,
        }}
      />
    </div>
  </div>
</td>

                              <td className="p-3 text-red-400">
                                {technique.conceded}
                              </td>

                              <td className="p-3">
  <div className="mx-auto max-w-[120px]">
    {percentage(technique.conceded, totalAgainst)}

    <div className="mt-2 h-2 rounded-full bg-slate-800">
      <div
        className="h-full rounded-full bg-red-600"
        style={{
          width: `${totalAgainst > 0
            ? (technique.conceded / totalAgainst) * 100
            : 0}%`,
        }}
      />
    </div>
  </div>
</td>

                            </tr>
                          ))}

                          <tr className="border-t border-slate-700 font-semibold">
                            <td className="p-3 text-left">
                              Jumlah Teknik
                            </td>

                            <td className="p-3">{totalFor}</td>

                            <td className="p-3">
                              {percentage(totalFor, totalFor)}
                            </td>

                            <td className="p-3">{totalAgainst}</td>

                            <td className="p-3">
                              {percentage(totalAgainst, totalAgainst)}
                            </td>
                          </tr>

                        </tbody>

                      </table>

                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      Persentase menunjukkan komposisi teknik
                      yang menghasilkan poin, bukan tingkat
                      keberhasilan dari seluruh percobaan serangan.
                    </p>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">

                      <div className="rounded-lg bg-[#050816] p-4">
                        <p className="text-sm text-slate-400">
                          Pelanggaran Atlet
                        </p>

                        <p className="mt-2 text-2xl font-bold">
                          {match.penalties_for}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#050816] p-4">
                        <p className="text-sm text-slate-400">
                          Pelanggaran Lawan
                        </p>

                        <p className="mt-2 text-2xl font-bold">
                          {match.penalties_against}
                        </p>
                      </div>

                    </div>

                  </div>
                </details>
              </div>
            );
          })}

        </div>

        {matches.length === 0 && (
          <p className="rounded-xl bg-[#131827] py-8 text-center text-slate-400">
            Belum ada pertandingan yang dicatat.
          </p>
        )}

      </section>
    </main>
  );
}