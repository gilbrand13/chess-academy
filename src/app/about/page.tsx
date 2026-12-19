export const metadata = { title: "אודות ורישיונות – Chess Academy" };

export default function AboutPage() {
  return (
    <article className="prose max-w-3xl space-y-4 leading-relaxed dark:prose-invert">
      <h1 className="text-2xl font-bold">אודות ורישיונות</h1>
      <section>
        <h2 className="text-lg font-bold">דירוג האימון</h2>
        <p>
          לכל משתמש יש שני דירוגי אימון נפרדים: לתרגילים ולמשחק נגד הרובוט. הדירוגים מחושבים בשיטת Glicko-2 ומתחילים ב-1200.
          הם פנימיים לאתר בלבד. הם אינם Elo מדוד, אינם דירוג FIDE ואינם דירוג של Chess.com או Lichess. גם רמות הרובוט (1 עד 8) לא כוילו מול שחקנים אמיתיים.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold">מנוע השחמט</h2>
        <p>
          הרובוט, הרמזים והניתוח משתמשים ב-Stockfish 19 (בנייה ל-WebAssembly של Nathan Rugg ושותפים), שרץ בדפדפן שלכם ב-Web Worker נפרד.
          Stockfish הוא תוכנה חופשית ברישיון GNU GPL גרסה 3. טקסט הרישיון זמין <a className="underline" href="/engine/COPYING.txt">כאן</a>, וקוד המקור זמין ב-
          <a className="underline" href="https://github.com/official-stockfish/Stockfish">github.com/official-stockfish/Stockfish</a> וב-
          <a className="underline" href="https://github.com/nmrugg/stockfish.js">github.com/nmrugg/stockfish.js</a> (גרסה 19.0.2).
          אם Stockfish לא נטען, האתר עובר למנוע פשוט שנכתב במיוחד לאתר.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold">תרגילים</h2>
        <p>כל 20 התרגילים נכתבו במיוחד ל-Chess Academy (רישיון CC0). לא הועתקו ממאגרי תרגילים קיימים.</p>
      </section>
      <section>
        <h2 className="text-lg font-bold">ספריות קוד פתוח</h2>
        <p>
          chess.js (BSD-2-Clause), Next.js ו-React (MIT), Tailwind CSS (MIT), Prisma (Apache-2.0), Better Auth (MIT), Zod (MIT). הרשימה המלאה בקובץ THIRD_PARTY_LICENSES.md במאגר הקוד.
          הלוח והכלים מצוירים בקוד מקורי (סמלי Unicode), בלי ספריית לוח חיצונית.
        </p>
      </section>
    </article>
  );
}
