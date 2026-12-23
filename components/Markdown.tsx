import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { PrismLight as Highlight } from "react-syntax-highlighter";
import style from "react-syntax-highlighter/dist/esm/styles/prism/one-dark";
import python from "react-syntax-highlighter/dist/esm/languages/prism/python";
import js from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import ts from "react-syntax-highlighter/dist/esm/languages/prism/typescript";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import json from "react-syntax-highlighter/dist/esm/languages/prism/json";
import { Copy } from "lucide-react";
Object.entries({
  python,
  py: python,
  javascript: js,
  js,
  typescript: ts,
  ts,
  bash,
  shell: bash,
  json,
}).forEach(([k, v]) => Highlight.registerLanguage(k, v));
export default function Markdown({
  text,
  copy,
}: {
  text: string;
  copy: (s: string) => void;
}) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ alt }) => <span>{alt}</span>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-auto">
              <table>{children}</table>
            </div>
          ),
          pre: ({ node }) => {
            const code = node?.children[0];
            if (code?.type !== "element") return null;
            const lang =
                String(code.properties.className || "").replace(
                  "language-",
                  "",
                ) || "text",
              raw = code.children
                .map((n) => (n.type === "text" ? n.value : ""))
                .join("")
                .replace(/\n$/, "");
            return (
              <section className="code">
                <header>
                  {lang}
                  <button onClick={() => copy(raw)}>
                    <Copy size={14} />
                    Copy code
                  </button>
                </header>
                <Highlight
                  style={style}
                  language={lang}
                  customStyle={{
                    margin: 0,
                    background: "#090c14",
                    fontSize: 14,
                  }}
                >
                  {raw}
                </Highlight>
              </section>
            );
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
