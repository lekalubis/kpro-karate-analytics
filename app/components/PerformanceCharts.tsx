"use client";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type Match = {
  id: number;
  athlete_name: string;
  opponent: string;
  match_date: string;
  scored: number;
  conceded: number;
};

type ChartProps = {
  matches: Match[];
  wins: number;
  losses: number;
};

export default function PerformanceCharts({
  matches,
  wins,
  losses,
}: ChartProps) {
  const chartData = [...matches]
    .sort(
      (a, b) =>
        a.match_date.localeCompare(b.match_date) ||
        a.id - b.id
    )
    .map((match, index) => ({
      label: `P${index + 1}`,
      athlete: match.athlete_name,
      opponent: match.opponent,
      scored: match.scored,
      conceded: match.conceded,
      difference: match.scored - match.conceded,
    }));

  const resultData = [
    { name: "Menang", value: wins, fill: "#22c55e" },
    { name: "Kalah", value: losses, fill: "#ef4444" },
  ].filter((item) => item.value > 0);

  const tooltipStyle = {
    backgroundColor: "#131827",
    border: "1px solid #374151",
    borderRadius: "8px",
    color: "#ffffff",
  };

  const tickStyle = {
    fill: "#9ca3af",
    fontSize: 12,
  };

  const tooltipLabel = (label: unknown) => {
    const match = chartData.find(
      (item) => item.label === String(label)
    );

    return match
      ? `${match.athlete} vs ${match.opponent}`
      : String(label ?? "");
  };

  if (matches.length === 0) {
    return (
      <div className="mt-8 rounded-xl bg-[#131827] p-6 text-gray-400">
        Belum ada data pertandingan untuk divisualisasikan.
      </div>
    );
  }

  return (
    <section className="mt-8 grid gap-4 lg:grid-cols-3">

      {/* BAR CHART */}
      <div className="min-w-0 rounded-xl bg-[#131827] p-6 lg:col-span-2">
        <h2 className="mb-6 text-xl font-bold">
          Perbandingan Poin Pertandingan
        </h2>

        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <CartesianGrid
              stroke="#374151"
              strokeDasharray="3 3"
            />

            <XAxis dataKey="label" tick={tickStyle} />
            <YAxis
              tick={tickStyle}
              allowDecimals={false}
            />

            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={tooltipLabel}
            />

            <Legend />

            <Bar
              dataKey="scored"
              name="Poin Masuk"
              fill="#38bdf8"
              radius={[4, 4, 0, 0]}
            />

            <Bar
              dataKey="conceded"
              name="Poin Lawan"
              fill="#f59e0b"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* DONUT CHART */}
      <div className="min-w-0 rounded-xl bg-[#131827] p-6">
        <h2 className="mb-6 text-xl font-bold">
          Distribusi Kemenangan
        </h2>

        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={resultData}
              dataKey="value"
              nameKey="name"
              innerRadius="45%"
              outerRadius="75%"
              paddingAngle={resultData.length > 1 ? 3 : 0}
              stroke="none"
            />

            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>

        <p className="text-center text-sm text-gray-400">
          {wins} menang · {losses} kalah
        </p>
      </div>

      {/* LINE CHART */}
      <div className="min-w-0 rounded-xl bg-[#131827] p-6 lg:col-span-3">
        <h2 className="mb-2 text-xl font-bold">
          Selisih Poin per Pertandingan
        </h2>

        <p className="mb-6 text-sm text-gray-400">
          Poin masuk dikurangi poin lawan
        </p>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid
              stroke="#374151"
              strokeDasharray="3 3"
            />

            <XAxis dataKey="label" tick={tickStyle} />

            <YAxis
              tick={tickStyle}
              allowDecimals={false}
              domain={[
                Math.min(-1, ...chartData.map((m) => m.difference)),
                Math.max(1, ...chartData.map((m) => m.difference)),
              ]}
            />

            <ReferenceLine
              y={0}
              stroke="#9ca3af"
              strokeDasharray="5 5"
            />

            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={tooltipLabel}
            />

            <Legend />

            <Line
              type="linear"
              dataKey="difference"
              name="Selisih Poin"
              stroke="#22c55e"
              strokeWidth={3}
              dot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}