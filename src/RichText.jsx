// Shows text that has $math$ and *italics* in it
import katex from "katex";
import "katex/dist/katex.min.css";

export default function RichText({ text }) {
  const parts = text.split(/(\$[^$]+\$|\*[^*]+\*)/g);

  return (
    <span>
      {parts.map((part, i) => {
        if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
          const html = katex.renderToString(part.slice(1, -1), { throwOnError: false });
          return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
        }
        if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
          return <em key={i}>{part.slice(1, -1)}</em>;
        }
        return part;
      })}
    </span>
  );
}
