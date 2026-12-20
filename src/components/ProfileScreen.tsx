"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "./ui";
import { RatingChart } from "./RatingChart";
import { useProgress, trainingStreak } from "@/lib/use-progress";
import { authClient, useSession } from "@/lib/auth-client";
import { clearGuest } from "@/lib/local-store";

export function ProfileScreen() {
  const { data: session } = useSession();
  const router = useRouter();
  const { progress, loading } = useProgress();
  const [password, setPassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  if (loading || !progress) return <p>טוען...</p>;

  const puzzleEvents = progress.events.filter((e) => e.kind === "PUZZLE");
  const botEvents = progress.events.filter((e) => e.kind === "BOT");
  const attempts = progress.attempts;
  const solved = attempts.filter((a) => a.success).length;
  const games = progress.games;
  const wins = games.filter((g) => (g.result === "1-0" && g.userColor === "w") || (g.result === "0-1" && g.userColor === "b")).length;
  const draws = games.filter((g) => g.result === "1/2-1/2").length;
  const streak = trainingStreak(progress);
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "—");

  async function deleteAccount() {
    setDeleteError("");
    const res = await authClient.deleteUser({ password });
    if (res.error) {
      setDeleteError(res.error.message ?? "המחיקה נכשלה. בדקו את הסיסמה.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  function exportGuest() {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "chess-academy-guest-export.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">התקדמות ודירוג</h1>
      {progress.source === "guest" && (
        <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-950 dark:text-sky-100">
          אתם במצב אורח: הנתונים נשמרים רק בדפדפן הזה. <Link href="/register" className="underline">הרשמה</Link> שומרת את ההתקדמות בחשבון.
        </p>
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        שני הדירוגים הם דירוגי אימון פנימיים (Glicko-2) שמתחילים ב-1200. הם לא Elo, לא FIDE ולא דירוג של Chess.com או Lichess, ואי אפשר להשוות אותם לדירוגים כאלה.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-sm text-zinc-500">דירוג אימון: תרגילים</p>
          <p className="text-3xl font-bold">{Math.round(progress.puzzleRating)}</p>
        </Card>
        <Card>
          <p className="text-sm text-zinc-500">דירוג אימון: מול רובוט</p>
          <p className="text-3xl font-bold">{Math.round(progress.botRating)}</p>
        </Card>
        <Card>
          <p className="text-sm text-zinc-500">הצלחה בתרגילים</p>
          <p className="text-3xl font-bold">{pct(solved, attempts.length)}</p>
          <p className="text-xs text-zinc-500">{solved} מתוך {attempts.length} ניסיונות</p>
        </Card>
        <Card>
          <p className="text-sm text-zinc-500">רצף ימי אימון</p>
          <p className="text-3xl font-bold">{streak}</p>
          <p className="text-xs text-zinc-500">משחקים: {wins} ניצחונות, {draws} תיקו, {games.length - wins - draws} הפסדים</p>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-bold">היסטוריית דירוג: תרגילים</h2>
          <RatingChart points={puzzleEvents} label="דירוג תרגילים" color="#059669" />
        </Card>
        <Card>
          <h2 className="mb-2 font-bold">היסטוריית דירוג: מול רובוט</h2>
          <RatingChart points={botEvents} label="דירוג מול רובוט" color="#2563eb" />
        </Card>
      </div>
      <Card>
        <h2 className="mb-2 font-bold">שינויים אחרונים בדירוג</h2>
        {progress.events.length === 0 ? (
          <p className="text-sm text-zinc-500">עדיין אין. פתרו תרגיל או שחקו נגד הרובוט.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {[...progress.events].reverse().slice(0, 10).map((e, i) => (
              <li key={i}>
                {new Date(e.at).toLocaleDateString("he-IL")} · {e.kind === "PUZZLE" ? "תרגיל" : "משחק"} ·{" "}
                <span dir="ltr" className={e.delta >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"}>
                  {e.delta >= 0 ? "+" : ""}{Math.round(e.delta)}
                </span>{" "}
                → {Math.round(e.after)}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">הנתונים שלי</h2>
        {session ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">מחובר כ-{session.user.name} ({session.user.email})</p>
            <div className="flex flex-wrap gap-2">
              <a href="/api/me/export" className="rounded-lg bg-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700">ייצוא כל הנתונים (JSON)</a>
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>מחיקת החשבון</Button>
            </div>
            {confirmDelete && (
              <div className="rounded-lg border border-red-300 p-3 text-sm">
                <p className="mb-2">המחיקה סופית: החשבון, המשחקים, התרגילים והדירוגים יימחקו לצמיתות. כדאי לייצא קודם.</p>
                <label className="flex flex-col gap-1">
                  הקלידו את הסיסמה לאישור
                  <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1.5 dark:border-zinc-700" />
                </label>
                <div className="mt-2 flex gap-2">
                  <Button variant="danger" disabled={!password} onClick={deleteAccount}>מחיקה לצמיתות</Button>
                  <Button onClick={() => setConfirmDelete(false)}>ביטול</Button>
                </div>
                {deleteError && <p className="mt-2 text-red-600">{deleteError}</p>}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportGuest}>ייצוא הנתונים מהדפדפן (JSON)</Button>
            <Button
              variant="danger"
              onClick={() => {
                clearGuest();
                window.location.reload();
              }}
            >
              מחיקת הנתונים מהדפדפן
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
