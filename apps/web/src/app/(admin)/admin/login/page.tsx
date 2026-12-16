import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/screens/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="adm-login">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
