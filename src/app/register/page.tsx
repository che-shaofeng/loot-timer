import { AuthForm } from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <main className="flex flex-1 items-center px-4 py-10">
      <AuthForm mode="register" />
    </main>
  );
}
