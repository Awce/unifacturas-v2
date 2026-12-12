"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth, type RegisterPayload } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

// Catálogo básico SAT de regímenes fiscales
const TAX_REGIMES = [
  { code: "601", label: "601 — General de Ley Personas Morales" },
  { code: "603", label: "603 — Personas Morales con Fines no Lucrativos" },
  { code: "605", label: "605 — Sueldos y Salarios e Ingresos Asimilados" },
  { code: "606", label: "606 — Arrendamiento" },
  { code: "608", label: "608 — Demás Ingresos" },
  { code: "611", label: "611 — Ingresos por Dividendos" },
  {
    code: "612",
    label: "612 — Personas Físicas con Actividades Empresariales y Profesionales",
  },
  { code: "614", label: "614 — Ingresos por Intereses" },
  { code: "616", label: "616 — Sin Obligaciones Fiscales" },
  { code: "620", label: "620 — Sociedades Cooperativas de Producción" },
  { code: "621", label: "621 — Incorporación Fiscal" },
  {
    code: "622",
    label: "622 — Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras",
  },
  { code: "623", label: "623 — Opcional para Grupos de Sociedades" },
  { code: "624", label: "624 — Coordinados" },
  {
    code: "625",
    label: "625 — Régimen de las Actividades Empresariales con Ingresos a través de Plataformas Tecnológicas",
  },
  {
    code: "626",
    label: "626 — Régimen Simplificado de Confianza (RESICO)",
  },
];

type FormData = Omit<RegisterPayload, "taxRegime"> & { taxRegime: string };

const INITIAL: FormData = {
  fullName: "",
  email: "",
  password: "",
  companyName: "",
  legalName: "",
  taxId: "",
  taxRegime: "",
  postalCode: "",
};

export function RegisterForm() {
  const { register } = useAuth();
  const [form, setForm] = useState<FormData>(INITIAL);
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  function set(key: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);

    if (!form.taxRegime) {
      setFieldError("Selecciona un régimen fiscal.");
      return;
    }

    setLoading(true);
    try {
      await register(form as RegisterPayload);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Error al crear la cuenta.";
      setFieldError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  const field = (
    id: keyof FormData,
    label: string,
    opts?: {
      type?: string;
      placeholder?: string;
      autoComplete?: string;
      hint?: string;
    },
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={opts?.type ?? "text"}
        autoComplete={opts?.autoComplete}
        placeholder={opts?.placeholder}
        value={form[id]}
        onChange={(e) => set(id, e.target.value)}
        disabled={loading}
        required
      />
      {opts?.hint && (
        <p className="text-xs text-muted-foreground">{opts.hint}</p>
      )}
    </div>
  );

  return (
    <Card className="w-full max-w-lg shadow-lg">
      <CardHeader className="space-y-1">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
            UF
          </span>
          <span className="text-lg font-semibold tracking-tight">
            Unifacturas
          </span>
        </div>
        <CardTitle className="text-2xl">Crear cuenta</CardTitle>
        <CardDescription>
          Registra tu empresa y comienza a facturar.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-5">
          {fieldError && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {fieldError}
            </p>
          )}

          {/* ── Sección 1: Datos del usuario ─────────────────────────── */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Datos del usuario
            </p>
            {field("fullName", "Nombre completo", {
              placeholder: "Ana García López",
              autoComplete: "name",
            })}
            {field("email", "Correo electrónico", {
              type: "email",
              placeholder: "correo@empresa.com",
              autoComplete: "email",
            })}
            {field("password", "Contraseña", {
              type: "password",
              placeholder: "Mínimo 8 caracteres",
              autoComplete: "new-password",
              hint: "Usa al menos 8 caracteres.",
            })}
          </div>

          <Separator />

          {/* ── Sección 2: Datos fiscales ─────────────────────────────── */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Datos fiscales de la empresa
            </p>
            {field("companyName", "Nombre comercial", {
              placeholder: "Mi Empresa SA",
            })}
            {field("legalName", "Razón social", {
              placeholder: "Mi Empresa SA de CV",
            })}
            {field("taxId", "RFC", {
              placeholder: "XAXX010101000",
              hint: "Mayúsculas, sin espacios, 12–13 caracteres.",
            })}

            {/* Régimen fiscal */}
            <div className="space-y-1.5">
              <Label htmlFor="taxRegime">Régimen fiscal</Label>
              <Select
                value={form.taxRegime}
                onValueChange={(v) => set("taxRegime", v)}
                disabled={loading}
              >
                <SelectTrigger id="taxRegime" className="w-full">
                  <SelectValue placeholder="Selecciona un régimen…" />
                </SelectTrigger>
                <SelectContent>
                  {TAX_REGIMES.map((r) => (
                    <SelectItem key={r.code} value={r.code}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {field("postalCode", "Código postal", {
              placeholder: "06600",
              hint: "5 dígitos.",
            })}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button
            type="submit"
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            size="lg"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Creando cuenta…
              </>
            ) : (
              "Crear cuenta"
            )}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
