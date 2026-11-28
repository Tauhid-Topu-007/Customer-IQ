import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function ShapBars({ factors }) {
  const data = factors.map((f) => ({ ...f, label: f.feature.replace(/_/g, " ") }));
  return (
    <div>
      <div className="h-56" role="img" aria-label="Top factors behind this prediction">
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 20, right: 10 }}>
            <XAxis type="number" tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="label" width={150} tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => v.toFixed(4)} />
            <Bar dataKey="shap_value" name="SHAP value">
              {data.map((d, i) => <Cell key={i} fill={d.shap_value >= 0 ? "#B3261E" : "#2E7D5B"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-sm text-muted">Red bars push the prediction up, green bars push it down. They describe the model's behaviour, not causes.</p>
    </div>
  );
}
