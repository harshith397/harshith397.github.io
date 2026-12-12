import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, PenLine, Search } from "lucide-react";
import RevealHeading from "../components/RevealHeading";
import BlogCard from "../components/BlogCard";
import { getAllBlogs } from "../utils/blogs";

const AllBlogs = () => {
  const posts = useMemo(() => getAllBlogs(), []);
  const [selectedTag, setSelectedTag] = useState("All");
  const [query, setQuery] = useState("");

  const allTags = useMemo(() => {
    const tagSet = new Set();
    posts.forEach((p) => p.tags.forEach((t) => tagSet.add(t)));
    return ["All", ...Array.from(tagSet).sort()];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesTag =
        selectedTag === "All" || post.tags.includes(selectedTag);
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });
  }, [posts, selectedTag, query]);

  return (
    <div className="w-full min-h-screen bg-white px-6 sm:px-10 md:px-16 lg:px-24 pt-24 pb-24 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Top bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/#Blogs"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-black transition-all hover:-translate-x-0.5 shadow-xs"
          >
            <ArrowLeft size={13} />
            <span>Back to overview</span>
          </Link>

          {import.meta.env.DEV && (
            <Link
              to="/write"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#ffd84d]/40 hover:bg-[#ffd84d]/70 border border-amber-300 text-xs font-semibold text-zinc-900 transition-colors shadow-xs"
            >
              <PenLine size={13} />
              <span>Open Local Blog Studio</span>
            </Link>
          )}
        </div>

        {/* Heading */}
        <div className="mb-4">
          <RevealHeading text="All Writing" />
          <div className="mt-2 w-10 h-[1.5px] bg-zinc-200" />
        </div>

        <p className="text-zinc-500 text-sm font-normal mb-8">
          {posts.length} {posts.length === 1 ? "article" : "articles"} written in Markdown
        </p>

        {/* Search & Tag Filters */}
        <div className="mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {allTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? "bg-zinc-900 text-white border-zinc-900"
                      : "bg-zinc-50 text-zinc-600 border-black/[0.07] hover:bg-zinc-100 hover:text-zinc-900"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              className="w-full rounded-full border border-black/[0.08] bg-zinc-50/70 pl-9 pr-4 py-2 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Articles Grid */}
        {filteredPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPosts.map((post, index) => (
              <BlogCard
                key={post.slug}
                post={post}
                index={index}
                titleAs="h2"
                animateOnScroll={false}
              />
            ))}
          </div>
        ) : (
          <div className="lined-notebook rounded-3xl p-10 text-center">
            <p className="text-sm text-zinc-600">
              No articles match your current filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllBlogs;
