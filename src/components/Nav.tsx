"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const items = [
  { href: "/", icon: "✍️", label: "넣기" },
  { href: "/talk", icon: "💬", label: "디오와 대화" },
  { href: "/result", icon: "📦", label: "결과 확인" },
  { href: "/station", icon: "📡", label: "방송국" },
];
export default function Nav() {
  const p = usePathname();
  if (p.startsWith("/admin") || p === "/login") return null;
  return (
    <nav className="nav" aria-label="주요 화면">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={p === i.href ? "on" : ""}>
          <span aria-hidden>{i.icon}</span>{i.label}
        </Link>
      ))}
    </nav>
  );
}
