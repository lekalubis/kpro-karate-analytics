"use client";

import { useState } from "react";
import { addMatch } from "../../actions";
import type { getEventMatchesV2 } from "../../../../lib/db-v2";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#050816] p-3";

type MatchData = ReturnType<typeof getEventMatchesV2>[number];

type Participant = {
  id: number;
  athlete_name: string;
  athlete_code: string;
};

type Props = {
  eventId: number;
  categoryId: number;
  startDate: string;
  endDate: string;
  participants: Participant[];
  match?: MatchData;
};

export default function MatchForm({
  eventId,
  categoryId,
  startDate,
  endDate,
  participants,
  match,
}: Props) {
  const [chosen, setChosen] = useState({
    aka: String(match?.aka_entry_id ?? ""),
    ao: String(match?.ao_entry_id ?? ""),
  });

  const [counts, setCounts] = useState<Record<string, string>>({
    aka_yuko: String(match?.aka_yuko ?? 0),
    aka_wazaari: String(match?.aka_wazaari ?? 0),
    aka_ippon: String(match?.aka_ippon ?? 0),
    ao_yuko: String(match?.ao_yuko ?? 0),
    ao_wazaari: String(match?.ao_wazaari ?? 0),
    ao_ippon: String(match?.ao_ippon ?? 0),
  });

  const sides = ["aka", "ao"] as const;

  const techniques = [
    { key: "yuko", label: "Yuko (1 poin)" },
    { key: "wazaari", label: "Waza-ari (2 poin)" },
    { key: "ippon", label: "Ippon (3 poin)" },
  ];

  function calculateScore(side: string) {
    return (
      Number(counts[`${side}_yuko`]) +
      2 * Number(counts[`${side}_wazaari`]) +
      3 * Number(counts[`${side}_ippon`])
    );
  }

  const akaOverride =
    match && match.aka_score !== (
      match.aka_yuko +
      2 * match.aka_wazaari +
      3 * match.aka_ippon
    ) ? match.aka_score : "";

  const aoOverride =
    match && match.ao_score !== (
      match.ao_yuko +
      2 * match.ao_wazaari +
      3 * match.ao_ippon
    ) ? match.ao_score : "";

  return (
    <form action={addMatch} className="space-y-6">

      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="category_id" value={categoryId} />

      {match && (
        <input type="hidden" name="match_id" value={match.id} />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <label>
          Babak Pertandingan
          <input
            name="round_name"
            defaultValue={match?.round_name}
            maxLength={100}
            required
            className={inputStyle}
          />
        </label>

        <label>
          Tanggal Pertandingan
          <input
            type="date"
            name="match_date"
            min={startDate}
            max={endDate || undefined}
            defaultValue={match?.match_date ?? startDate}
            required
            className={inputStyle}
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sides.map(side => (
          <div
            key={side}
            className={`rounded-xl border p-5 ${
              side === "aka"
                ? "border-red-900 bg-red-950/30"
                : "border-blue-900 bg-blue-950/30"
            }`}
          >
            <h3 className={`text-xl font-bold ${
              side === "aka" ? "text-red-400" : "text-blue-400"
            }`}>
              {side.toUpperCase()}
            </h3>

            <label className="mt-3 block">
              Pilih Atlet

              <select
                name={`${side}_entry_id`}
                value={chosen[side]}
                onChange={e =>
                  setChosen(previous => ({
                    ...previous,
                    [side]: e.target.value,
                  }))
                }
                required
                className={inputStyle}
              >
                <option value="" disabled>
                  Pilih {side.toUpperCase()}
                </option>

                {participants.filter(p =>
                  String(p.id) !==
                  chosen[side === "aka" ? "ao" : "aka"]
                ).map(p => (
                  <option key={p.id} value={p.id}>
                    {p.athlete_name} — {p.athlete_code}
                  </option>
                ))}

              </select>
            </label>
          </div>
        ))}
      </div>

      <h3 className="text-lg font-semibold">
        Pencatatan Teknik
      </h3>

      <div className="overflow-x-auto">
        <table className="w-full text-center">
          <thead>
            <tr>
              <th className="p-3 text-red-400">AKA</th>
              <th className="p-3 text-slate-400">Teknik</th>
              <th className="p-3 text-blue-400">AO</th>
            </tr>
          </thead>

          <tbody>
            {techniques.map(technique => (
              <tr key={technique.key} className="border-t border-slate-800">

                {sides.map(side => {
                  const key = `${side}_${technique.key}`;

                  return (
                    <td key={side} className="p-3">
                      <input
                        type="number"
                        name={key}
                        aria-label={`${side.toUpperCase()} ${technique.label}`}
                        value={counts[key]}
                        onChange={e =>
                          setCounts(previous => ({
                            ...previous,
                            [key]: e.target.value,
                          }))
                        }
                        min="0"
                        max="1000"
                        required
                        className={inputStyle}
                      />
                    </td>
                  );
                }).flatMap((cell, index) =>
                  index === 0
                    ? [
                        cell,
                        <td key="label" className="p-3">
                          {technique.label}
                        </td>,
                      ]
                    : [cell]
                )}

              </tr>
            ))}

            <tr className="border-t border-slate-800">
              <td className="p-3">
                <input
                  type="number"
                  name="aka_penalties"
                  aria-label="Pelanggaran AKA"
                  defaultValue={match?.aka_penalties ?? 0}
                  min="0"
                  max="5"
                  required
                  className={inputStyle}
                />
              </td>

              <td className="p-3">Pelanggaran</td>

              <td className="p-3">
                <input
                  type="number"
                  name="ao_penalties"
                  aria-label="Pelanggaran AO"
                  defaultValue={match?.ao_penalties ?? 0}
                  min="0"
                  max="5"
                  required
                  className={inputStyle}
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="rounded-xl bg-[#050816] p-6 text-center">
        <p className="text-sm text-slate-400">
          Skor Berdasarkan Teknik
        </p>

        <div className="mt-4 flex justify-center gap-8 text-5xl font-bold">
          <span className="text-red-400">
            {calculateScore("aka")}
          </span>

          <span className="text-slate-500">:</span>

          <span className="text-blue-400">
            {calculateScore("ao")}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">

        <label>
          Skor Akhir AKA (Opsional)
          <input
            type="number"
            name="aka_score"
            defaultValue={akaOverride}
            min="0"
            placeholder="Otomatis"
            className={inputStyle}
          />
        </label>

        <label>
          Skor Akhir AO (Opsional)
          <input
            type="number"
            name="ao_score"
            defaultValue={aoOverride}
            min="0"
            placeholder="Otomatis"
            className={inputStyle}
          />
        </label>

        <label>
          Jenis Keputusan
          <select
            name="decision_type"
            defaultValue={match?.decision_type ?? "SCORE"}
            className={inputStyle}
          >
            <option value="SCORE">Skor</option>
            <option value="TIEBREAK">Keputusan Skor Imbang</option>
            <option value="DISQUALIFICATION">Diskualifikasi</option>
            <option value="OTHER">Keputusan Lainnya</option>
          </select>
        </label>

        <label>
          Pemenang
          <select
            name="winner_side"
            defaultValue={match?.winner_side ?? ""}
            required
            className={inputStyle}
          >
            <option value="" disabled>Pilih pemenang</option>
            <option value="AKA">AKA</option>
            <option value="AO">AO</option>
          </select>
        </label>

      </div>

      <p className="text-sm text-slate-400">
        Kosongkan skor akhir untuk menggunakan
        perhitungan otomatis berdasarkan teknik.
      </p>

      <button
        type="submit"
        className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium"
      >
        {match
          ? "Simpan Perubahan"
          : "Simpan Hasil Pertandingan"}
      </button>

    </form>
  );
}