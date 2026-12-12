import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOGS_DIR = path.resolve(__dirname, "src/content/blogs");

function sanitizeSlug(rawSlug) {
  return String(rawSlug || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

/**
 * Dev-only Vite plugin so the local MDXEditor studio can list and save .md files
 * directly into src/content/blogs/ during `npm run dev`. Never runs in production builds.
 */
function localBlogStudioPlugin() {
  return {
    name: "local-blog-studio",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__local_blog_api", async (req, res, next) => {
        const url = new URL(req.url || "/", "http://localhost");
        res.setHeader("Content-Type", "application/json; charset=utf-8");

        try {
          if (req.method === "GET" && url.pathname === "/posts") {
            fs.mkdirSync(BLOGS_DIR, { recursive: true });
            const files = fs
              .readdirSync(BLOGS_DIR)
              .filter((file) => file.endsWith(".md"))
              .sort();

            const posts = files.map((filename) => ({
              slug: filename.replace(/\.md$/i, ""),
              filename,
              content: fs.readFileSync(path.join(BLOGS_DIR, filename), "utf8"),
            }));

            res.statusCode = 200;
            res.end(JSON.stringify({ posts }));
            return;
          }

          if (req.method === "POST" && url.pathname === "/save") {
            const body = await readJsonBody(req);
            const slug = sanitizeSlug(body.slug);
            if (!slug) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: "A valid slug is required." }));
              return;
            }
            if (typeof body.content !== "string") {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: "Markdown content must be a string." }));
              return;
            }

            fs.mkdirSync(BLOGS_DIR, { recursive: true });
            const targetPath = path.resolve(BLOGS_DIR, `${slug}.md`);
            // Guard against path traversal outside src/content/blogs
            if (!targetPath.startsWith(BLOGS_DIR + path.sep)) {
              res.statusCode = 403;
              res.end(JSON.stringify({ error: "Invalid file path." }));
              return;
            }

            fs.writeFileSync(targetPath, body.content, "utf8");
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                ok: true,
                slug,
                relativePath: `src/content/blogs/${slug}.md`,
              })
            );
            return;
          }

          next();
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err.message || "Internal server error" }));
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localBlogStudioPlugin()],
  base: "/",
  server: {
    allowedHosts: ["took-oops-volumes-americans.trycloudflare.com"],
  },
});
