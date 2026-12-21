import { getAthletes, getMatches } from "../lib/db";
import {
  addMatch,
  updateMatch,
  deleteMatch
} from "./actions";

export const dynamic = "force-dynamic";

export default function PertandinganPage() {
  const athletes = getAthletes();
  const matches = getMatches();

  const inputStyle =
    "mt-2 w-full rounded-lg border border-gray-700 bg-[#050816] p-3";

  return (
    <main className="min-h-screen mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">

      <h1 className="mt-6 text-3xl font-bold">
        Manajemen Pertandingan
      </h1>

      <p className="mt-2 text-gray-400">
        Pencatatan hasil pertandingan kumite — Data simulasi
      </p>

      <form
        action={addMatch}
        className="mt-8 space-y-5 rounded-xl bg-[#131827] p-6"
      >
        <h2 className="text-xl font-bold">
          Tambah Pertandingan
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          <label>
            Atlet
            <select
              name="athlete_id"
              required
              defaultValue=""
              className={inputStyle}
            >
              <option value="" disabled>
                Pilih atlet
              </option>

              {athletes.map((athlete) => (
                <option key={athlete.id} value={athlete.id}>
                  {athlete.name} - {athlete.category}
                </option>
              ))}
            </select>
          </label>

          <label>
            Nama Lawan
            <input
              name="opponent"
              required
              maxLength={100}
              className={inputStyle}
            />
          </label>

          <label>
            Nama Kejuaraan
            <input
              name="event"
              required
              maxLength={100}
              className={inputStyle}
            />
          </label>

          <label>
            Tanggal Pertandingan
            <input
              name="match_date"
              type="date"
              required
              className={inputStyle}
            />
          </label>

          <label>
            Poin Masuk
            <input
              name="scored"
              type="number"
              min="0"
              step="1"
              required
              className={inputStyle}
            />
          </label>

          <label>
            Poin Lawan
            <input
              name="conceded"
              type="number"
              min="0"
              step="1"
              required
              className={inputStyle}
            />
          </label>

          <label>
            Hasil Pertandingan
            <select
              name="result"
              required
              defaultValue=""
              className={inputStyle}
            >
              <option value="" disabled>Pilih hasil</option>
              <option value="W">Menang</option>
              <option value="L">Kalah</option>
            </select>
          </label>
        </div>

        <button
          type="submit"
          disabled={athletes.length === 0}
          className="rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          Simpan Pertandingan
        </button>
      </form>

      <div className="mt-8 overflow-x-auto rounded-xl bg-[#131827] p-6">
        <h2 className="mb-6 text-xl font-bold">
          Riwayat Pertandingan
        </h2>

        <table className="w-full text-left">
          <thead className="text-gray-400">
            <tr className="border-b border-gray-700">
              <th className="p-3">Atlet</th>
              <th className="p-3">Lawan</th>
              <th className="p-3">Kejuaraan</th>
              <th className="p-3">Tanggal</th>
              <th className="p-3">Skor</th>
              <th className="p-3">Hasil</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {matches.map((match) => (
              <tr
                key={match.id}
                className="border-b border-gray-800"
              >
                <td className="p-3">{match.athlete_name}</td>
                <td className="p-3">{match.opponent}</td>
                <td className="p-3">{match.event}</td>
                <td className="p-3">{match.match_date}</td>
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
                <td className="p-3">
  <details>
    <summary className="cursor-pointer text-blue-400">
      Edit
    </summary>

    <form action={updateMatch} className="mt-3 space-y-2">
      <input type="hidden" name="id" value={match.id} />

      <label className="block">
        Atlet
        <select
          name="athlete_id"
          defaultValue={match.athlete_id}
          className={inputStyle}
        >
          {athletes.map((athlete) => (
            <option key={athlete.id} value={athlete.id}>
              {athlete.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        Lawan
        <input
          name="opponent"
          defaultValue={match.opponent}
          required
          maxLength={100}
          className={inputStyle}
        />
      </label>

      <label className="block">
        Kejuaraan
        <input
          name="event"
          defaultValue={match.event}
          required
          maxLength={100}
          className={inputStyle}
        />
      </label>

      <label className="block">
        Tanggal
        <input
          name="match_date"
          type="date"
          defaultValue={match.match_date}
          required
          className={inputStyle}
        />
      </label>

      <label className="block">
        Poin Masuk
        <input
          name="scored"
          type="number"
          min="0"
          step="1"
          defaultValue={match.scored}
          required
          className={inputStyle}
        />
      </label>

      <label className="block">
        Poin Lawan
        <input
          name="conceded"
          type="number"
          min="0"
          step="1"
          defaultValue={match.conceded}
          required
          className={inputStyle}
        />
      </label>

      <label className="block">
        Hasil
        <select
          name="result"
          defaultValue={match.result}
          className={inputStyle}
        >
          <option value="W">Menang</option>
          <option value="L">Kalah</option>
        </select>
      </label>

      <button
        type="submit"
        className="rounded bg-blue-600 px-4 py-2"
      >
        Simpan Perubahan
      </button>
    </form>
  </details>

  <details className="mt-2">
    <summary className="cursor-pointer text-red-400">
      Hapus
    </summary>

    <form action={deleteMatch} className="mt-2">
      <input type="hidden" name="id" value={match.id} />

      <p className="text-sm text-gray-400">
        Yakin hapus pertandingan ini?
      </p>

      <button
        type="submit"
        className="mt-2 rounded bg-red-600 px-4 py-2"
      >
        Konfirmasi Hapus
      </button>
    </form>
  </details>
</td>

              </tr>
            ))}
          </tbody>
        </table>

        {matches.length === 0 && (
          <p className="py-6 text-center text-gray-400">
            Belum ada data pertandingan.
          </p>
        )}
      </div>
    </main>
  );
}