"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  ShieldCheck,
  ShieldAlert,
  Ticket,
  RadioTower,
} from "lucide-react";
import { api, type FiscalConfig } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function StatCard({
  icon: Icon,
  title,
  value,
  description,
  iconClass,
}: {
  icon: React.ElementType;
  title: string;
  value: React.ReactNode;
  description?: string;
  iconClass?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className={cn("size-4 text-muted-foreground", iconClass)} />
      </CardHeader>
      <CardContent>
        <div className="text-xl font-semibold">{value}</div>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

export function DashboardOverview() {
  const { activeCompany } = useAuth();
  const [config, setConfig] = useState<FiscalConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<FiscalConfig>("/fiscal-config")
      .then(setConfig)
      .catch(() => setConfig(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Inicio</h1>
        <p className="text-sm text-muted-foreground">
          Resumen del estado de tu empresa y configuración fiscal.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 w-24 rounded bg-muted" />
              </CardHeader>
              <CardContent>
                <div className="h-6 w-32 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Empresa activa */}
          <StatCard
            icon={Building2}
            title="Empresa activa"
            value={activeCompany?.name ?? "—"}
            description={activeCompany?.taxId ?? undefined}
            iconClass="text-primary"
          />

          {/* Estado del CSD */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Estado del CSD
              </CardTitle>
              {config?.hasCsd ? (
                <ShieldCheck className="size-4 text-emerald-500" />
              ) : (
                <ShieldAlert className="size-4 text-amber-500" />
              )}
            </CardHeader>
            <CardContent>
              {config?.hasCsd ? (
                <>
                  <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 border-0">
                    Configurado
                  </Badge>
                  {config.csdSerialNumber && (
                    <p className="mt-1 text-xs text-muted-foreground font-mono truncate">
                      {config.csdSerialNumber}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/20 border-0">
                    Pendiente
                  </Badge>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Sube tu CSD en Configuración Fiscal.
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Timbres disponibles */}
          <StatCard
            icon={Ticket}
            title="Timbres disponibles"
            value={config?.timbresBalance ?? 0}
            description="Folios fiscales restantes"
            iconClass="text-primary"
          />

          {/* Modo */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Modo actual
              </CardTitle>
              <RadioTower className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {config?.mode === "PRODUCTION" ? (
                <Badge className="bg-primary/15 text-primary hover:bg-primary/20 border-0">
                  Producción
                </Badge>
              ) : (
                <Badge className="bg-sky-500/15 text-sky-700 hover:bg-sky-500/20 border-0">
                  Sandbox
                </Badge>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {config?.mode === "PRODUCTION"
                  ? "Timbrado real ante el SAT."
                  : "Pruebas — sin efectos fiscales."}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Alerta CSD si falta */}
      {!loading && config && !config.hasCsd && (
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-800 text-base">
              <ShieldAlert className="size-4" />
              Certificado de Sello Digital pendiente
            </CardTitle>
            <CardDescription className="text-amber-700">
              Para timbrar facturas necesitas cargar tu CSD (.cer + .key +
              contraseña). Ve a{" "}
              <a
                href="/dashboard/fiscal"
                className="font-medium underline underline-offset-2"
              >
                Configuración Fiscal
              </a>{" "}
              para cargarlo.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
