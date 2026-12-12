import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, PenLine } from "lucide-react";
import { motion } from "framer-motion";
import MarkdownRenderer from "../components/MarkdownRenderer";
import { formatBlogDate, getBlogBySlug } from "../utils/blogs";

const MotionHeader = motion.header;
const MotionDiv = motion.div;

const BlogPost = () => {
  const { slug } = useParams();
  const post = useMemo(() => getBlogBySlug(slug), [slug]);

  if (!post) {
    return (
      <div className="w-full min-h-screen bg-white px-6 sm:px-10 pt-28 pb-24 font-sans">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-2xl font-semibold text-zinc-900">Article not found</h1>
          <p className="mt-2 text-sm text-zinc-500">
            The post you are looking for doesn&apos;t exist or is still marked as a draft.
          </p>
          <Link
            to="/blogs"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to all writing</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-white px-6 sm:px-10 md:px-16 pt-24 pb-28 font-sans">
      <article className="max-w-3xl mx-auto">
        {/* Top Navigation */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/blogs"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-black transition-all hover:-translate-x-0.5 shadow-xs"
          >
            <ArrowLeft size={13} />
            <span>All writing</span>
          </Link>

          {import.meta.env.DEV && (
            <Link
              to={`/write?slug=${encodeURIComponent(post.slug)}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ffd84d]/40 hover:bg-[#ffd84d]/70 border border-amber-300 text-xs font-semibold text-zinc-900 transition-colors shadow-xs"
            >
              <PenLine size={13} />
              <span>Edit in Local Studio</span>
            </Link>
          )}
        </div>

        {/* Article Header */}
        <MotionHeader
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 pb-8 border-b border-black/[0.07]"
        >
          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 mb-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar size={13} className="text-zinc-400" />
              {formatBlogDate(post.date)}
            </span>
            <span className="text-zinc-300">•</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock size={13} className="text-zinc-400" />
              {post.readingTime} min read
            </span>
            {post.draft && (
              <>
                <span className="text-zinc-300">•</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  Draft (local preview)
                </span>
              </>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-[2.6rem] font-semibold tracking-tight text-zinc-950 leading-[1.16]">
            {post.title}
          </h1>

          {post.summary && (
            <p className="mt-4 text-base sm:text-lg text-zinc-600 leading-relaxed">
              {post.summary}
            </p>
          )}

          {post.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-zinc-50 border border-black/[0.07] text-xs font-medium text-zinc-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {post.coverImage && (
            <div className="mt-8 overflow-hidden rounded-3xl border border-black/[0.08] bg-zinc-50">
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full max-h-[420px] object-cover"
              />
            </div>
          )}
        </MotionHeader>

        {/* Rendered Markdown Content */}
        <MotionDiv
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
        >
          <MarkdownRenderer content={post.body} />
        </MotionDiv>
      </article>
    </div>
  );
};

export default BlogPost;
