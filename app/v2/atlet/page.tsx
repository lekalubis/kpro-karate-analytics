import { getAthletesV2, getCategoriesV2 } from "../../lib/db-v2";
import {
  addCategory,
  addAthlete,
  updateCategory,
  deleteCategory,
  updateAthlete,
  deleteAthlete,
} from "./actions";
import Link from "next/link";
import { requireAdmin } from "../../lib/auth";
export const dynamic = "force-dynamic";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3";

const fields = [
  { name: "athlete_code", label: "ID Atlet", type: "text" },
  { name: "name", label: "Nama Lengkap", type: "text" },
  { name: "birth_date", label: "Tanggal Lahir", type: "date" },
  { name: "nationality", label: "Kewarganegaraan", type: "text" },
  { name: "dojo", label: "Perguruan", type: "text" },
  { name: "club", label: "Pengcab / Klub", type: "text" },
  { name: "province", label: "Pengprov", type: "text" },
];

const messages: Record<string, string> = {
  "category-added": "Kategori berhasil ditambahkan.",
  "athlete-added": "Atlet berhasil ditambahkan.",
  "duplicate-category": "Kategori tersebut sudah tersedia.",
  "duplicate-athlete": "ID atlet sudah digunakan.",
  "category-updated": "Kategori berhasil diperbarui.",
  "category-deleted": "Kategori berhasil dihapus.",
  "category-in-use": "Kategori tidak ditemukan atau masih digunakan oleh atlet/event.",
  "athlete-updated": "Data atlet berhasil diperbarui.",
  "athlete-deleted": "Data atlet berhasil dihapus.",
  "athlete-in-use": "Atlet tidak dapat dihapus karena memiliki data terkait atau sudah tidak tersedia.",
  invalid: "Data tidak valid. Periksa kembali formulir.",
};

export default async function AtletV2Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "";

  const categories = getCategoriesV2();
  const athletes = getAthletesV2();

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <h1 className="text-3xl font-bold">Manajemen Atlet</h1>
      <p className="mt-2 text-slate-400">
        K-PRO Analytics V2 — Data simulasi
      </p>

      {status && Object.prototype.hasOwnProperty.call(messages, status) && (
        <div role="status" className={`mt-6 rounded-lg p-4 ${
          status.endsWith("-added") || status.endsWith("-updated") || status.endsWith("-deleted")
            ? "bg-green-950 text-green-300"
            : "bg-red-950 text-red-300"
        }`}>
          {messages[status]}
        </div>
      )}

      <section className="mt-8 rounded-xl border border-slate-800 bg-[#131827] p-6">
        <h2 className="text-xl font-bold">Manajemen Kategori</h2>
        <form action={addCategory} className="mt-5 flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1">
            Nama Kategori
            <input
              name="name"
              placeholder="Kumite Putri Senior -68 kg"
              maxLength={100}
              required
              className={inputStyle}
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-3 font-medium"
          >
            Tambah Kategori
          </button>
        </form>
        <div className="mt-4 space-y-3">
  {categories.map((category) => (
    <div
      key={category.id}
      className="rounded-lg bg-slate-800 p-4"
    >
      <p className="font-medium">
        {category.name}
      </p>

      <details className="mt-2">
        <summary className="cursor-pointer text-sm text-blue-400">
          Edit Kategori
        </summary>

        <form
          action={updateCategory}
          className="mt-3 space-y-3"
        >
          <input
            type="hidden"
            name="id"
            value={category.id}
          />

          <input
            name="name"
            defaultValue={category.name}
            maxLength={100}
            required
            className={inputStyle}
          />

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2"
          >
            Simpan
          </button>
        </form>
      </details>
      <details className="mt-2">
  <summary className="cursor-pointer text-sm text-red-400">
    Hapus Kategori
  </summary>

  <form
    action={deleteCategory}
    className="mt-3 space-y-2"
  >
    <input
      type="hidden"
      name="id"
      value={category.id}
    />

    <p className="text-sm text-slate-400">
      Yakin ingin menghapus kategori ini?
    </p>

    <button
      type="submit"
      className="rounded-lg bg-red-600 px-4 py-2"
    >
      Konfirmasi Hapus
    </button>
  </form>
</details>

    </div>
  ))}
</div>
      </section>

      <section className="mt-6 rounded-xl border border-slate-800 bg-[#131827] p-6">
        <h2 className="text-xl font-bold">Registrasi Atlet</h2>
        <form action={addAthlete} className="mt-5">
          <div className="grid gap-5 md:grid-cols-2">
            {fields.map((field) => (
              <label key={field.name}>
                {field.label}
                <input
                  name={field.name}
                  type={field.type}
                  maxLength={field.name === "athlete_code" ? 40 : 100}
                  required
                  className={inputStyle}
                />
              </label>
            ))}
            <label>
              Kelas Pertandingan
              <select
                name="category_id"
                required
                defaultValue=""
                className={inputStyle}
              >
                <option value="" disabled>Pilih kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {categories.length === 0 && (
            <p className="mt-4 text-sm text-amber-400">
              Tambahkan kategori terlebih dahulu.
            </p>
          )}
          <button
            type="submit"
            disabled={categories.length === 0}
            className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-medium disabled:opacity-50"
          >
            Registrasi Atlet
          </button>
        </form>
      </section>

      <section className="mt-6 overflow-x-auto rounded-xl border border-slate-800 bg-[#131827] p-6">
        <h2 className="mb-5 text-xl font-bold">
          Daftar Atlet ({athletes.length})
        </h2>
        <table className="w-full text-left">
          <thead className="border-b border-slate-700 text-slate-400">
            <tr>
              <th className="p-3">ID Atlet</th>
              <th className="p-3">Nama</th>
              <th className="p-3">Klub</th>
              <th className="p-3">Pengprov</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {athletes.map((athlete) => (
              <tr key={athlete.id} className="border-b border-slate-800">
                <td className="p-3">{athlete.athlete_code}</td>
                <td className="p-3">
                 <Link
                     href={`/v2/atlet/${athlete.id}`}
                     className="font-medium text-blue-400 hover:underline"
                    >
                      {athlete.name}
                 </Link>
                </td>
                <td className="p-3">{athlete.club}</td>
                <td className="p-3">{athlete.province}</td>
                <td className="p-3">{athlete.category_name}</td>
                <td className="p-3 align-top">
  <details>
    <summary className="cursor-pointer text-sm text-blue-400">
      Edit Atlet
    </summary>

    <form
      action={updateAthlete}
      className="mt-3 min-w-[280px] space-y-3"
    >
      <input
        type="hidden"
        name="id"
        value={athlete.id}
      />

      {fields.map((field) => (
        <label key={field.name} className="block">
          {field.label}
          <input
            name={field.name}
            type={field.type}
            defaultValue={String(
              athlete[field.name as keyof typeof athlete] ?? ""
            )}
            maxLength={field.name === "athlete_code" ? 40 : 100}
            required
            className={inputStyle}
          />
        </label>
      ))}

      <label className="block">
        Kelas Pertandingan
        <select
          name="category_id"
          defaultValue={athlete.category_id ?? ""}
          required
          className={inputStyle}
        >
          <option value="" disabled>Pilih kategori</option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        className="rounded-lg bg-blue-600 px-4 py-2"
      >
        Simpan Perubahan
      </button>
    </form>
  </details>

  <details className="mt-3">
    <summary className="cursor-pointer text-sm text-red-400">
      Hapus Atlet
    </summary>

    <form action={deleteAthlete} className="mt-3 space-y-2">
      <input
        type="hidden"
        name="id"
        value={athlete.id}
      />

      <p className="text-sm text-slate-400">
        Yakin ingin menghapus atlet ini?
      </p>

      <button
        type="submit"
        className="rounded-lg bg-red-600 px-4 py-2"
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
        {athletes.length === 0 && (
          <p className="py-8 text-center text-slate-400">
            Belum ada atlet yang terdaftar.
          </p>
        )}
      </section>
    </main>
  );
}
