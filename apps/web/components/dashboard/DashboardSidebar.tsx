"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type DashboardSidebarProps = {
  organizationName?: string;
  organizationRole?: string;
};

type NavigationItem = {
  label: string;
  icon: string;
  href: string;
};

const workspaceLinks: NavigationItem[] = [
  { label: "Vue d'ensemble", icon: "⌂", href: "/dashboard" },
  { label: "Commandes", icon: "▤", href: "/dashboard/orders" },
  { label: "Menu", icon: "☷", href: "/dashboard/menu" },
  { label: "Réservations", icon: "▦", href: "/dashboard/reservations" },
  { label: "Clients", icon: "♙", href: "/dashboard/customers" },
  { label: "Restaurants", icon: "▥", href: "/dashboard/restaurants" },
];

const managementLinks: NavigationItem[] = [
  { label: "Équipe", icon: "♧", href: "/dashboard/team" },
  { label: "Établissements", icon: "⌖", href: "/dashboard/locations" },
  { label: "Paramètres", icon: "⚙", href: "/dashboard/settings" },
];

export default function DashboardSidebar({
  organizationName,
  organizationRole,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderLinks(links: NavigationItem[]) {
    return links.map((item) => {
      const active = isActive(item.href);

      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={`group flex items-center gap-3 border-l-2 px-3 py-2.5 text-[13px] transition-colors ${
            active
              ? "border-neutral-950 bg-neutral-100 font-semibold text-neutral-950"
              : "border-transparent text-neutral-500 hover:bg-neutral-50 hover:text-neutral-950"
          }`}
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center text-[17px] ${
              active ? "text-neutral-950" : "text-neutral-400 group-hover:text-neutral-700"
            }`}
            aria-hidden="true"
          >
            {item.icon}
          </span>
          <span>{item.label}</span>
          {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-neutral-950" />}
        </Link>
      );
    });
  }

  return (
    <>
      <aside className="hidden h-dvh w-62 shrink-0 flex-col border-r border-neutral-200 bg-white lg:flex">
        <Link
          href="/dashboard"
          className="flex h-19 items-center gap-3 border-b border-neutral-100 px-6"
        >
          <span className="flex h-9 w-9 items-center justify-center bg-neutral-950 text-sm font-bold text-white">
            R.
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold tracking-tight text-neutral-950">
              Restaurant OS
            </span>
            <span className="mt-0.5 block text-[10px] tracking-wide text-neutral-400">
              RESTAURANT MANAGEMENT
            </span>
          </span>
        </Link>

        <div className="flex-1 overflow-y-auto px-3 py-7">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
            Espace de travail
          </p>
          <nav className="space-y-1">{renderLinks(workspaceLinks)}</nav>

          <p className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
            Administration
          </p>
          <nav className="space-y-1">{renderLinks(managementLinks)}</nav>
        </div>

        <div className="border-t border-neutral-100 p-4">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-neutral-100 text-sm font-semibold text-neutral-700">
              {organizationName?.charAt(0).toUpperCase() ?? "R"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-neutral-900">
                {organizationName ?? "Votre organisation"}
              </span>
              <span className="mt-0.5 block text-[11px] capitalize text-neutral-400">
                {organizationRole ?? "Espace professionnel"}
              </span>
            </span>
            <span className="text-lg leading-none text-neutral-300">···</span>
          </div>
        </div>
      </aside>

      <div className="shrink-0 border-b border-neutral-200 bg-white lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center bg-neutral-950 text-xs font-bold text-white">
              R.
            </span>
            <span className="text-sm font-semibold tracking-tight">Restaurant OS</span>
          </Link>
          <span className="max-w-[42%] truncate text-xs text-neutral-500">
            {organizationName ?? "Espace de travail"}
          </span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {[...workspaceLinks, ...managementLinks].map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 border-b-2 px-3 py-2 text-xs transition-colors ${
                  active
                    ? "border-neutral-950 font-semibold text-neutral-950"
                    : "border-transparent text-neutral-500"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
