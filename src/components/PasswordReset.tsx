"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button, Card } from "./ui";

const input = "rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/reset-password" });
    if (res.error && res.error.status === 429) setError("יותר מדי בקשות. נסו שוב מאוחר יותר.");
    else setSent(true);
  }
  return (
    <Card className="mx-auto max-w-sm">
      <h1 className="mb-4 text-xl font-bold">שכחתי סיסמה</h1>
      {sent ? (
        <p>אם קיים חשבון עם האימייל הזה, נשלח אליו קישור לאיפוס הסיסמה.</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            אימייל
            <input required type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" variant="primary">שליחת קישור</Button>
        </form>
      )}
    </Card>
  );
}

export function ResetPassword() {
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const res = await authClient.resetPassword({ newPassword: password, token });
    if (res.error) setError("הקישור לא תקף או שפג תוקפו. בקשו קישור חדש.");
    else setDone(true);
  }
  return (
    <Card className="mx-auto max-w-sm">
      <h1 className="mb-4 text-xl font-bold">איפוס סיסמה</h1>
      {!token ? (
        <p>חסר קוד איפוס. <Link href="/forgot-password" className="underline">בקשו קישור חדש</Link>.</p>
      ) : done ? (
        <p>הסיסמה עודכנה. <Link href="/login" className="underline">לכניסה</Link></p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            סיסמה חדשה (8 תווים לפחות)
            <input required type="password" dir="ltr" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={input} />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" variant="primary">עדכון סיסמה</Button>
        </form>
      )}
    </Card>
  );
}
