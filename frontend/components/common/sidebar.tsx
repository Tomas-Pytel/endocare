"use client";

import Link from "next/link";
import { signedUser } from "@/mock/data";
import { usePathname } from "next/navigation";
import { AppSection, NavItem } from "@/types/common";
import { getNavItems } from "@/lib/auth/access";

export const Sidebar = () => {
  const currentUser = signedUser;
  const activeSection: AppSection = usePathname()!.split("/")[1] as AppSection;
  const waitingCount = 5;
  const pendingLabCount = 2;

  if (!currentUser) return null;

  const navItems: NavItem[] = getNavItems(currentUser.role, {
    waitingCount,
    pendingLabCount,
  });

  return (
    <aside className="w-60 bg-white border-r border-border flex flex-col shrink-0">
      <div className="p-4 border-b border-border/60">
        <div className="text-[11px] font-semibold text-muted uppercase tracking-wider">
          Navigácia
        </div>
      </div>

      {/** Navigation Links */}
      <nav className="flex-1 py-3 px-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <Link
              key={item.id}
              href={`/${item.id}`}
              prefetch={false}
              aria-current={isActive ? "page" : undefined}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors text-left relative cursor-pointer ${
                isActive
                  ? "bg-primary-light text-primary font-semibold"
                  : "text-muted hover:text-foreground hover:bg-background"
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1 bottom-1 w-1 bg-primary rounded-r" />
              )}
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? "text-primary" : "text-muted"}`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.count !== undefined && item.count > 0 && (
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};
