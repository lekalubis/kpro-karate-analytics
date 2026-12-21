import { redirect } from "next/navigation";
import { getCurrentUser } from "../../lib/auth";
import { login } from "./actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getCurrentUser();

  if (user) {
    redirect("/v2/akun");
  }

  const { status } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050816] p-8 text-white">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#131827] p-8">

        <h1 className="text-center text-3xl font-bold">
          K-PRO Analytics
        </h1>

        <p className="mt-2 text-center text-sm text-slate-400">
          Sistem Analitik Performa Karate
        </p>

        {status === "invalid" && (
          <p className="mt-6 rounded-lg bg-red-950 p-3 text-sm text-red-400">
            Nama pengguna atau kata sandi salah.
          </p>
        )}

        <form action={login} className="mt-8 space-y-5">
          <label className="block">
            Nama Pengguna

            <input
              name="username"
              type="text"
              autoComplete="username"
              maxLength={100}
              required
              placeholder="Masukkan nama pengguna"
              className="mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3"
            />
          </label>

          <label className="block">
            Kata Sandi

            <input
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={256}
              required
              placeholder="Masukkan kata sandi"
              className="mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3"
            />
          </label>

          <button
            type="submit"
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold hover:bg-blue-700"
          >
            Masuk
          </button>
        </form>
      </section>
    </main>
  );
}