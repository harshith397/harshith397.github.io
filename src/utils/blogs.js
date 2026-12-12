const blogFiles = import.meta.glob("../content/blogs/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseTags(rawValue) {
  const cleaned = rawValue.trim();
  if (!cleaned) return [];
  if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
    return cleaned
      .slice(1, -1)
      .split(",")
      .map((item) => stripQuotes(item))
      .filter(Boolean);
  }
  return cleaned
    .split(",")
    .map((item) => stripQuotes(item))
    .filter(Boolean);
}

export function slugifyTitle(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function calculateReadingTime(markdownBody) {
  const words = String(markdownBody || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`\-[\]()!]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function parseMarkdownWithFrontmatter(rawMarkdown, fallbackSlug = "untitled") {
  const normalized = String(rawMarkdown || "").replace(/^\uFEFF/, "");
  const match = normalized.match(FRONTMATTER_REGEX);

  const meta = {
    title: fallbackSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    date: "",
    summary: "",
    tags: [],
    draft: false,
    coverImage: "",
  };

  let body = normalized;

  if (match) {
    const frontmatterBlock = match[1];
    body = match[2].trimStart();

    const lines = frontmatterBlock.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;

      const key = line.slice(0, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim();

      if (key === "title") meta.title = stripQuotes(value) || meta.title;
      else if (key === "date") meta.date = stripQuotes(value);
      else if (key === "summary") meta.summary = stripQuotes(value);
      else if (key === "coverImage") meta.coverImage = stripQuotes(value);
      else if (key === "draft") meta.draft = stripQuotes(value).toLowerCase() === "true";
      else if (key === "tags") {
        if (value) {
          meta.tags = parseTags(value);
        } else {
          // Support YAML bullet list items on following lines
          const listTags = [];
          while (i + 1 < lines.length && /^\s*-\s+/.test(lines[i + 1])) {
            i += 1;
            listTags.push(stripQuotes(lines[i].replace(/^\s*-\s+/, "")));
          }
          meta.tags = listTags.filter(Boolean);
        }
      }
    }
  }

  return {
    slug: fallbackSlug,
    ...meta,
    readingTime: calculateReadingTime(body),
    body,
    raw: normalized,
  };
}

function escapeYamlString(value) {
  return `"${String(value || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export function serializeMarkdownPost(frontmatter, body) {
  const tagsList = Array.isArray(frontmatter.tags)
    ? frontmatter.tags.map((t) => escapeYamlString(t.trim())).filter((t) => t !== '""')
    : [];

  const lines = [
    "---",
    `title: ${escapeYamlString(frontmatter.title || "Untitled Post")}`,
    `date: ${escapeYamlString(frontmatter.date || new Date().toISOString().slice(0, 10))}`,
    `summary: ${escapeYamlString(frontmatter.summary || "")}`,
    `tags: [${tagsList.join(", ")}]`,
    `draft: ${Boolean(frontmatter.draft)}`,
  ];

  if (frontmatter.coverImage) {
    lines.push(`coverImage: ${escapeYamlString(frontmatter.coverImage)}`);
  }

  lines.push("---", "", String(body || "").trimStart());
  return `${lines.join("\n")}\n`;
}

export function formatBlogDate(dateStr) {
  if (!dateStr) return "Undated";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function getAllBlogs({ includeDrafts = import.meta.env.DEV } = {}) {
  const posts = Object.entries(blogFiles).map(([filePath, rawContent]) => {
    const filename = filePath.split("/").pop() || "post.md";
    const slug = filename.replace(/\.md$/i, "");
    return parseMarkdownWithFrontmatter(rawContent, slug);
  });

  return posts
    .filter((post) => includeDrafts || !post.draft)
    .sort((a, b) => {
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      return a.slug.localeCompare(b.slug);
    });
}

export function getBlogBySlug(slug, options) {
  return getAllBlogs(options).find((post) => post.slug === slug) || null;
}
