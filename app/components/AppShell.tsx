import type { ReactNode } from "react";

import { getCurrentUser } from "../lib/auth";
import { logout } from "../v2/login/actions";
import SidebarNav from "./SidebarNav";

const roleLabels = {
  admin: "Admin",
  coach: "Pelatih",
  athlete: "Atlet",
};

export default async function AppShell({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return <>{children}</>;
  }

  const items: {
    label: string;
    href: string;
    activePrefix?: string;
  }[] = [
    {
      label: "Dasbor",
      href: "/v2/akun",
    },
  ];

  if (user.role === "admin") {
    items.push(
      {
        label: "Manajemen Atlet",
        href: "/v2/atlet",
      },
      {
        label: "Manajemen Event",
        href: "/v2/event",
      }
    );
  }

  if (user.role === "coach") {
    items.push({
      label: "Atlet Binaan",
      href: "/v2/atlet-binaan",
      activePrefix: "/v2/atlet",
    });
  }

  if (
    user.role === "athlete" &&
    user.athlete_id !== null
  ) {
    items.push({
      label: "Profil Saya",
      href: `/v2/atlet/${user.athlete_id}`,
    });
  }

  items.push({
    label: "Ranking Atlet",
    href: "/v2/ranking",
  });

  if (user.role === "admin") {
    items.push(
      {
        label: "Manajemen Pengguna",
        href: "/v2/pengguna",
      },
      {
        label: "Penugasan Atlet",
        href: "/v2/pengguna/penugasan",
      }
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white md:flex">

      <aside className="border-b border-slate-800 bg-[#131827] p-5 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r">

        <div className="mb-8 flex items-center gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold">
            KP
          </div>

          <div>
            <h1 className="text-lg font-bold">
              K-PRO
            </h1>

            <p className="text-xs text-slate-400">
              Analitik Performa
            </p>
          </div>

        </div>

        <SidebarNav items={items} />

        <div className="mt-6 border-t border-slate-700 pt-5 md:mt-auto">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-700 font-bold">
              {user.username.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user.username}
              </p>

              <p className="text-xs text-slate-400">
                {roleLabels[user.role]}
              </p>
            </div>

          </div>

          <form action={logout} className="mt-4">
            <button
              type="submit"
              className="w-full rounded-lg border border-red-900 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-950"
            >
              Keluar
            </button>
          </form>

          <p className="mt-5 text-xs text-slate-500">
            Data Simulasi
          </p>

        </div>

      </aside>

      <div className="min-w-0 flex-1">
        {children}
      </div>

    </div>
  );
}

export { AppShell };