"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type MenuItem = {
  label: string;
  href: string;
  activePrefix?: string;
};

export default function SidebarNav({
  items,
}: {
  items: MenuItem[];
}) {
  const pathname = usePathname() ?? "";

  const activeItem = items
    .filter((item) => {
      const prefix =
        item.activePrefix ?? item.href;

      return (
         pathname === item.href ||
         pathname === prefix ||
         pathname.startsWith(`${prefix}/`)
      );
    })
    .sort(
      (a, b) =>
        (b.activePrefix ?? b.href).length -
        (a.activePrefix ?? a.href).length
    )[0];

  return (
    <nav className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={
            activeItem?.href === item.href
              ? "page"
              : undefined
          }
          className={`whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
            activeItem?.href === item.href
              ? "bg-blue-600 text-white"
              : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}