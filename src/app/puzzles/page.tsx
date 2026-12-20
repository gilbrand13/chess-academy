import { PUBLIC_PUZZLES } from "@/data/puzzles-public";
import { PuzzleList } from "@/components/PuzzleList";

export const metadata = { title: "תרגילים – Chess Academy" };

export default function PuzzlesPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">תרגילים</h1>
      <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
        20 תרגילים מקוריים. כל תרגיל נבדק אוטומטית: חוקיות כל המסעים, ובדיקה במנוע Stockfish שהפתרון הוא המסע הטוב ביותר וכמעט היחיד.
      </p>
      <PuzzleList puzzles={PUBLIC_PUZZLES} />
    </div>
  );
}
