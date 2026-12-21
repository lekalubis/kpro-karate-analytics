import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getEventsV2,
  getEventEntriesV2,
  getCategoriesV2,
  getEventMatchesV2,
} from "../../../../lib/db-v2";
import MatchForm from "./MatchForm";
import { requireAdmin } from "../../../../lib/auth";
export const dynamic = "force-dynamic";

const decisionLabels = new Map([
  ["SCORE", "Skor"],
  ["TIEBREAK", "Keputusan Skor Imbang"],
  ["DISQUALIFICATION", "Diskualifikasi"],
  ["OTHER", "Keputusan Lainnya"],
]);

const messages = new Map([
  ["saved", "Hasil pertandingan berhasil disimpan."],
  ["invalid", "Data pertandingan tidak valid."],
  ["invalid-score", "Skor pertandingan tidak sesuai."],
  ["invalid-winner", "Pemenang tidak sesuai dengan skor."],
  ["invalid-date", "Tanggal berada di luar periode event."],
  ["invalid-penalty", "Pelanggaran dan keputusan tidak sesuai."],
  ["invalid-participants", "Kedua atlet harus berada pada kategori yang sama."],
  ["duplicate", "Pertandingan tersebut sudah tercatat."],
  ["deleted", "Pertandingan berhasil dihapus."],
]);

export default async function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    category?: string;
    status?: string;
  }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const eventId = Number(id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    notFound();
  }

  const event = getEventsV2().find(e => e.id === eventId);

  if (!event) {
    notFound();
  }

  const entries = getEventEntriesV2(eventId);
  const categories = getCategoriesV2().filter(category =>
    entries.some(entry => entry.category_id === category.id)
  );

  const query = await searchParams;
  const selected = categories.find(
    category => category.id === Number(query.category)
  ) ?? categories[0];

  const participants = entries.filter(
    entry => entry.category_id === selected?.id
  );

  const matches = getEventMatchesV2(eventId).filter(
  match => match.category_id === selected?.id
  );

  const path = `/v2/event/${eventId}/pertandingan`;
  const message = messages.get(query.status ?? "");

  return (
    <main className="mx-auto min-h-screen max-w-[1200px] p-6">

      <Link
        href={`/v2/event/${eventId}`}
        className="text-sm text-blue-400 hover:underline"
      >
        ← Kembali ke Detail Event
      </Link>

      <h1 className="mt-5 text-3xl font-bold">
        Input Hasil Pertandingan
      </h1>

      <p className="mt-2 text-slate-400">
        {event.name}
      </p>

      {message && (
        <div
          role="status"
          className={`mt-5 rounded-lg p-4 ${
            query.status === "saved" || query.status === "deleted"
              ? "bg-green-950 text-green-300"
              : "bg-red-950 text-red-300"
          }`}
        >
          {message}
        </div>
      )}

      <section className="mt-6 rounded-xl bg-[#131827] p-6">

        <h2 className="mb-4 text-lg font-semibold">
          Pilih Kategori
        </h2>

        <div className="flex flex-wrap gap-3">
          {categories.map(category => (
            <Link
              key={category.id}
              href={`${path}?category=${category.id}`}
              className={`rounded-lg px-4 py-3 ${
                selected?.id === category.id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {category.name}
            </Link>
          ))}
        </div>

        {categories.length === 0 && (
          <p className="text-slate-400">
            Belum ada peserta yang terdaftar pada event.
          </p>
        )}

      </section>
        {selected && (
  <section className="mt-6 overflow-x-auto rounded-xl bg-[#131827] p-6">

    <h2 className="text-xl font-bold">
      Hasil Pertandingan
    </h2>

    <p className="mt-2 text-slate-400">
      {selected.name} — {matches.length} pertandingan
    </p>

    <table className="mt-5 w-full text-left">

      <thead className="border-b border-slate-700 text-slate-400">
        <tr>
          <th className="p-3">Tanggal</th>
          <th className="p-3">Babak</th>
          <th className="p-3 text-red-400">AKA</th>
          <th className="p-3 text-center">Skor</th>
          <th className="p-3 text-blue-400">AO</th>
          <th className="p-3">Pemenang</th>
          <th className="p-3">Keputusan</th>
          <th className="p-3">Aksi</th>
        </tr>
      </thead>

      <tbody>
        {matches.map(match => (
          <tr
            key={match.id}
            className="border-b border-slate-800"
          >

            <td className="p-3">
              {match.match_date}
            </td>

            <td className="p-3">
              {match.round_name}
            </td>

            <td className="p-3 text-red-400">
              {match.aka_name}

              <p className="text-xs text-slate-500">
                {match.aka_code}
              </p>
            </td>

            <td className="p-3 text-center font-bold">
              {match.aka_score} - {match.ao_score}
            </td>

            <td className="p-3 text-blue-400">
              {match.ao_name}

              <p className="text-xs text-slate-500">
                {match.ao_code}
              </p>
            </td>

            <td className="p-3">
              <span className={`rounded-lg px-3 py-1 text-sm ${
                match.winner_side === "AKA"
                  ? "bg-red-950 text-red-300"
                  : "bg-blue-950 text-blue-300"
              }`}>
                {match.winner_side === "AKA"
                  ? match.aka_name
                  : match.ao_name}
              </span>
            </td>

            <td className="p-3 text-sm">
              {decisionLabels.get(match.decision_type)}
            </td>
            
            <td className="p-3">
                <Link
                    href={`${path}/${match.id}`}
                    className="text-blue-400 hover:underline"
                >
                    Lihat Detail
                </Link>
            </td>
          </tr>
        ))}
      </tbody>

    </table>

    {matches.length === 0 && (
      <p className="py-8 text-center text-slate-400">
        Belum ada pertandingan pada kategori ini.
      </p>
    )}

  </section>
)}
      {selected && (
        <section className="mt-6 rounded-xl bg-[#131827] p-6">

          <h2 className="mb-5 text-xl font-bold">
            {selected.name}
          </h2>

          {participants.length >= 2 ? (
            <MatchForm
              key={selected.id}
              eventId={eventId}
              categoryId={selected.id}
              startDate={event.start_date}
              endDate={event.end_date}
              participants={participants}
            />
          ) : (
            <p className="text-amber-400">
              Minimal dua atlet harus terdaftar
              pada kategori ini.
            </p>
          )}

        </section>
      )}

    </main>
  );
}