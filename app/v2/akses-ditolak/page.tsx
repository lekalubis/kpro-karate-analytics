import Link from "next/link";
import { requireUser } from "../../lib/auth";

export const dynamic = "force-dynamic";

export default async function AccessDeniedPage() {
  await requireUser();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050816] p-8 text-white">
      <section className="max-w-md rounded-xl bg-[#131827] p-10 text-center">
        <p className="text-6xl font-bold text-red-400">
          403
        </p>

        <h1 className="mt-4 text-2xl font-bold">
          Akses Ditolak
        </h1>

        <p className="mt-3 text-slate-400">
          Anda tidak memiliki izin untuk mengakses
          halaman ini.
        </p>

        <Link
          href="/v2/akun"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-700"
        >
          Kembali ke Akun
        </Link>
      </section>
    </main>
  );
}