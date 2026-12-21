import Link from "next/link";
import { redirect } from "next/navigation";
import {
  requireUser,
  getAccessibleAthleteIds,
} from "../../lib/auth";
import AthleteAvatar from "../../components/AthleteAvatar";
import { getAthletesV2 } from "../../lib/db-v2";

export const dynamic = "force-dynamic";

export default async function CoachAthletesPage() {
  const user = await requireUser();

  if (user.role !== "coach") {
    redirect("/v2/akses-ditolak");
  }

  const allowedIds = getAccessibleAthleteIds(user);

  const athletes = getAthletesV2().filter(
    (athlete) => allowedIds?.has(athlete.id)
  );

  return (
    <main className="min-h-screen bg-[#050816] p-8 text-white">
      <h1 className="text-3xl font-bold">
        Atlet Binaan
      </h1>

      <p className="mt-2 text-slate-400">
        Total atlet binaan: {athletes.length}
      </p>

      {athletes.length === 0 && (
        <p className="mt-8 text-slate-400">
          Belum ada atlet binaan.
        </p>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {athletes.map((athlete) => (
          <article
            key={athlete.id}
            className="rounded-xl border border-slate-800 bg-[#131827] p-6"
          >
            <AthleteAvatar
              athleteId={athlete.id}
              name={athlete.name}
              photoPath={athlete.photo_path}
              size={72}
            />

            <h2 className="mt-4 text-xl font-semibold">
              {athlete.name}
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              {athlete.category_name}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/v2/atlet/${athlete.id}`}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold"
              >
                Lihat Performa
              </Link>

              <Link
                href={`/v2/atlet/${athlete.id}/evaluasi`}
                className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold"
              >
                Evaluasi Pelatih
              </Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}