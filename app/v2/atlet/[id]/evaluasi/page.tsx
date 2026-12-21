import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import {
  getAthletesV2,
  getAthleteHistoryV2,
  getCoachEvaluationsV2,
  getVisibleEvaluationsV2,
} from "../../../../lib/db-v2";

import { requireAthleteAccess } from "../../../../lib/auth";

import {
  saveEvaluation,
  deleteEvaluation,
} from "./actions";

export const dynamic = "force-dynamic";

type Evaluation = ReturnType<
  typeof getCoachEvaluationsV2
>[number];

type History = ReturnType<
  typeof getAthleteHistoryV2
>;

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3 text-white";

function EvaluationForm({
  athleteId,
  history,
  evaluation,
}: {
  athleteId: number;
  history: History;
  evaluation?: Evaluation;
}) {
  return (
    <form
      action={saveEvaluation}
      className="space-y-5"
    >
      <input
        type="hidden"
        name="athlete_id"
        value={athleteId}
      />

      {evaluation && (
        <input
          type="hidden"
          name="evaluation_id"
          value={evaluation.id}
        />
      )}

      <label className="block">
        Event

        <select
          name="event_entry_id"
          defaultValue={evaluation?.event_entry_id ?? ""}
          className={inputStyle}
        >
          <option value="">
            Evaluasi Umum
          </option>

          {history.map((event) => (
            <option
              key={event.id}
              value={event.id}
            >
              {event.event_name} — {event.category_name}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        Kelebihan Atlet

        <textarea
          name="strengths"
          defaultValue={evaluation?.strengths ?? ""}
          rows={4}
          maxLength={2000}
          required
          className={inputStyle}
        />
      </label>

      <label className="block">
        Aspek yang Perlu Ditingkatkan

        <textarea
          name="improvements"
          defaultValue={evaluation?.improvements ?? ""}
          rows={4}
          maxLength={2000}
          required
          className={inputStyle}
        />
      </label>

      <label className="block">
        Rekomendasi Latihan

        <textarea
          name="recommendation"
          defaultValue={evaluation?.recommendation ?? ""}
          rows={4}
          maxLength={2000}
          required
          className={inputStyle}
        />
      </label>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          name="visible_to_athlete"
          defaultChecked={
            evaluation?.visible_to_athlete ?? false
          }
          className="h-4 w-4 accent-blue-600"
        />

        Tampilkan evaluasi kepada atlet
      </label>

      <button
        type="submit"
        className="rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-700"
      >
        {evaluation
          ? "Simpan Perubahan"
          : "Simpan Evaluasi"}
      </button>
    </form>
  );
}

export default async function EvaluationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { id } = await params;
  const { status } = await searchParams;

  const athleteId = Number(id);

  const user = await requireAthleteAccess(athleteId);

  if (user.role === "admin") {
    redirect("/v2/akses-ditolak");
  }

  const isCoach = user.role === "coach";

  const athlete = getAthletesV2().find(
    (item) => item.id === athleteId
  );

  if (!athlete) {
    notFound();
  }

  const history = isCoach
    ? getAthleteHistoryV2(athleteId)
    : [];

  const evaluations = isCoach
    ? getCoachEvaluationsV2(athleteId, user.id)
    : getVisibleEvaluationsV2(athleteId);

  const messages: Record<string, string> = {
    saved: "Evaluasi berhasil disimpan.",
    deleted: "Evaluasi berhasil dihapus.",
    invalid: "Data evaluasi tidak valid.",
    unavailable: "Evaluasi tidak dapat diproses.",
  };

  const success =
    status === "saved" ||
    status === "deleted";

  return (
    <main className="min-h-screen bg-[#050816] p-8 text-white">

      <Link
        href={`/v2/atlet/${athleteId}`}
        className="text-sm text-blue-400 hover:underline"
      >
        ← Kembali ke Profil Atlet
      </Link>

      <h1 className="mt-6 text-3xl font-bold">
        Evaluasi Pelatih
      </h1>

      <p className="mt-2 text-slate-400">
        {athlete.name} — {athlete.category_name}
      </p>

      {isCoach && status && messages[status] && (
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

      {isCoach && (
        <section className="mt-8 rounded-xl bg-[#131827] p-6">
          <h2 className="mb-6 text-xl font-bold">
            Tambah Evaluasi
          </h2>

          <EvaluationForm
            athleteId={athleteId}
            history={history}
          />
        </section>
      )}

      <section className="mt-8">

        <h2 className="mb-5 text-xl font-bold">
          Riwayat Evaluasi ({evaluations.length})
        </h2>

        {evaluations.length === 0 && (
          <p className="text-slate-400">
            {isCoach
              ? "Belum ada evaluasi pelatih."
              : "Belum ada evaluasi yang dibagikan kepada Anda."}
          </p>
        )}

        <div className="space-y-4">

          {evaluations.map((evaluation) => (
            <article
              key={evaluation.id}
              className="rounded-xl bg-[#131827] p-6"
            >
              <h3 className="text-lg font-bold">
                {evaluation.event_name}
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Pelatih: {evaluation.coach_name}
              </p>

              <p className="mt-1 text-sm text-slate-400">
                {evaluation.created_at}
              </p>

              <div className="mt-6 space-y-5">

                <div>
                  <h4 className="font-semibold text-green-400">
                    Kelebihan Atlet
                  </h4>

                  <p className="mt-2 whitespace-pre-wrap">
                    {evaluation.strengths}
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-amber-400">
                    Aspek yang Perlu Ditingkatkan
                  </h4>

                  <p className="mt-2 whitespace-pre-wrap">
                    {evaluation.improvements}
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-blue-400">
                    Rekomendasi Latihan
                  </h4>

                  <p className="mt-2 whitespace-pre-wrap">
                    {evaluation.recommendation}
                  </p>
                </div>

              </div>

              {isCoach && (
                <div className="mt-6 space-y-4 border-t border-slate-700 pt-4">

                  <p className="text-sm text-slate-400">
                    {evaluation.visible_to_athlete
                      ? "Visibilitas: Pelatih dan Atlet"
                      : "Visibilitas: Internal Pelatih"}
                  </p>

                  <details>
                    <summary className="cursor-pointer font-medium text-blue-400">
                      Edit Evaluasi
                    </summary>

                    <div className="mt-4">
                      <EvaluationForm
                        athleteId={athleteId}
                        history={history}
                        evaluation={evaluation}
                      />
                    </div>
                  </details>

                  <details>
                    <summary className="cursor-pointer font-medium text-red-400">
                      Hapus Evaluasi
                    </summary>

                    <form
                      action={deleteEvaluation}
                      className="mt-4 rounded-lg border border-red-900 p-4"
                    >
                      <input
                        type="hidden"
                        name="athlete_id"
                        value={athleteId}
                      />

                      <input
                        type="hidden"
                        name="evaluation_id"
                        value={evaluation.id}
                      />

                      <p className="mb-3 text-sm text-slate-300">
                        Evaluasi yang dihapus tidak dapat dikembalikan.
                      </p>

                      <button
                        type="submit"
                        className="rounded-lg bg-red-600 px-4 py-2 font-semibold"
                      >
                        Ya, Hapus Evaluasi
                      </button>
                    </form>
                  </details>

                </div>
              )}

            </article>
          ))}

        </div>
      </section>

    </main>
  );
}