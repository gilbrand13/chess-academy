import { Fragment } from "react";

const SAN = /([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?[!?]*|O-O(?:-O)?[+#]?[!?]*)/g;

/** Renders Hebrew text that contains chess moves, keeping each move left-to-right. */
export function MixedText({ text }: { text: string }) {
  const parts = text.split(SAN);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <bdi key={i} dir="ltr" className="font-mono">
            {part}
          </bdi>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
