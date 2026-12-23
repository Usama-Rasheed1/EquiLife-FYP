import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const INK_SOFT = '#4a6080';
const LINE = '#cfdeeb';
const MIND = '#6a55c2';

const Tip = ({ active, payload, dataKey, max }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-control bg-ink px-3 py-2 text-sm text-white">
      <strong>{row[dataKey] === null ? 'No check-in' : `${row[dataKey]} of ${max}`}</strong> {row.label}
    </div>
  );
};

/** One check-in's scores over five weeks. A dashed line crosses weeks without one. */
export default function TrendChart({ rows, dataKey, max, label }) {
  return (
    <div role="img" aria-label={`${label}. ${rows.map((r) => `${r.label}: ${r[dataKey] ?? 'no check-in'}`).join(', ')}.`}>
      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={rows} margin={{ top: 10, right: 12, bottom: 0, left: -22 }} accessibilityLayer={false}>
          <XAxis dataKey="label" interval={0} tickFormatter={(w) => w.replace('Week ', 'W')} tick={{ fill: INK_SOFT, fontSize: 13 }} tickLine={false} axisLine={{ stroke: LINE }} padding={{ left: 8, right: 8 }} />
          <YAxis domain={[0, max]} ticks={[0, max]} tick={{ fill: INK_SOFT, fontSize: 13 }} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip dataKey={dataKey} max={max} />} cursor={{ stroke: LINE }} />
          <Line dataKey={dataKey} connectNulls stroke={INK_SOFT} strokeWidth={1.5} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} />
          <Line dataKey={dataKey} stroke={MIND} strokeWidth={2} dot={{ r: 5, fill: MIND, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
