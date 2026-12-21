"use client";

import { useState } from "react";
import type { getAthletePerformanceV2 } from "../../../lib/db-v2";

type MatchData =
  ReturnType<typeof getAthletePerformanceV2>[number];

function percent(value: number, total: number) {
  return total > 0 ? (value / total) * 100 : 0;
}

export default function PerformanceCharts({
  matches,
}: {
  matches: MatchData[];
}) {
  const [category, setCategory] = useState("all");

  const categories = Array.from(
    new Map(
      matches.map(match => [
        match.category_id,
        match.category_name,
      ])
    ).entries()
  );

  const filtered = category === "all"
    ? matches
    : matches.filter(
        match => String(match.category_id) === category
      );

  const total = filtered.length;

  const wins = filtered.filter(
    match => match.result === "W"
  ).length;

  const losses = total - wins;

  const scored = filtered.reduce(
    (sum, match) => sum + match.scored, 0
  );

  const conceded = filtered.reduce(
    (sum, match) => sum + match.conceded, 0
  );

  const penalties = filtered.reduce(
    (sum, match) => sum + match.penalties_for, 0
  );

  const techniques = [
    {
      label: "Yuko",
      scored: filtered.reduce(
        (sum, match) => sum + match.yuko_for, 0
      ),
      conceded: filtered.reduce(
        (sum, match) => sum + match.yuko_against, 0
      ),
    },
    {
      label: "Waza-ari",
      scored: filtered.reduce(
        (sum, match) => sum + match.wazaari_for, 0
      ),
      conceded: filtered.reduce(
        (sum, match) => sum + match.wazaari_against, 0
      ),
    },
    {
      label: "Ippon",
      scored: filtered.reduce(
        (sum, match) => sum + match.ippon_for, 0
      ),
      conceded: filtered.reduce(
        (sum, match) => sum + match.ippon_against, 0
      ),
    },
  ];

  const totalFor = techniques.reduce(
    (sum, technique) => sum + technique.scored, 0
  );

  const totalAgainst = techniques.reduce(
    (sum, technique) => sum + technique.conceded, 0
  );

  const recent = filtered.slice(-8);

  const maxScore = Math.max(
    1,
    ...recent.map(match => match.scored),
    ...recent.map(match => match.conceded)
  );

  const averages = [
    {
      label: "Rata-rata Poin Memasukkan",
      value: total > 0 ? (scored / total).toFixed(1) : "—",
    },
    {
      label: "Rata-rata Poin Kemasukan",
      value: total > 0 ? (conceded / total).toFixed(1) : "—",
    },
    {
      label: "Rata-rata Selisih Poin",
      value: total > 0
        ? ((scored - conceded) / total).toFixed(1)
        : "—",
    },
    {
      label: "Rata-rata Pelanggaran",
      value: total > 0
        ? (penalties / total).toFixed(1)
        : "—",
    },
  ];

  return (
    <section className="mt-8 space-y-5">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <h2 className="text-xl font-bold">
          Analisis Performa
        </h2>

        <label className="text-sm text-slate-400">
          Filter Kategori

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="ml-3 rounded-lg border border-slate-700 bg-[#131827] p-3 text-white"
          >
            <option value="all">Semua Kategori</option>

            {categories.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}

          </select>
        </label>

      </div>

      {total === 0 ? (
        <p className="rounded-xl bg-[#131827] p-8 text-center text-slate-400">
          Belum ada data pertandingan untuk dianalisis.
        </p>
      ) : (
        <>

          <p className="text-sm text-slate-400">
            Analisis berdasarkan {total} pertandingan.
          </p>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {averages.map(item => (
              <div
                key={item.label}
                className="rounded-xl bg-[#131827] p-5"
              >
                <p className="text-sm text-slate-400">
                  {item.label}
                </p>

                <p className="mt-3 text-3xl font-bold">
                  {item.value}
                </p>
              </div>
            ))}

          </div>

          <div className="rounded-xl bg-[#131827] p-6">

            <h3 className="text-lg font-semibold">
              Distribusi Kemenangan
            </h3>

            <div className="mt-4 flex justify-between text-sm">
              <span className="text-green-400">
                Menang: {wins} ({percent(wins, total).toFixed(1)}%)
              </span>

              <span className="text-red-400">
                Kalah: {losses} ({percent(losses, total).toFixed(1)}%)
              </span>
            </div>

            <div className="mt-3 flex h-5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="bg-green-600"
                style={{ width: `${percent(wins, total)}%` }}
              />

              <div
                className="bg-red-600"
                style={{ width: `${percent(losses, total)}%` }}
              />
            </div>

          </div>

          <div className="rounded-xl bg-[#131827] p-6">

            <h3 className="text-lg font-semibold">
              Komposisi Teknik
            </h3>

            <div className="mt-3 flex gap-5 text-sm">
              <span className="text-green-400">
                Memasukkan
              </span>

              <span className="text-red-400">
                Kemasukan
              </span>
            </div>

            <div className="mt-6 space-y-5">

              {techniques.map(technique => {

                const forPercent = percent(
                  technique.scored, totalFor
                );

                const againstPercent = percent(
                  technique.conceded, totalAgainst
                );

                return (
                  <div key={technique.label}>

                    <p className="mb-3 font-semibold">
                      {technique.label}
                    </p>

                    <div className="flex items-center gap-3">

                      <div className="h-3 flex-1 rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-green-600"
                          style={{ width: `${forPercent}%` }}
                        />
                      </div>

                      <span className="w-28 text-right text-sm">
                        {technique.scored} ({
                          totalFor > 0
                            ? `${forPercent.toFixed(1)}%`
                            : "—"
                        })
                      </span>

                    </div>

                    <div className="mt-2 flex items-center gap-3">

                      <div className="h-3 flex-1 rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-red-600"
                          style={{ width: `${againstPercent}%` }}
                        />
                      </div>

                      <span className="w-28 text-right text-sm">
                        {technique.conceded} ({
                          totalAgainst > 0
                            ? `${againstPercent.toFixed(1)}%`
                            : "—"
                        })
                      </span>

                    </div>

                  </div>
                );
              })}

            </div>

            <p className="mt-5 text-xs text-slate-400">
              Persentase dihitung berdasarkan jumlah teknik
              yang menghasilkan poin, bukan seluruh percobaan
              serangan.
            </p>

          </div>

          <div className="rounded-xl bg-[#131827] p-6">

            <h3 className="text-lg font-semibold">
              Perbandingan Skor Pertandingan
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Maksimal 8 pertandingan terbaru.
            </p>

            <div className="mt-4 flex gap-5 text-sm">
              <span className="text-green-400">
                Poin memasukkan
              </span>

              <span className="text-red-400">
                Poin kemasukan
              </span>
            </div>

            <div className="mt-6 space-y-5">

              {recent.map(match => (
                <div key={match.id}>

                  <p className="font-medium">
                    vs {match.opponent_name}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {match.event_name} · {match.round_name}
                    {" · "}{match.match_date}
                  </p>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-4 flex-1 rounded bg-slate-800">
                      <div
                        className="h-full rounded bg-green-600"
                        style={{
                          width: `${percent(match.scored, maxScore)}%`,
                        }}
                      />
                    </div>

                    <span className="w-8 text-right">
                      {match.scored}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-4 flex-1 rounded bg-slate-800">
                      <div
                        className="h-full rounded bg-red-600"
                        style={{
                          width: `${percent(match.conceded, maxScore)}%`,
                        }}
                      />
                    </div>

                    <span className="w-8 text-right">
                      {match.conceded}
                    </span>
                  </div>

                </div>
              ))}

            </div>
          </div>

        </>
      )}

    </section>
  );
}