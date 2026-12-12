"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShieldCheck,
  FileText,
  Users,
  Package,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

// ── Definición de navegación ─────────────────────────────────────────────────

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  disabled?: boolean;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Inicio",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Configuración Fiscal (CSD)",
    href: "/dashboard/fiscal",
    icon: ShieldCheck,
  },
  {
    label: "Facturas",
    href: "/dashboard/invoices",
    icon: FileText,
    disabled: true,
    badge: "Próximamente",
  },
  {
    label: "Clientes",
    href: "/dashboard/contacts",
    icon: Users,
    disabled: true,
    badge: "Próximamente",
  },
  {
    label: "Productos",
    href: "/dashboard/products",
    icon: Package,
    disabled: true,
    badge: "Próximamente",
  },
];

// ── Sidebar content (compartido entre desktop y móvil) ───────────────────────

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, activeCompany, logout } = useAuth();

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-sidebar-border">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
          UF
        </span>
        <span className="text-base font-semibold text-sidebar-foreground tracking-tight">
          Unifacturas
        </span>
      </div>

      {/* Empresa activa */}
      {activeCompany && (
        <div className="px-5 py-3 border-b border-sidebar-border">
          <p className="text-xs font-medium text-sidebar-foreground/70 uppercase tracking-wider mb-1">
            Empresa activa
          </p>
          <p className="text-sm font-semibold text-sidebar-foreground truncate">
            {activeCompany.name}
          </p>
          <p className="text-xs text-sidebar-foreground/60 font-mono truncate">
            {activeCompany.taxId}
          </p>
        </div>
      )}

      {/* Navegación */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <div key={item.href}>
              {item.disabled ? (
                <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-sidebar-foreground/40 cursor-not-allowed select-none">
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge && (
                    <span className="text-[10px] font-medium bg-sidebar-border text-sidebar-foreground/50 rounded px-1.5 py-0.5">
                      {item.badge}
                    </span>
                  )}
                </div>
              ) : (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {active && <ChevronRight className="size-3 opacity-50" />}
                </Link>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer: usuario + cerrar sesión */}
      <div className="border-t border-sidebar-border px-3 py-3">
        <div className="rounded-xl bg-sidebar-accent/50 px-3 py-2.5 mb-2">
          <p className="text-xs font-medium text-sidebar-foreground truncate">
            {user?.fullName}
          </p>
          <p className="text-xs text-sidebar-foreground/60 truncate">
            {user?.email}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={logout}
          className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10"
        >
          <LogOut className="size-4" />
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}

// ── Shell principal ──────────────────────────────────────────────────────────

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-sidebar">
        <SidebarContent />
      </aside>

      {/* Sidebar móvil (Sheet) */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0 bg-sidebar border-sidebar-border">
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Contenido principal */}
      <div className="flex-1 lg:pl-64 flex flex-col">
        {/* Header móvil */}
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-border bg-background/80 backdrop-blur px-4 lg:hidden">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <span className="font-semibold tracking-tight">Unifacturas</span>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
