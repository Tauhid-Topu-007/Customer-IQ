import { useEffect, useState } from "react";
import api from "../services/api.js";
import { Empty, PageHead } from "../components/ui.jsx";

export default function Customers() {
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => api.get("/customers", { params: { page, search: search || undefined } }).then((r) => setData(r.data)), 250);
    return () => clearTimeout(t);
  }, [page, search]);

  return (
    <>
      <PageHead title="Customers">{data.total.toLocaleString()} customers in your workspace.</PageHead>
      <div className="mb-4 max-w-xs"><label className="label" htmlFor="s">Search by customer id</label>
        <input id="s" className="field" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} /></div>
      {data.items.length === 0 ? <Empty>No customers match.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full"><thead><tr><th className="th">Customer id</th><th className="th">Segment</th><th className="th">Inputs on file</th></tr></thead>
            <tbody>{data.items.map((c) => (
              <tr key={c._id}><td className="td font-medium">{c.externalCustomerId}</td><td className="td">{c.segment || "-"}</td>
                <td className="td text-muted">{Object.keys(c.features || {}).length} fields</td></tr>))}</tbody></table>
        </div>)}
      <div className="mt-4 flex items-center gap-3 text-sm">
        <button className="btn-quiet" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {data.page || page} of {data.pages || 1}</span>
        <button className="btn-quiet" disabled={page >= (data.pages || 1)} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}
