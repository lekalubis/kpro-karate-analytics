import Link from "next/link";
import { requireAdmin } from "../../lib/auth";

import {
  getUsersV2,
  getAthletesV2,
} from "../../lib/db-v2";

import {
  createAccount,
  resetAccountPassword,
} from "./actions";

export const dynamic = "force-dynamic";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3 text-white";

const roleLabels: Record<string, string> = {
  admin: "Admin",
  coach: "Pelatih",
  athlete: "Atlet",
};

const messages: Record<string, string> = {
  created: "Akun berhasil dibuat.",
  "password-reset": "Kata sandi berhasil diperbarui.",
  duplicate: "Nama pengguna atau akun atlet sudah terdaftar.",
  invalid: "Data akun tidak valid.",
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();

  const { status } = await searchParams;

  const users = getUsersV2();
  const athletes = getAthletesV2();

  const registeredIds = new Set(
    users
      .filter((user) => user.role === "athlete")
      .map((user) => user.athlete_id)
  );

  const availableAthletes = athletes.filter(
    (athlete) => !registeredIds.has(athlete.id)
  );

  const success =
    status === "created" ||
    status === "password-reset";

  return (
    <main className="min-h-screen bg-[#050816] p-8 text-white">

      <Link
        href="/v2/akun"
        className="text-sm text-blue-400 hover:underline"
      >
        ← Kembali ke Akun
      </Link>

      <h1 className="mt-6 text-3xl font-bold">
        Manajemen Pengguna
      </h1>

      <Link
        href="/v2/pengguna/penugasan"
        className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-700"
      >
        Kelola Atlet Binaan
      </Link>

      {status && messages[status] && (
        <p
          className={`mt-5 rounded-lg p-4 ${
            success
              ? "bg-green-950 text-green-400"
              : "bg-red-950 text-red-400"
          }`}
        >
          {messages[status]}
        </p>
      )}

      <section className="mt-8 rounded-xl bg-[#131827] p-6">

        <h2 className="mb-6 text-xl font-bold">
          Tambah Akun
        </h2>

        <form
          action={createAccount}
          className="space-y-5"
        >
          <label className="block">
            Nama Pengguna

            <input
              name="username"
              required
              minLength={3}
              maxLength={50}
              className={inputStyle}
            />
          </label>

          <label className="block">
            Kata Sandi

            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={20}
              placeholder="Minimal 8 karakter"
              className={inputStyle}
            />
          </label>

          <label className="block">
            Peran Pengguna

            <select
              name="role"
              required
              className={inputStyle}
            >
              <option value="coach">
                Pelatih
              </option>

              <option value="athlete">
                Atlet
              </option>
            </select>
          </label>

          <label className="block">
            Hubungkan dengan Profil Atlet

            <select
              name="athlete_id"
              className={inputStyle}
            >
              <option value="">
                Tidak ada — khusus akun pelatih
              </option>

              {availableAthletes.map((athlete) => (
                <option
                  key={athlete.id}
                  value={athlete.id}
                >
                  {athlete.name} — {athlete.category_name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-700"
          >
            Buat Akun
          </button>
        </form>
      </section>

      <section className="mt-8 overflow-x-auto rounded-xl bg-[#131827] p-6">

        <h2 className="mb-6 text-xl font-bold">
          Daftar Pengguna ({users.length})
        </h2>

        <table className="w-full text-left">
          <thead className="border-b border-slate-700 text-slate-400">
            <tr>
              <th className="p-3">Nama Pengguna</th>
              <th className="p-3">Peran</th>
              <th className="p-3">Profil Atlet</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {users.map((user) => (
              <tr
                key={user.id}
                className="border-b border-slate-800"
              >
                <td className="p-3 font-medium">
                  {user.username}
                </td>

                <td className="p-3 text-blue-400">
                  {roleLabels[user.role]}
                </td>

                <td className="p-3">
                  {user.athlete_name}
                </td>

                <td className="p-3">

                  {user.role !== "admin" && (
                    <details>
                      <summary className="cursor-pointer text-blue-400">
                        Reset Kata Sandi
                      </summary>

                      <form
                        action={resetAccountPassword}
                        className="mt-3 space-y-3"
                      >
                        <input
                          type="hidden"
                          name="user_id"
                          value={user.id}
                        />

                        <input
                          name="password"
                          type="password"
                          autoComplete="new-password"
                          minLength={8}
                          maxLength={20}
                          required
                          placeholder="Kata sandi baru"
                          className={inputStyle}
                        />

                        <button
                          type="submit"
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold"
                        >
                          Simpan Kata Sandi
                        </button>
                      </form>
                    </details>
                  )}

                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

    </main>
  );
}