import Link from "next/link";
import { getEventsV2 } from "../../lib/db-v2";
import { saveEvent, deleteEvent } from "./actions";
import { requireAdmin } from "../../lib/auth";

export const dynamic = "force-dynamic";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3";

type EventData = ReturnType<typeof getEventsV2>[number];

const messages = new Map([
  ["saved", "Event berhasil disimpan."],
  ["deleted", "Event berhasil dihapus."],
  ["invalid", "Data event tidak valid."],
  ["in-use", "Event memiliki peserta atau sudah tidak tersedia."],
  ["invalid-date", "Tanggal baru tidak mencakup pertandingan yang tersimpan."],
]);

function EventForm({ event }: { event?: EventData }) {
  return (
    <form action={saveEvent} className="space-y-4">
      {event && (
        <input type="hidden" name="id" value={event.id} />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <label>
          Nama Kejuaraan
          <input
            name="name"
            defaultValue={event?.name}
            placeholder="Nama kejuaraan karate"
            maxLength={100}
            required
            className={inputStyle}
          />
        </label>

        <label>
          Lokasi
          <input
            name="location"
            defaultValue={event?.location}
            placeholder="Kota penyelenggaraan"
            maxLength={100}
            required
            className={inputStyle}
          />
        </label>

        <label>
          Tanggal Mulai
          <input
            type="date"
            name="start_date"
            defaultValue={event?.start_date}
            required
            className={inputStyle}
          />
        </label>

        <label>
          Tanggal Selesai (Opsional)
          <input
            type="date"
            name="end_date"
            defaultValue={event?.end_date}
            className={inputStyle}
          />
        </label>
      </div>

      <button
        type="submit"
        className="rounded-lg bg-blue-600 px-5 py-3 font-medium"
      >
        {event ? "Simpan Perubahan" : "Tambah Event"}
      </button>
    </form>
  );
}

export default async function EventPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = typeof params.status === "string"
    ? params.status
    : "";

  const events = getEventsV2();
  const message = messages.get(status);

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] p-6">

      <Link
        href="/v2/atlet"
        className="text-sm text-blue-400 hover:underline"
      >
        Manajemen Atlet
      </Link>

      <h1 className="mt-4 text-3xl font-bold">
        Manajemen Event
      </h1>

      <p className="mt-2 text-slate-400">
        Pengelolaan kejuaraan karate — Data simulasi
      </p>

      {message && (
        <div
          role="status"
          className={`mt-5 rounded-lg p-4 ${
            status === "saved" || status === "deleted"
              ? "bg-green-950 text-green-300"
              : "bg-red-950 text-red-300"
          }`}
        >
          {message}
        </div>
      )}

      <section className="mt-8 rounded-xl bg-[#131827] p-6">
        <h2 className="mb-5 text-xl font-bold">
          Tambah Event
        </h2>

        <EventForm />
      </section>

      <section className="mt-6 rounded-xl bg-[#131827] p-6">
        <h2 className="mb-5 text-xl font-bold">
          Daftar Event ({events.length})
        </h2>

        <div className="space-y-4">
          {events.map((event) => (
            <div
              key={event.id}
              className="rounded-lg border border-slate-700 p-5"
            >
              <h3 className="text-lg font-semibold">
                {event.name}
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                {event.location}
              </p>

              <p className="text-sm text-slate-400">
                {event.start_date}
                {event.end_date && ` — ${event.end_date}`}
              </p>

              <p className="mt-2 text-sm text-blue-400">
                {event.entry_count} keikutsertaan
              </p>

              <Link
                href={`/v2/event/${event.id}`}
                className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2"
              >
                Kelola Event
              </Link>
              <details className="mt-4">
                <summary className="cursor-pointer text-blue-400">
                  Edit Event
                </summary>

                <div className="mt-4">
                  <EventForm event={event} />
                </div>
              </details>

              {event.entry_count === 0 ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-red-400">
                    Hapus Event
                  </summary>

                  <form action={deleteEvent} className="mt-3">
                    <input
                      type="hidden"
                      name="id"
                      value={event.id}
                    />

                    <p className="mb-3 text-sm text-slate-400">
                      Yakin ingin menghapus event ini?
                    </p>

                    <button
                      type="submit"
                      className="rounded-lg bg-red-600 px-4 py-2"
                    >
                      Konfirmasi Hapus
                    </button>
                  </form>
                </details>
              ) : (
                <p className="mt-3 text-sm text-slate-400">
                  Event memiliki peserta dan tidak dapat dihapus.
                </p>
              )}
            </div>
          ))}
        </div>

        {events.length === 0 && (
          <p className="py-8 text-center text-slate-400">
            Belum ada event terdaftar.
          </p>
        )}
      </section>
    </main>
  );
}