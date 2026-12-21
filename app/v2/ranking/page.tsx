import Link from "next/link";
import {
  getCategoriesV2,
  getRankingsV2,
} from "../../lib/db-v2";
import {
  requireUser,
  getAccessibleAthleteIds,
} from "../../lib/auth";

export const dynamic = "force-dynamic";

export default async function RankingPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const user = await requireUser();
  const allowedAthleteIds = getAccessibleAthleteIds(user);
  const params = await searchParams;
  const categories = getCategoriesV2();

  const selectedCategory =
    categories.find(
      (category) => category.id === Number(params.category)
    ) ?? categories[0];

  const rankings = selectedCategory
    ? getRankingsV2(selectedCategory.id)
    : [];

  return (
    <main className="min-h-screen bg-[#050816] p-8 text-white">
      <h1 className="text-3xl font-bold">
        Ranking Atlet
      </h1>

      <p className="mt-2 text-slate-400">
        Akumulasi poin ranking per kategori pertandingan
      </p>

      <section className="mt-8 rounded-xl bg-[#131827] p-6">
        <h2 className="mb-4 text-lg font-semibold">
          Pilih Kategori
        </h2>

        <div className="flex flex-wrap gap-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/v2/ranking?category=${category.id}`}
              className={`rounded-lg px-4 py-3 text-sm font-medium ${
                selectedCategory?.id === category.id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 overflow-x-auto rounded-xl bg-[#131827] p-6">
        <h2 className="mb-2 text-xl font-bold">
          {selectedCategory?.name ?? "Belum ada kategori"}
        </h2>

        <p className="mb-6 text-sm text-slate-400">
          {rankings.length} atlet teranking
        </p>

        {rankings.length === 0 ? (
          <p className="py-8 text-center text-slate-400">
            Belum ada data poin ranking pada kategori ini.
          </p>
        ) : (
          <table className="w-full text-left">
            <thead className="border-b border-slate-700 text-sm text-slate-400">
              <tr>
                <th className="p-4">Ranking</th>
                <th className="p-4">Nama Atlet</th>
                <th className="p-4">Klub</th>
                <th className="p-4">Provinsi</th>
                <th className="p-4 text-center">Event</th>
                <th className="p-4 text-right">Total Poin</th>
              </tr>
            </thead>

            <tbody>
              {rankings.map((athlete) => (
                <tr
                  key={athlete.athlete_id}
                  className="border-b border-slate-800 hover:bg-slate-800/50"
                >
                  <td className="p-4 text-xl font-bold text-blue-400">
                    #{athlete.ranking}
                  </td>

                  <td className="p-4">
                    {allowedAthleteIds === null ||
                    allowedAthleteIds.has(athlete.athlete_id) ? (
                         <Link
                            href={`/v2/atlet/${athlete.athlete_id}`}
                            className="font-semibold hover:text-blue-400"
                         >
                          {athlete.athlete_name}
                         </Link>
                    ) : (
                     <span className="font-semibold">
                     {athlete.athlete_name}
                    </span>
                    )}

                    <p className="mt-1 text-xs text-slate-400">
                      {athlete.athlete_code}
                    </p>
                  </td>

                  <td className="p-4">{athlete.club}</td>
                  <td className="p-4">{athlete.province}</td>

                  <td className="p-4 text-center">
                    {athlete.event_count}
                  </td>

                  <td className="p-4 text-right text-lg font-bold text-blue-400">
                    {athlete.total_points}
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