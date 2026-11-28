import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../services/api.js";
import { Empty, PageHead, Panel } from "../components/ui.jsx";

const Chart = ({ data, x, y, color }) => (
  <div className="h-60"><ResponsiveContainer><BarChart data={data}><CartesianGrid strokeDasharray="3 3" vertical={false} />
    <XAxis dataKey={x} tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey={y} fill={color} /></BarChart></ResponsiveContainer></div>
);

export default function Dashboard() {
  const [o, setO] = useState(null);
  const [churn, setChurn] = useState([]);
  const [purchase, setPurchase] = useState([]);
  useEffect(() => {
    api.get("/analytics/overview").then((r) => setO(r.data));
    api.get("/analytics/risk/churn").then((r) => setChurn(r.data));
    api.get("/analytics/risk/purchase").then((r) => setPurchase(r.data));
  }, []);
  if (!o) return <p className="text-muted">Loading…</p>;
  const total = o.predictionsByModel.reduce((a, b) => a + b.count, 0);
  return (
    <>
      <PageHead title="Overview">Your customers, segments and the latest model scores.</PageHead>
      {o.totalCustomers === 0 && <div className="mb-6"><Empty>No customers yet. Upload a CSV on the Data page to get started.</Empty></div>}
      <dl className="mb-6 flex flex-wrap gap-x-12 gap-y-3">
        <div><dt className="text-sm text-muted">Customers</dt><dd className="font-display text-3xl font-bold">{o.totalCustomers.toLocaleString()}</dd></div>
        <div><dt className="text-sm text-muted">Predictions saved</dt><dd className="font-display text-3xl font-bold">{total.toLocaleString()}</dd></div>
      </dl>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Customers per segment">{o.segments.length ? <Chart data={o.segments} x="segment" y="count" color="#12595B" /> : <Empty>Run segmentation on the Segments page.</Empty>}</Panel>
        <Panel title="Churn risk levels">{churn.length ? <Chart data={churn} x="level" y="count" color="#B3261E" /> : <Empty>Score customers on the Churn risk page.</Empty>}</Panel>
        <Panel title="Repeat-purchase levels">{purchase.length ? <Chart data={purchase} x="level" y="count" color="#4A6FA5" /> : <Empty>No repeat-purchase scores yet.</Empty>}</Panel>
      </div>
    </>
  );
}
