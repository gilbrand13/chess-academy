import { notFound } from "next/navigation";
import { PUBLIC_PUZZLES } from "@/data/puzzles-public";
import { PuzzleScreen } from "@/components/PuzzleScreen";

export function generateStaticParams() {
  return PUBLIC_PUZZLES.map((p) => ({ id: p.id }));
}

export default async function PuzzlePage({ params }: PageProps<"/puzzles/[id]">) {
  const { id } = await params;
  const index = PUBLIC_PUZZLES.findIndex((p) => p.id === id);
  if (index < 0) notFound();
  const next = PUBLIC_PUZZLES[index + 1]?.id ?? null;
  return <PuzzleScreen key={id} puzzle={PUBLIC_PUZZLES[index]} nextId={next} />;
}
