import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Empty } from "./ui";
type Point = Record<string, string | number | boolean | null>;
export function Trend({
  data,
  series,
  kind = "line",
  height = 245,
}: {
  data: Point[];
  series: { key: string; name: string; color?: string }[];
  kind?: "line" | "bar";
  height?: number;
}) {
  if (
    !data.length ||
    !data.some((d) =>
      series.some((s) => typeof d[s.key] === "number" && d[s.key] !== null),
    )
  )
    return (
      <Empty
        title="No records yet"
        description="Your logged data will appear here."
      />
    );
  const grid = (
    <CartesianGrid
      stroke="var(--line)"
      strokeDasharray="4 4"
      vertical={false}
    />
  );
  const axis = (
    <XAxis
      dataKey="label"
      tick={{ fill: "var(--muted)", fontSize: 11 }}
      axisLine={false}
      tickLine={false}
      minTickGap={12}
    />
  );
  const y = (
    <YAxis
      tick={{ fill: "var(--muted)", fontSize: 11 }}
      axisLine={false}
      tickLine={false}
      width={42}
      allowDecimals
    />
  );
  const tip = (
    <Tooltip
      contentStyle={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 10,
        color: "var(--text)",
      }}
      labelStyle={{ color: "var(--text)" }}
      cursor={{ fill: "var(--hover)" }}
    />
  );
  return (
    <div className="chart" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {kind === "bar" ? (
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
          >
            {grid}
            {axis}
            {y}
            {tip}
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                fill={s.color || ["#e9bd60", "#70bd9e", "#929fe5"][i % 3]}
                radius={[5, 5, 0, 0]}
                maxBarSize={30}
              />
            ))}
          </BarChart>
        ) : (
          <LineChart
            data={data}
            margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
          >
            {grid}
            {axis}
            {y}
            {tip}
            {series.map((s, i) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.name}
                stroke={s.color || ["#e9bd60", "#70bd9e", "#929fe5"][i % 3]}
                strokeWidth={2.6}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                connectNulls={false}
              />
            ))}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
