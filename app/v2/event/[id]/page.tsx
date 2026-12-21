import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../../lib/auth";
import {
  getEventsV2,
  getAthletesV2,
  getCategoriesV2,
  getEventEntriesV2,
} from "../../../lib/db-v2";

import {
  addEntry,
  deleteEntry,
  updateEntryResult,
} from "../actions";

export const dynamic = "force-dynamic";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3";

const messages = new Map([
  ["entry-added", "Peserta berhasil didaftarkan."],
  ["entry-deleted", "Peserta berhasil dihapus."],
  ["duplicate", "Atlet sudah terdaftar pada kategori ini."],
  ["invalid", "Data pendaftaran tidak valid."],
  ["in-use", "Peserta memiliki data terkait atau sudah tidak tersedia."],
  ["result-updated", "Hasil event berhasil diperbarui."],
]);

const medalLabels = new Map([
  ["GOLD", "Emas"],
  ["SILVER", "Perak"],
  ["BRONZE", "Perunggu"],
  ["NONE", "Tanpa Medali"],
]);

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const eventId = Number(id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    notFound();
  }

  const event = getEventsV2().find(
    (item) => item.id === eventId
  );

  if (!event) {
    notFound();
  }

  const athletes = getAthletesV2();
  const categories = getCategoriesV2();
  const entries = getEventEntriesV2(eventId);

  const query = await searchParams;
  const status = typeof query.status === "string"
    ? query.status
    : "";

  const message = messages.get(status);

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] p-6">

      <Link
        href="/v2/event"
        className="text-sm text-blue-400 hover:underline"
      >
        ← Kembali ke Daftar Event
      </Link>

      <h1 className="mt-5 text-3xl font-bold">
        {event.name}
      </h1>

      <p className="mt-2 text-slate-400">
        {event.location}
      </p>

      <p className="text-slate-400">
        {event.start_date}
        {event.end_date && ` — ${event.end_date}`}
      </p>

      {message && (
        <div
          role="status"
          className={`mt-5 rounded-lg p-4 ${
            status === "entry-added" ||
            status === "entry-deleted" ||
            status === "result-updated"
              ? "bg-green-950 text-green-300"
              : "bg-red-950 text-red-300"
          }`}
        >
          {message}
        </div>
      )}
    <Link
        href={`/v2/event/${eventId}/pertandingan`}
        className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-3 font-medium"
        >
          Kelola Pertandingan
    </Link>
    
      <section className="mt-6 rounded-xl bg-[#131827] p-6">
        <h2 className="mb-5 text-xl font-bold">
          Pendaftaran Peserta
        </h2>

        <form action={addEntry}>
          <input
            type="hidden"
            name="event_id"
            value={eventId}
          />

          <div className="grid gap-4 md:grid-cols-2">

            <label>
              Pilih Atlet

              <select
                name="athlete_id"
                defaultValue=""
                required
                className={inputStyle}
              >
                <option value="" disabled>
                  Pilih atlet terdaftar
                </option>

                {athletes.map((athlete) => (
                  <option
                    key={athlete.id}
                    value={athlete.id}
                  >
                    {athlete.athlete_code} - {athlete.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Kelas Pertandingan

              <select
                name="category_id"
                defaultValue=""
                required
                className={inputStyle}
              >
                <option value="" disabled>
                  Pilih kategori
                </option>

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

          </div>

          <button
            type="submit"
            disabled={
              athletes.length === 0 || categories.length === 0
            }
            className="mt-5 rounded-lg bg-blue-600 px-5 py-3 disabled:opacity-50"
          >
            Daftarkan Peserta
          </button>
        </form>
      </section>

      <section className="mt-6 overflow-x-auto rounded-xl bg-[#131827] p-6">

        <h2 className="mb-5 text-xl font-bold">
          Daftar Peserta ({entries.length})
        </h2>

        <table className="w-full text-left">

          <thead className="border-b border-slate-700 text-slate-400">
            <tr>
              <th className="p-3">ID Atlet</th>
              <th className="p-3">Nama Atlet</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Pertandingan</th>
              <th className="p-3">Medali</th>
              <th className="p-3">Poin Ranking</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.id}
                className="border-b border-slate-800"
              >
                <td className="p-3">
                  {entry.athlete_code}
                </td>

                <td className="p-3">
                  {entry.athlete_name}
                </td>

                <td className="p-3">
                  {entry.category_name}
                </td>

                <td className="p-3">
                  {entry.match_count}
                </td>

                <td className="p-3">
                  {medalLabels.get(entry.medal ?? "") ?? "Belum dicatat"}
                </td>

                <td className="p-3">
                  {entry.ranking_points ?? "—"}
                </td>

                <td className="p-3">
                   <details className="mb-3">
  <summary className="cursor-pointer text-blue-400">
    Edit Hasil Event
  </summary>

  <form
    action={updateEntryResult}
    className="mt-3 min-w-[200px] space-y-3"
  >
    <input
      type="hidden"
      name="id"
      value={entry.id}
    />

    <input
      type="hidden"
      name="event_id"
      value={eventId}
    />

    <label className="block">
      Perolehan Medali

      <select
        name="medal"
        defaultValue={entry.medal ?? ""}
        className={inputStyle}
      >
        <option value="">Belum Dicatat</option>
        <option value="GOLD">Emas</option>
        <option value="SILVER">Perak</option>
        <option value="BRONZE">Perunggu</option>
        <option value="NONE">Tanpa Medali</option>
      </select>
    </label>

    <label className="block">
      Poin Ranking

      <input
        type="number"
        name="ranking_points"
        min="0"
        step="any"
        defaultValue={entry.ranking_points ?? ""}
        className={inputStyle}
      />
    </label>

    <button
      type="submit"
      className="rounded-lg bg-blue-600 px-3 py-2"
    >
      Simpan Hasil
    </button>
  </form>
</details> 
                  {entry.match_count === 0 &&
                   entry.medal === null &&
                   entry.ranking_points === null ? (
                    <details>
                      <summary className="cursor-pointer text-red-400">
                        Hapus Peserta
                      </summary>

                      <form action={deleteEntry} className="mt-3">
                        <input
                          type="hidden"
                          name="id"
                          value={entry.id}
                        />

                        <input
                          type="hidden"
                          name="event_id"
                          value={eventId}
                        />

                        <button
                          type="submit"
                          className="rounded-lg bg-red-600 px-3 py-2"
                        >
                          Konfirmasi Hapus
                        </button>
                      </form>
                    </details>
                  ) : (
                    <span className="text-sm text-slate-500">
                      Memiliki data pertandingan atau hasil event
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>

        </table>

        {entries.length === 0 && (
          <p className="py-8 text-center text-slate-400">
            Belum ada peserta terdaftar.
          </p>
        )}

      </section>
    </main>
  );
}