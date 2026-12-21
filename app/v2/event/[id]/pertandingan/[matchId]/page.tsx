import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../../lib/auth";
import {
  getEventsV2,
  getEventEntriesV2,
  getEventMatchesV2,
} from "../../../../../lib/db-v2";

import { deleteMatch } from "../../../actions";
import MatchForm from "../MatchForm";

export const dynamic = "force-dynamic";

const messages = new Map([
  ["saved", "Pertandingan berhasil diperbarui."],
  ["invalid", "Data tidak valid."],
  ["invalid-score", "Skor pertandingan tidak sesuai."],
  ["invalid-winner", "Pemenang tidak sesuai dengan skor."],
  ["invalid-date", "Tanggal berada di luar periode event."],
  ["invalid-penalty", "Keputusan tidak sesuai dengan pelanggaran."],
  ["invalid-participants", "Peserta pertandingan tidak valid."],
  ["duplicate", "Pertandingan tersebut sudah tercatat."],
]);

const decisionLabels = new Map([
  ["SCORE", "Skor"],
  ["TIEBREAK", "Keputusan Skor Imbang"],
  ["DISQUALIFICATION", "Diskualifikasi"],
  ["OTHER", "Keputusan Lainnya"],
]);

export default async function MatchDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; matchId: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const p = await params;
  const eventId = Number(p.id);
  const matchId = Number(p.matchId);

  if (
    !Number.isSafeInteger(eventId) || eventId <= 0 ||
    !Number.isSafeInteger(matchId) || matchId <= 0
  ) {
    notFound();
  }

  const event = getEventsV2().find(e => e.id === eventId);

  const match = getEventMatchesV2(eventId).find(
    m => m.id === matchId
  );

  if (!event || !match) {
    notFound();
  }

  const participants = getEventEntriesV2(eventId).filter(
    entry => entry.category_id === match.category_id
  );

  const query = await searchParams;
  const message = messages.get(query.status ?? "");

  const path = `/v2/event/${eventId}/pertandingan`;

  const stats = [
    { name: "Yuko", aka: match.aka_yuko, ao: match.ao_yuko },
    { name: "Waza-ari", aka: match.aka_wazaari, ao: match.ao_wazaari },
    { name: "Ippon", aka: match.aka_ippon, ao: match.ao_ippon },
    { name: "Pelanggaran", aka: match.aka_penalties, ao: match.ao_penalties },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-[1200px] p-6">

      <Link
        href={`${path}?category=${match.category_id}`}
        className="text-blue-400 hover:underline"
      >
        ← Kembali ke Pertandingan
      </Link>

      <h1 className="mt-5 text-3xl font-bold">
        Detail Pertandingan
      </h1>

      <p className="mt-2 text-slate-400">
        {event.name} — {match.category_name}
      </p>

      <p className="text-sm text-slate-400">
        {match.round_name} · {match.match_date}
      </p>

      {message && (
        <div className={`mt-5 rounded-lg p-4 ${
          query.status === "saved"
            ? "bg-green-950 text-green-300"
            : "bg-red-950 text-red-300"
        }`}>
          {message}
        </div>
      )}

      <section className="mt-6 grid gap-4 md:grid-cols-2">

        <div className="rounded-xl border border-red-900 bg-red-950/30 p-6 text-center">
          <p className="font-bold text-red-400">AKA</p>
          <h2 className="mt-3 text-xl font-bold">{match.aka_name}</h2>

          <p className="mt-4 text-5xl font-bold text-red-400">
            {match.aka_score}
          </p>

          <p className={`mt-4 ${
            match.winner_side === "AKA"
              ? "text-green-400"
              : "text-slate-400"
          }`}>
            {match.winner_side === "AKA" ? "Menang" : "Kalah"}
          </p>
        </div>

        <div className="rounded-xl border border-blue-900 bg-blue-950/30 p-6 text-center">
          <p className="font-bold text-blue-400">AO</p>
          <h2 className="mt-3 text-xl font-bold">{match.ao_name}</h2>

          <p className="mt-4 text-5xl font-bold text-blue-400">
            {match.ao_score}
          </p>

          <p className={`mt-4 ${
            match.winner_side === "AO"
              ? "text-green-400"
              : "text-slate-400"
          }`}>
            {match.winner_side === "AO" ? "Menang" : "Kalah"}
          </p>
        </div>

      </section>

      <section className="mt-6 rounded-xl bg-[#131827] p-6">

        <h2 className="mb-4 text-xl font-bold">
          Statistik Pertandingan
        </h2>

        <p className="mb-4 text-slate-400">
          Jenis keputusan: {decisionLabels.get(match.decision_type)}
        </p>

        <table className="w-full text-center">
          <thead>
            <tr>
              <th className="p-3 text-red-400">AKA</th>
              <th className="p-3">Statistik</th>
              <th className="p-3 text-blue-400">AO</th>
            </tr>
          </thead>

          <tbody>
            {stats.map(stat => (
              <tr key={stat.name} className="border-t border-slate-800">
                <td className="p-3">{stat.aka}</td>
                <td className="p-3">{stat.name}</td>
                <td className="p-3">{stat.ao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 rounded-xl bg-[#131827] p-6">
        <details>
          <summary className="cursor-pointer text-lg font-semibold text-blue-400">
            Edit Pertandingan
          </summary>

          <div className="mt-6">
            <MatchForm
              eventId={eventId}
              categoryId={match.category_id}
              startDate={event.start_date}
              endDate={event.end_date}
              participants={participants}
              match={match}
            />
          </div>
        </details>
      </section>

      <section className="mt-6 rounded-xl border border-red-900 p-6">
        <details>
          <summary className="cursor-pointer font-semibold text-red-400">
            Hapus Pertandingan
          </summary>

          <form action={deleteMatch} className="mt-4 space-y-3">

            <input type="hidden" name="match_id" value={matchId} />
            <input type="hidden" name="event_id" value={eventId} />

            <p className="text-slate-400">
              Pertandingan ini akan dihapus dari riwayat kedua atlet.
            </p>

            <button
              type="submit"
              className="rounded-lg bg-red-600 px-4 py-3"
            >
              Konfirmasi Hapus
            </button>

          </form>
        </details>
      </section>

    </main>
  );
}