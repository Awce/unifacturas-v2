import { RegisterForm } from "./register-form";

export const metadata = { title: "Crear cuenta — Unifacturas" };

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 py-10">
      <RegisterForm />
    </main>
  );
}
