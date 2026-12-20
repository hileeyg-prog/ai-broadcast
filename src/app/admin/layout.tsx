"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MENUS } from "@/lib/menus";
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const p = usePathname();
  return (
    <div className="admin">
      <aside>
        <Link href="/" className="back">← 작가 화면</Link>
        <b className="brand">AI 방송국 관리</b>
        {MENUS.map(([n, slug, name]) => (
          <Link key={slug} href={`/admin/${slug}`} className={p === `/admin/${slug}` ? "on" : ""}><span>{n}</span>{name}</Link>
        ))}
      </aside>
      <section>{children}</section>
    </div>
  );
}
