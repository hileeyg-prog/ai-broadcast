"use client";
// 관리자 메뉴 공용 목록·추가 패널
import { useCallback, useEffect, useState } from "react";
export type Field = { key: string; label: string; type?: "text" | "textarea" | "select" | "number" | "date" | "url" | "datetime-local"; options?: string[]; labels?: Record<string, string>; wide?: boolean };
export type R = { id: string; createdAt: number } & Record<string, unknown>;
export function useRows(col: string) {
  const [rows, setRows] = useState<R[]>([]);
  const reload = useCallback(() => fetch(`/api/store/${col}`).then((r) => r.json()).then(setRows), [col]);
  useEffect(() => { reload(); }, [reload]);
  const add = async (b: Record<string, unknown>) => {
    const r = await fetch(`/api/store/${col}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
    const j = await r.json(); reload(); return r.ok ? null : (j.error as string);
  };
  const patch = async (id: string, b: Record<string, unknown>) => { await fetch(`/api/store/${col}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...b }) }); reload(); };
  const del = async (id: string) => { await fetch(`/api/store/${col}?id=${id}`, { method: "DELETE" }); reload(); };
  return { rows, reload, add, patch, del };
}
export default function Crud({ col, fields, columns, addLabel = "추가", actions, defaults = {}, filter, render }: {
  col: string; fields: Field[]; columns?: string[]; addLabel?: string; defaults?: Record<string, unknown>; render?: Record<string, (r: R) => React.ReactNode>;
  actions?: (r: R, api: ReturnType<typeof useRows>) => React.ReactNode; filter?: (r: R) => boolean;
}) {
  const api = useRows(col);
  const [f, setF] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const cols = columns ?? fields.map((x) => x.key);
  const label = (k: string) => fields.find((x) => x.key === k)?.label ?? ({ job: "결과물", state: "상태", label: "표기", series: "시리즈", inBook: "단행본", category: "분류", draft: "답글 초안", active: "상태", resolved: "상태" } as Record<string, string>)[k] ?? k;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const b: Record<string, unknown> = { ...defaults };
    fields.forEach((x) => { const v = f[x.key] ?? (x.type === "select" ? x.options?.[0] : ""); b[x.key] = x.type === "number" ? Number(v || 0) : v; });
    const m = await api.add(b); setErr(m ?? ""); if (!m) setF({});
  }
  const rows = filter ? api.rows.filter(filter) : api.rows;
  return (
    <>
      <form className="form" onSubmit={submit}>
        {fields.map((x) => (
          <label key={x.key} className={x.wide || x.type === "textarea" ? "wide" : ""}>{x.label}
            {x.type === "textarea" ? <textarea value={f[x.key] ?? ""} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} />
              : x.type === "select" ? <select value={f[x.key] ?? x.options![0]} onChange={(e) => setF({ ...f, [x.key]: e.target.value })}>{x.options!.map((o) => <option key={o} value={o}>{x.labels?.[o] ?? o}</option>)}</select>
              : <input type={x.type ?? "text"} value={f[x.key] ?? ""} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} />}
          </label>
        ))}
        <div className="wide" style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="sbtn p">{addLabel}</button>{err && <span style={{ color: "var(--red)" }}>{err}</span>}</div>
      </form>
      <table className="t"><thead><tr>{cols.map((c) => <th key={c}>{label(c)}</th>)}<th>등록</th>{actions && <th />}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={cols.length + 2} className="note">아직 없습니다.</td></tr>}
          {rows.map((r) => (
            <tr key={r.id}>{cols.map((c) => <td key={c} style={{ whiteSpace: "pre-wrap", maxWidth: 380 }}>{render?.[c] ? render[c](r) : String(r[c] ?? "").slice(0, 300)}</td>)}
              <td className="note">{new Date(r.createdAt).toLocaleDateString("ko-KR")}</td>
              {actions && <td style={{ whiteSpace: "nowrap" }}>{actions(r, api)}</td>}</tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
