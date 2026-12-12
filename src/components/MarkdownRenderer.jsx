import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

function CodeBlock({ children, className }) {
  const [copied, setCopied] = useState(false);
  const rawCode = String(children || "").replace(/\n$/, "");
  const languageMatch = /language-([\w-]+)/.exec(className || "");
  const language = languageMatch ? languageMatch[1] : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="my-7 overflow-hidden rounded-2xl border border-black/[0.08] bg-zinc-950 text-zinc-100 shadow-sm">
      <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900/90 px-4 py-2 text-[11px] font-mono text-zinc-400">
        <span className="uppercase tracking-wider">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check size={12} className="text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 sm:p-5 text-[13px] leading-relaxed font-mono">
        <code className={className}>{rawCode}</code>
      </pre>
    </div>
  );
}

const markdownComponents = {
  h1: ({ children }) => (
    <h1 className="mt-12 mb-5 text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 leading-tight">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-12 mb-4 pb-2 border-b border-black/[0.06] text-2xl sm:text-[1.7rem] font-semibold tracking-tight text-zinc-900 leading-snug">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-8 mb-3 text-xl font-semibold tracking-tight text-zinc-900 leading-snug">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="mt-6 mb-2 text-base font-semibold text-zinc-900">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="my-5 text-[16.5px] sm:text-[17px] leading-[1.82] text-zinc-700 font-normal">
      {children}
    </p>
  ),
  a: ({ href, children }) => {
    const isExternal = /^https?:\/\//i.test(href || "");
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        className="font-medium text-zinc-900 underline decoration-[#ffd84d] decoration-2 underline-offset-4 transition-colors hover:bg-[#ffd84d]/35 rounded-xs px-0.5"
      >
        {children}
      </a>
    );
  },
  strong: ({ children }) => (
    <strong className="font-semibold text-zinc-950">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="font-serif italic text-[1.06em] text-zinc-800">{children}</em>
  ),
  blockquote: ({ children }) => (
    <blockquote className="lined-notebook my-7 rounded-2xl border-l-4 border-l-[#ffd84d] px-6 py-4 text-zinc-700 [&>p]:my-1.5 [&>p]:text-[16px] [&>p]:leading-relaxed">
      {children}
    </blockquote>
  ),
  ul: ({ children, className }) => {
    const isTaskList = className?.includes("contains-task-list");
    return (
      <ul
        className={`my-5 space-y-2.5 text-[16.5px] leading-[1.75] text-zinc-700 ${
          isTaskList ? "list-none pl-1" : "list-disc pl-6 marker:text-zinc-400"
        }`}
      >
        {children}
      </ul>
    );
  },
  ol: ({ children }) => (
    <ol className="my-5 list-decimal pl-6 space-y-2.5 text-[16.5px] leading-[1.75] text-zinc-700 marker:font-mono marker:text-sm marker:text-zinc-400">
      {children}
    </ol>
  ),
  li: ({ children, className }) => {
    const isTaskItem = className?.includes("task-list-item");
    return (
      <li className={isTaskItem ? "flex items-start gap-2.5" : "pl-1"}>
        {children}
      </li>
    );
  },
  input: ({ type, checked }) => {
    if (type !== "checkbox") return null;
    return (
      <input
        type="checkbox"
        checked={Boolean(checked)}
        readOnly
        className="mt-1.5 h-4 w-4 rounded border-zinc-300 accent-zinc-900 pointer-events-none"
      />
    );
  },
  hr: () => (
    <hr className="my-10 border-0 h-px bg-gradient-to-r from-transparent via-black/15 to-transparent" />
  ),
  pre: ({ children }) => <>{children}</>,
  code: ({ inline, className, children, ...props }) => {
    const isBlock = !inline && (className || String(children).includes("\n"));
    if (isBlock) {
      return <CodeBlock className={className}>{children}</CodeBlock>;
    }
    return (
      <code
        {...props}
        className="rounded-md border border-black/[0.08] bg-zinc-100/90 px-1.5 py-0.5 font-mono text-[0.86em] text-zinc-900"
      >
        {children}
      </code>
    );
  },
  table: ({ children }) => (
    <div className="my-7 overflow-x-auto rounded-2xl border border-black/[0.08] bg-white shadow-xs">
      <table className="w-full border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-zinc-50 border-b border-black/[0.08] text-xs font-semibold uppercase tracking-wider text-zinc-600">
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th className="px-4 py-3 font-semibold text-zinc-800">{children}</th>
  ),
  td: ({ children }) => (
    <td className="px-4 py-3 border-t border-black/[0.05] text-zinc-700 align-top">
      {children}
    </td>
  ),
  img: ({ src, alt }) => (
    <figure className="my-8">
      <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-zinc-50 shadow-xs">
        <img
          src={src}
          alt={alt || ""}
          loading="lazy"
          className="w-full h-auto object-cover"
        />
      </div>
      {alt && (
        <figcaption className="mt-2.5 text-center text-xs text-zinc-500 font-medium">
          {alt}
        </figcaption>
      )}
    </figure>
  ),
};

const MarkdownRenderer = ({ content }) => {
  return (
    <div className="markdown-editorial max-w-none">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;
