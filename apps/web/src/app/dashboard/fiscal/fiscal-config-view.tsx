"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Upload,
  Loader2,
  RefreshCw,
  FileKey,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, type CsdUploadResponse, type FiscalConfig } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

// ── Estado del CSD ────────────────────────────────────────────────────────────

function CsdStatusCard({ config }: { config: FiscalConfig }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Estado del CSD</CardTitle>
          {config.hasCsd ? (
            <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 border-0">
              <ShieldCheck className="size-3" />
              Activo
            </Badge>
          ) : (
            <Badge className="gap-1 bg-amber-500/15 text-amber-700 hover:bg-amber-500/20 border-0">
              <ShieldAlert className="size-3" />
              Sin configurar
            </Badge>
          )}
        </div>
        <CardDescription>
          {config.hasCsd
            ? "Tu certificado de sello digital está cargado y vigente."
            : "No tienes un certificado de sello digital cargado. Las facturas no se podrán timbrar hasta que lo cargues."}
        </CardDescription>
      </CardHeader>

      {config.hasCsd && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-0.5">
                Número de serie
              </p>
              <p className="text-sm font-mono break-all">
                {config.csdSerialNumber ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-0.5">
                Válido hasta
              </p>
              <p className="text-sm">
                {config.csdValidUntil
                  ? new Date(config.csdValidUntil).toLocaleDateString(
                      "es-MX",
                      {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      },
                    )
                  : "—"}
              </p>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ── Formulario de carga ───────────────────────────────────────────────────────

interface CsdFormState {
  cerFile: File | null;
  keyFile: File | null;
  password: string;
}

const EMPTY_FORM: CsdFormState = {
  cerFile: null,
  keyFile: null,
  password: "",
};

function FileInputRow({
  id,
  label,
  accept,
  file,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  accept: string;
  file: File | null;
  onChange: (f: File | null) => void;
  disabled: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div
          className="flex-1 flex items-center gap-2 rounded-2xl border border-border bg-input/50 px-2.5 h-8 text-sm text-muted-foreground cursor-pointer hover:bg-muted transition-colors"
          onClick={() => ref.current?.click()}
        >
          <FileKey className="size-4 shrink-0 text-primary" />
          <span className="truncate">
            {file ? file.name : `Seleccionar archivo ${accept}`}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => ref.current?.click()}
        >
          Elegir
        </Button>
      </div>
      <input
        ref={ref}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

function CsdUploadForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState<CsdFormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.cerFile) {
      setError("Selecciona el archivo .cer del CSD.");
      return;
    }
    if (!form.keyFile) {
      setError("Selecciona el archivo .key del CSD.");
      return;
    }
    if (!form.password) {
      setError("Ingresa la contraseña del CSD.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("cer", form.cerFile);
      fd.append("key", form.keyFile);
      fd.append("password", form.password);

      await api.postForm<CsdUploadResponse>("/fiscal-config/csd", fd);

      // Limpia el formulario INMEDIATAMENTE — nunca persiste archivos ni contraseña
      resetForm();
      toast.success("CSD cargado correctamente.");
      onSuccess();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Error al cargar el CSD.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cargar / reemplazar CSD</CardTitle>
        <CardDescription>
          Sube los archivos de tu Certificado de Sello Digital. Los archivos se
          procesan en memoria y se almacenan cifrados en el servidor; nunca se
          guardan en tu navegador.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <FileInputRow
            id="cer"
            label="Certificado (.cer)"
            accept=".cer"
            file={form.cerFile}
            onChange={(f) => setForm((p) => ({ ...p, cerFile: f }))}
            disabled={loading}
          />

          <FileInputRow
            id="key"
            label="Llave privada (.key)"
            accept=".key"
            file={form.keyFile}
            onChange={(f) => setForm((p) => ({ ...p, keyFile: f }))}
            disabled={loading}
          />

          <div className="space-y-1.5">
            <Label htmlFor="csd-password">Contraseña del CSD</Label>
            <Input
              id="csd-password"
              type="password"
              placeholder="Contraseña de la llave privada"
              autoComplete="off"
              value={form.password}
              onChange={(e) =>
                setForm((p) => ({ ...p, password: e.target.value }))
              }
              disabled={loading}
              required
            />
          </div>
        </CardContent>

        <CardFooter className="gap-3">
          <Button
            type="submit"
            disabled={loading}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Procesando…
              </>
            ) : (
              <>
                <Upload className="mr-2 size-4" />
                Cargar CSD
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={resetForm}
          >
            Limpiar
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

// ── Vista principal ───────────────────────────────────────────────────────────

export function FiscalConfigView() {
  const [config, setConfig] = useState<FiscalConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchConfig = useCallback(() => {
    setLoading(true);
    api
      .get<FiscalConfig>("/fiscal-config")
      .then(setConfig)
      .catch(() => setConfig(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  return (
    <div className="max-w-2xl space-y-6">
      {/* Encabezado */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Configuración Fiscal
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestiona tu Certificado de Sello Digital (CSD) para timbrar CFDI
            4.0.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchConfig}
          disabled={loading}
          className="shrink-0"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          <span className="ml-1.5 hidden sm:inline">Actualizar</span>
        </Button>
      </div>

      {loading ? (
        <Card className="animate-pulse">
          <CardHeader>
            <div className="h-4 w-32 rounded bg-muted" />
          </CardHeader>
          <CardContent>
            <div className="h-6 w-20 rounded bg-muted" />
          </CardContent>
        </Card>
      ) : (
        config && <CsdStatusCard config={config} />
      )}

      <Separator />

      <CsdUploadForm onSuccess={fetchConfig} />
    </div>
  );
}
