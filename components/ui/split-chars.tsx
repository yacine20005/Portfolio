export function Chars({ text, className }: { text: string; className: string }) {
  return (
    <>
      {text.split(" ").map((word, wi, words) => (
        <span key={wi} className="inline-block whitespace-nowrap" aria-hidden="true">
          {Array.from(word).map((c, ci) => (
            <span key={ci} className={className}>
              {c}
            </span>
          ))}
          {wi < words.length - 1 && <span className={className}>&nbsp;</span>}
        </span>
      ))}
    </>
  )
}
