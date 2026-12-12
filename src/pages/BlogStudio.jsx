import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  MDXEditor,
  UndoRedo,
  BoldItalicUnderlineToggles,
  BlockTypeSelect,
  CodeToggle,
  CreateLink,
  InsertImage,
  InsertTable,
  ListsToggle,
  InsertCodeBlock,
  InsertThematicBreak,
  DiffSourceToggleWrapper,
  Separator,
  headingsPlugin,
  listsPlugin,
  quotePlugin,
  thematicBreakPlugin,
  markdownShortcutPlugin,
  linkPlugin,
  linkDialogPlugin,
  imagePlugin,
  tablePlugin,
  codeBlockPlugin,
  codeMirrorPlugin,
  diffSourcePlugin,
  toolbarPlugin,
} from "@mdxeditor/editor";
import "@mdxeditor/editor/style.css";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FilePlus2,
  FolderOpen,
  PenLine,
  Save,
  ExternalLink,
} from "lucide-react";
import MarkdownRenderer from "../components/MarkdownRenderer";
import {
  calculateReadingTime,
  parseMarkdownWithFrontmatter,
  serializeMarkdownPost,
  slugifyTitle,
} from "../utils/blogs";

const INITIAL_BODY = `## Start writing here

Use this canvas like a normal document editor — headings, **bold**, *italic*, code blocks, tables, and checklists all export cleanly to standard Markdown.

> Tip: Switch to **Source** in the toolbar to inspect raw Markdown, or **Portfolio Preview** above to see exactly how it will look on your site.
`;

const CODE_LANGUAGES = {
  "": "Plain Text",
  txt: "Plain Text",
  js: "JavaScript",
  jsx: "JSX",
  ts: "TypeScript",
  tsx: "TSX",
  css: "CSS",
  html: "HTML",
  json: "JSON",
  bash: "Bash",
  python: "Python",
  md: "Markdown",
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const BlogStudio = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSlug = searchParams.get("slug") || "";

  const editorRef = useRef(null);
  const [editorKey, setEditorKey] = useState(0);

  const [existingPosts, setExistingPosts] = useState([]);
  const [selectedExisting, setSelectedExisting] = useState("");

  const [title, setTitle] = useState("Untitled Blog Post");
  const [slug, setSlug] = useState("untitled-blog-post");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [summary, setSummary] = useState("");
  const [tagsInput, setTagsInput] = useState("React, Notes");
  const [coverImage, setCoverImage] = useState("");
  const [draft, setDraft] = useState(false);
  const [body, setBody] = useState(INITIAL_BODY);

  const [mode, setMode] = useState("write"); // "write" | "preview"
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // { type: "success" | "error", text: string, slug?: string }

  const loadPostIntoEditor = useCallback((rawContent, fileSlug) => {
    const parsed = parseMarkdownWithFrontmatter(rawContent, fileSlug);
    setTitle(parsed.title || "");
    setSlug(parsed.slug || fileSlug);
    setSlugManuallyEdited(true);
    setDate(parsed.date || todayISO());
    setSummary(parsed.summary || "");
    setTagsInput(parsed.tags.join(", "));
    setCoverImage(parsed.coverImage || "");
    setDraft(Boolean(parsed.draft));
    setBody(parsed.body || "");
    setEditorKey((k) => k + 1);
    setStatus(null);
  }, []);

  const fetchExistingPosts = useCallback(async () => {
    try {
      const res = await fetch("/__local_blog_api/posts");
      if (!res.ok) return [];
      const data = await res.json();
      const list = Array.isArray(data.posts) ? data.posts : [];
      setExistingPosts(list);
      return list;
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchExistingPosts().then((list) => {
      if (!active || !requestedSlug) return;
      const found = list.find((p) => p.slug === requestedSlug);
      if (found) {
        setSelectedExisting(found.slug);
        loadPostIntoEditor(found.content, found.slug);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchExistingPosts, loadPostIntoEditor, requestedSlug]);

  const handleTitleChange = (nextTitle) => {
    setTitle(nextTitle);
    if (!slugManuallyEdited) {
      setSlug(slugifyTitle(nextTitle) || "untitled-post");
    }
  };

  const handleNewPost = () => {
    setSelectedExisting("");
    setSearchParams({});
    setTitle("Untitled Blog Post");
    setSlug("untitled-blog-post");
    setSlugManuallyEdited(false);
    setDate(todayISO());
    setSummary("");
    setTagsInput("");
    setCoverImage("");
    setDraft(false);
    setBody(INITIAL_BODY);
    setEditorKey((k) => k + 1);
    setStatus(null);
    setMode("write");
  };

  const handleSelectExisting = (nextSlug) => {
    setSelectedExisting(nextSlug);
    if (!nextSlug) return;
    const found = existingPosts.find((p) => p.slug === nextSlug);
    if (found) {
      loadPostIntoEditor(found.content, found.slug);
      setSearchParams({ slug: found.slug });
    }
  };

  const parsedTags = useMemo(
    () =>
      tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    [tagsInput]
  );

  const fullMarkdown = useMemo(() => {
    const latestBody = editorRef.current?.getMarkdown?.() ?? body;
    return serializeMarkdownPost(
      {
        title,
        date,
        summary,
        tags: parsedTags,
        draft,
        coverImage,
      },
      latestBody
    );
  }, [title, date, summary, parsedTags, draft, coverImage, body]);

  const handleSaveToRepo = async () => {
    const cleanSlug = slugifyTitle(slug);
    if (!cleanSlug) {
      setStatus({ type: "error", text: "Please enter a valid URL slug before saving." });
      return;
    }

    const latestBody = editorRef.current?.getMarkdown?.() ?? body;
    const content = serializeMarkdownPost(
      {
        title,
        date,
        summary,
        tags: parsedTags,
        draft,
        coverImage,
      },
      latestBody
    );

    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/__local_blog_api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: cleanSlug, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save markdown file.");
      }
      setSlug(data.slug);
      setSelectedExisting(data.slug);
      setSearchParams({ slug: data.slug });
      await fetchExistingPosts();
      setStatus({
        type: "success",
        text: `Saved to ${data.relativePath}`,
        slug: data.slug,
      });
    } catch (err) {
      setStatus({
        type: "error",
        text: err.message || "Could not save file to local repository.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadMd = () => {
    const cleanSlug = slugifyTitle(slug) || "blog-post";
    const blob = new Blob([fullMarkdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${cleanSlug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const plugins = useMemo(
    () => [
      headingsPlugin(),
      listsPlugin(),
      quotePlugin(),
      thematicBreakPlugin(),
      markdownShortcutPlugin(),
      linkPlugin(),
      linkDialogPlugin(),
      imagePlugin(),
      tablePlugin(),
      codeBlockPlugin({ defaultCodeBlockLanguage: "js" }),
      codeMirrorPlugin({ codeBlockLanguages: CODE_LANGUAGES }),
      diffSourcePlugin({ viewMode: "rich-text", diffMarkdown: body }),
      toolbarPlugin({
        toolbarContents: () => (
          <DiffSourceToggleWrapper>
            <UndoRedo />
            <Separator />
            <BlockTypeSelect />
            <BoldItalicUnderlineToggles />
            <CodeToggle />
            <Separator />
            <ListsToggle />
            <Separator />
            <CreateLink />
            <InsertImage />
            <InsertTable />
            <InsertCodeBlock />
            <InsertThematicBreak />
          </DiffSourceToggleWrapper>
        ),
      }),
    ],
    // Recreated when editorKey changes via key prop on MDXEditor
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editorKey]
  );

  const readingTime = useMemo(() => calculateReadingTime(body), [body]);

  return (
    <div className="min-h-screen bg-zinc-50/60 px-4 sm:px-8 md:px-12 py-8 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Top Action Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/blogs"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-zinc-100 border border-black/[0.08] text-xs font-semibold text-zinc-700 transition-colors shadow-xs"
            >
              <ArrowLeft size={13} />
              <span>All Blogs</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffd84d]/40 border border-amber-300/80 text-[11px] font-semibold text-zinc-900">
              Local-Only Studio (MDXEditor)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Load existing post */}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/[0.08] px-3 py-1.5 shadow-xs">
              <FolderOpen size={13} className="text-zinc-400" />
              <select
                aria-label="Load existing post"
                value={selectedExisting}
                onChange={(e) => handleSelectExisting(e.target.value)}
                className="bg-transparent text-xs font-medium text-zinc-700 focus:outline-none cursor-pointer"
              >
                <option value="">Open existing .md...</option>
                {existingPosts.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.filename}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNewPost}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-zinc-100 border border-black/[0.08] text-xs font-semibold text-zinc-700 transition-colors shadow-xs"
            >
              <FilePlus2 size={13} />
              <span>New</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadMd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-zinc-100 border border-black/[0.08] text-xs font-semibold text-zinc-700 transition-colors shadow-xs"
            >
              <Download size={13} />
              <span>Download .md</span>
            </button>

            <button
              type="button"
              onClick={handleSaveToRepo}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 hover:bg-black text-white text-xs font-semibold transition-colors shadow-sm disabled:opacity-50"
            >
              <Save size={13} />
              <span>{saving ? "Saving..." : "Save to src/content/blogs"}</span>
            </button>
          </div>
        </div>

        {/* Status Toast */}
        {status && (
          <div
            className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-medium border ${
              status.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 size={15} />
              {status.text}
            </span>
            {status.slug && (
              <Link
                to={`/blog/${status.slug}`}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:text-emerald-950"
              >
                <span>Open rendered post</span>
                <ExternalLink size={12} />
              </Link>
            )}
          </div>
        )}

        {/* Frontmatter Metadata Panel */}
        <div className="mb-6 rounded-3xl bg-white border border-black/[0.08] p-5 sm:p-6 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Post title"
                className="w-full rounded-xl border border-black/[0.08] bg-zinc-50/70 px-3.5 py-2 text-sm font-medium text-zinc-900 focus:outline-none focus:border-zinc-400 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Slug (filename.md)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlug(e.target.value);
                }}
                placeholder="my-blog-post"
                className="w-full rounded-xl border border-black/[0.08] bg-zinc-50/70 px-3.5 py-2 text-sm font-mono text-zinc-800 focus:outline-none focus:border-zinc-400 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-black/[0.08] bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-800 focus:outline-none focus:border-zinc-400 focus:bg-white"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Summary
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="One-line summary shown on blog cards"
                className="w-full rounded-xl border border-black/[0.08] bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-800 focus:outline-none focus:border-zinc-400 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="React, Three.js, Notes"
                className="w-full rounded-xl border border-black/[0.08] bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-800 focus:outline-none focus:border-zinc-400 focus:bg-white"
              />
            </div>

            <div className="flex items-end justify-between gap-4 pb-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draft}
                  onChange={(e) => setDraft(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 accent-zinc-900"
                />
                <span className="text-xs font-semibold text-zinc-700">
                  Draft (hide in prod)
                </span>
              </label>
              <span className="text-xs font-mono text-zinc-400">
                ~{readingTime} min
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex rounded-full bg-white border border-black/[0.08] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setMode("write")}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                mode === "write"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <PenLine size={13} />
              <span>Editor Canvas</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                mode === "preview"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <Eye size={13} />
              <span>Portfolio Preview</span>
            </button>
          </div>

          <span className="text-xs font-mono text-zinc-400 hidden sm:inline">
            src/content/blogs/{slugifyTitle(slug) || "post"}.md
          </span>
        </div>

        {/* Canvas or Preview */}
        {mode === "write" ? (
          <div className="overflow-hidden rounded-3xl border border-black/[0.08] bg-white shadow-xs">
            <MDXEditor
              key={editorKey}
              ref={editorRef}
              markdown={body}
              onChange={(nextMarkdown) => setBody(nextMarkdown)}
              plugins={plugins}
              contentEditableClassName="min-h-[520px] max-w-none px-6 sm:px-10 py-8 text-[16px] leading-relaxed text-zinc-800 focus:outline-none prose prose-zinc"
            />
          </div>
        ) : (
          <div className="rounded-3xl border border-black/[0.08] bg-white px-6 sm:px-12 py-10 shadow-xs">
            <div className="max-w-3xl mx-auto">
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-3">
                {title || "Untitled Blog Post"}
              </h1>
              {summary && (
                <p className="text-base text-zinc-600 mb-6 pb-6 border-b border-black/[0.06]">
                  {summary}
                </p>
              )}
              <MarkdownRenderer content={body} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogStudio;
