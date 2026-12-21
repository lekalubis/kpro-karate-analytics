import { getAthletes } from "../lib/db";
import {
  addAthlete,
  updateAthlete,
  deleteAthlete
} from "./actions";

export const dynamic = "force-dynamic";

export default function AtletPage() {
  const athletes = getAthletes();

  return (
    <main className="min-h-screen mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">

      <h1 className="mt-6 text-3xl font-bold">
        Manajemen Atlet
      </h1>

      <p className="mt-2 text-gray-400">
        Daftar atlet karate — Data simulasi
      </p>

      <div className="mt-8 rounded-xl bg-[#131827] p-6">
        <p className="text-gray-400">Total Atlet</p>
        <p className="mt-2 text-4xl font-bold">
          {athletes.length}
        </p>
      </div>

<form
  action={addAthlete}
  className="mt-8 space-y-4 rounded-xl bg-[#131827] p-6"
>
  <h2 className="text-xl font-bold">
    Tambah Atlet
  </h2>

  <div>
    <label htmlFor="name" className="mb-2 block">
      Nama Atlet
    </label>
    <input
      id="name"
      name="name"
      type="text"
      placeholder="Masukkan nama atlet"
      required
      maxLength={100}
      className="w-full rounded-lg border border-gray-700 bg-[#050816] p-3"
    />
  </div>

  <div>
    <label htmlFor="club" className="mb-2 block">
      Nama Klub
    </label>
    <input
      id="club"
      name="club"
      type="text"
      placeholder="Masukkan nama klub"
      required
      maxLength={100}
      className="w-full rounded-lg border border-gray-700 bg-[#050816] p-3"
    />
  </div>

  <div>
    <label htmlFor="category" className="mb-2 block">
      Kategori
    </label>
    <input
      id="category"
      name="category"
      type="text"
      placeholder="Contoh: Kumite"
      required
      maxLength={50}
      className="w-full rounded-lg border border-gray-700 bg-[#050816] p-3"
    />
  </div>

  <button
    type="submit"
    className="rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700"
  >
    Simpan Atlet
  </button>
</form>

      <div className="mt-8 overflow-x-auto rounded-xl bg-[#131827] p-6">
        <h2 className="mb-6 text-xl font-bold">
          Daftar Atlet
        </h2>

        <table className="w-full text-left">
          <thead className="text-gray-400">
            <tr className="border-b border-gray-700">
              <th className="p-3">ID</th>
              <th className="p-3">Nama Atlet</th>
              <th className="p-3">Klub</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {athletes.map((athlete) => (
              <tr
                key={athlete.id}
                className="border-b border-gray-800"
              >
                <td className="p-3">{athlete.id}</td>
                <td className="p-3">{athlete.name}</td>
                <td className="p-3">{athlete.club}</td>
                <td className="p-3">{athlete.category}</td>
                <td className="p-3">
  <details>
    <summary className="cursor-pointer text-blue-400">
      Edit
    </summary>

    <form
      action={updateAthlete}
      className="mt-3 space-y-2"
    >
      <input
        type="hidden"
        name="id"
        value={athlete.id}
      />

      <input
        name="name"
        aria-label="Nama atlet"
        defaultValue={athlete.name}
        required
        maxLength={100}
        className="w-full rounded border border-gray-700 bg-[#050816] p-2"
      />

      <input
        name="club"
        aria-label="Nama klub"
        defaultValue={athlete.club}
        required
        maxLength={100}
        className="w-full rounded border border-gray-700 bg-[#050816] p-2"
      />

      <input
        name="category"
        aria-label="Kategori"
        defaultValue={athlete.category}
        required
        maxLength={50}
        className="w-full rounded border border-gray-700 bg-[#050816] p-2"
      />

      <button
        type="submit"
        className="rounded bg-blue-600 px-4 py-2 hover:bg-blue-700"
      >
        Simpan
      </button>
    </form>
  </details>
  {athlete.matchCount > 0 ? (
  <p className="mt-2 text-xs text-gray-400">
    Memiliki {athlete.matchCount} pertandingan
  </p>
) : (
  <details className="mt-2">
    <summary className="cursor-pointer text-red-400">
      Hapus
    </summary>

    <form
      action={deleteAthlete}
      className="mt-2 space-y-2"
    >
      <input
        type="hidden"
        name="id"
        value={athlete.id}
      />

      <p className="text-sm text-gray-400">
        Yakin ingin menghapus atlet ini?
      </p>

      <button
        type="submit"
        className="rounded bg-red-600 px-4 py-2 hover:bg-red-700"
      >
        Konfirmasi Hapus
      </button>
    </form>
  </details>
)}

</td>

              </tr>
            ))}
          </tbody>
        </table>

        {athletes.length === 0 && (
          <p className="py-6 text-center text-gray-400">
            Belum ada data atlet.
          </p>
        )}
      </div>
    </main>
  );
}