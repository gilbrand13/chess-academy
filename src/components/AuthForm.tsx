"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, signUp } from "@/lib/auth-client";
import { Button, Card } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res =
      mode === "register"
        ? await signUp.email({ name: name.trim(), email: email.trim(), password })
        : await signIn.email({ email: email.trim(), password });
    setBusy(false);
    if (res.error) {
      const code = res.error.code ?? "";
      setError(
        res.error.status === 429
          ? "יותר מדי ניסיונות. נסו שוב בעוד דקה."
          : code.includes("ALREADY_EXISTS")
            ? "כבר קיים חשבון עם האימייל הזה."
            : code.includes("INVALID_EMAIL_OR_PASSWORD")
              ? "אימייל או סיסמה שגויים."
              : code.includes("PASSWORD_TOO_SHORT")
                ? "הסיסמה צריכה להיות באורך 8 תווים לפחות."
                : res.error.message ?? "משהו השתבש. נסו שוב.",
      );
      return;
    }
    router.push("/profile");
    router.refresh();
  }

  const input = "rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700";
  return (
    <Card className="mx-auto max-w-sm">
      <h1 className="mb-4 text-xl font-bold">{mode === "register" ? "הרשמה" : "כניסה"}</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        {mode === "register" && (
          <label className="flex flex-col gap-1 text-sm">
            שם תצוגה
            <input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" className={input} />
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm">
          אימייל
          <input required type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          סיסמה {mode === "register" && <span className="text-xs text-zinc-500">(8 תווים לפחות)</span>}
          <input
            required
            type="password"
            dir="ltr"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            className={input}
          />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy} className="py-2.5">
          {busy ? "רגע..." : mode === "register" ? "יצירת חשבון" : "כניסה"}
        </Button>
      </form>
      <p className="mt-4 text-sm">
        {mode === "register" ? (
          <>כבר יש לכם חשבון? <Link href="/login" className="underline">כניסה</Link></>
        ) : (
          <>
            אין לכם חשבון? <Link href="/register" className="underline">הרשמה</Link> ·{" "}
            <Link href="/forgot-password" className="underline">שכחתי סיסמה</Link>
          </>
        )}
      </p>
      {mode === "register" && <p className="mt-2 text-xs text-zinc-500">התקדמות שצברתם כאורח נשארת בדפדפן ולא מועברת אוטומטית לחשבון.</p>}
    </Card>
  );
}
