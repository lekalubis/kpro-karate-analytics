import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";

import { requireAdmin } from "../../../../lib/auth";
import { getAthletesV2 } from "../../../../lib/db-v2";

import {
  uploadPhoto,
  deletePhoto,
} from "./actions";

export const dynamic = "force-dynamic";

const messages: Record<string, string> = {
  saved: "Foto profil berhasil disimpan.",
  deleted: "Foto profil berhasil dihapus.",
  invalid: "Format, ukuran, atau isi gambar tidak valid.",
};

export default async function ManagePhotoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();

  const { id } = await params;
  const { status } = await searchParams;

  const athleteId = Number(id);

  const athlete = getAthletesV2().find(
    (item) => item.id === athleteId
  );

  if (!athlete) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#050816] p-8 text-white">

      <Link
        href={`/v2/atlet/${athleteId}`}
        className="text-sm text-blue-400 hover:underline"
      >
        ← Kembali ke Profil Atlet
      </Link>

      <h1 className="mt-6 text-3xl font-bold">
        Kelola Foto Profil
      </h1>

      <p className="mt-2 text-slate-400">
        {athlete.name}
      </p>

      {status && messages[status] && (
        <p className="mt-5 rounded-lg bg-slate-800 p-4">
          {messages[status]}
        </p>
      )}

      <section className="mt-8 max-w-xl rounded-xl bg-[#131827] p-6">

        <div className="mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-full bg-blue-950">

          {athlete.photo_path ? (
            <Image
              src={`/v2/atlet/${athleteId}/foto`}
              alt={`Foto ${athlete.name}`}
              width={160}
              height={160}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-5xl font-bold text-blue-300">
              {athlete.name.charAt(0).toUpperCase()}
            </span>
          )}

        </div>

        <form
          action={uploadPhoto}
          className="mt-8 space-y-4"
        >
          <input
            type="hidden"
            name="athlete_id"
            value={athleteId}
          />

          <label className="block font-medium">
            Pilih Foto
          </label>

          <input
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            required
            className="w-full rounded-lg border border-slate-700 p-3"
          />

          <p className="text-sm text-slate-400">
            JPG, PNG, atau WebP. Maksimal 800 KB.
          </p>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold"
          >
            Simpan Foto
          </button>
        </form>

        {athlete.photo_path && (
          <details className="mt-6">
            <summary className="cursor-pointer text-red-400">
              Hapus Foto
            </summary>

            <form
              action={deletePhoto}
              className="mt-3 space-y-3"
            >
              <input
                type="hidden"
                name="athlete_id"
                value={athleteId}
              />

              <p className="text-sm text-slate-400">
                Foto yang tersimpan akan dihapus.
              </p>

              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-2"
              >
                Ya, Hapus Foto
              </button>

            </form>
          </details>
        )}

      </section>
    </main>
  );
}