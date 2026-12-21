import Link from "next/link";
import { requireAdmin } from "../../../lib/auth";

import {
  getUsersV2,
  getAthletesV2,
  getCoachAssignmentsV2,
} from "../../../lib/db-v2";

import {
  assignAthlete,
  removeAssignment,
} from "../actions";

export const dynamic = "force-dynamic";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3 text-white";

const messages: Record<string, string> = {
  assigned: "Atlet berhasil ditugaskan kepada pelatih.",
  removed: "Penugasan berhasil dilepas.",
  invalid: "Data penugasan tidak valid.",
  unavailable: "Penugasan sudah ada atau tidak tersedia.",
};

export default async function AssignmentPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();

  const { status } = await searchParams;

  const coaches = getUsersV2().filter(
    (user) => user.role === "coach"
  );

  const athletes = getAthletesV2();
  const assignments = getCoachAssignmentsV2();

  const success =
    status === "assigned" ||
    status === "removed";

  return (
    <main className="min-h-screen bg-[#050816] p-8 text-white">

      <Link
        href="/v2/pengguna"
        className="text-sm text-blue-400 hover:underline"
      >
        ← Kembali ke Manajemen Pengguna
      </Link>

      <h1 className="mt-6 text-3xl font-bold">
        Penugasan Atlet Binaan
      </h1>

      {status && messages[status] && (
        <p
          className={`mt-6 rounded-lg p-4 ${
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
          Tambah Penugasan
        </h2>

        <form
          action={assignAthlete}
          className="space-y-5"
        >

          <label className="block">
            Pilih Pelatih

            <select
              name="coach_id"
              required
              className={inputStyle}
            >
              <option value="">
                Pilih akun pelatih
              </option>

              {coaches.map((coach) => (
                <option
                  key={coach.id}
                  value={coach.id}
                >
                  {coach.username}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            Pilih Atlet

            <select
              name="athlete_id"
              required
              className={inputStyle}
            >
              <option value="">
                Pilih atlet binaan
              </option>

              {athletes.map((athlete) => (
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
            Simpan Penugasan
          </button>

        </form>
      </section>

      <section className="mt-8 overflow-x-auto rounded-xl bg-[#131827] p-6">

        <h2 className="mb-6 text-xl font-bold">
          Daftar Penugasan ({assignments.length})
        </h2>

        {assignments.length === 0 ? (
          <p className="text-slate-400">
            Belum ada penugasan atlet.
          </p>
        ) : (
          <table className="w-full text-left">

            <thead className="border-b border-slate-700 text-slate-400">
              <tr>
                <th className="p-3">Pelatih</th>
                <th className="p-3">Atlet Binaan</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {assignments.map((assignment) => (
                <tr
                  key={`${assignment.coach_id}-${assignment.athlete_id}`}
                  className="border-b border-slate-800"
                >
                  <td className="p-3">
                    {assignment.coach_name}
                  </td>

                  <td className="p-3 font-medium">
                    {assignment.athlete_name}
                  </td>

                  <td className="p-3">
                    {assignment.category_name}
                  </td>

                  <td className="p-3">
                    <details>
                      <summary className="cursor-pointer text-red-400">
                        Lepas Penugasan
                      </summary>

                      <form
                        action={removeAssignment}
                        className="mt-3 space-y-3"
                      >
                        <input
                          type="hidden"
                          name="coach_id"
                          value={assignment.coach_id}
                        />

                        <input
                          type="hidden"
                          name="athlete_id"
                          value={assignment.athlete_id}
                        />

                        <p className="text-sm text-slate-400">
                          Pelatih akan kehilangan akses
                          terhadap profil atlet ini.
                        </p>

                        <button
                          type="submit"
                          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold"
                        >
                          Ya, Lepas Penugasan
                        </button>
                      </form>
                    </details>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        )}

      </section>

    </main>
  );
}