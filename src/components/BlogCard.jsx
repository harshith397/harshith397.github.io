import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowUpRight, Clock, Calendar } from "lucide-react";
import { formatBlogDate } from "../utils/blogs";

const MotionArticle = motion.article;

const BlogCard = ({ post, index = 0, animateOnScroll = true, titleAs = "h3" }) => {
  const cardRef = useRef(null);
  const isInView = useInView(cardRef, { once: true, margin: "-10% 0px" });
  const TitleTag = titleAs;

  const animationProps = animateOnScroll
    ? {
        initial: { opacity: 0, y: 24 },
        animate: isInView ? { opacity: 1, y: 0 } : {},
        transition: {
          duration: 0.45,
          ease: [0.22, 1, 0.36, 1],
          delay: index * 0.08,
        },
      }
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        transition: {
          duration: 0.3,
          ease: "easeOut",
          delay: Math.min(index * 0.05, 0.2),
        },
      };

  return (
    <MotionArticle
      ref={cardRef}
      {...animationProps}
      className="group relative flex flex-col justify-between p-6 sm:p-8 rounded-3xl bg-white border border-black/[0.07] shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_18px_40px_rgba(0,0,0,0.07)] hover:border-black/[0.12] transition-all duration-300"
    >
      <div>
        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-500 mb-3">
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
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                Draft (local only)
              </span>
            </>
          )}
        </div>

        {/* Title */}
        <Link to={`/blog/${post.slug}`} className="block">
          <TitleTag className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 group-hover:text-black transition-colors leading-snug">
            {post.title}
          </TitleTag>
        </Link>

        {/* Summary */}
        {post.summary && (
          <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-zinc-600 line-clamp-3">
            {post.summary}
          </p>
        )}
      </div>

      {/* Footer: Tags + Read link */}
      <div className="mt-6 pt-4 border-t border-black/[0.05] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 rounded-full bg-zinc-50 border border-black/[0.06] text-[11px] font-medium text-zinc-600"
            >
              {tag}
            </span>
          ))}
        </div>

        <Link
          to={`/blog/${post.slug}`}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-zinc-800 hover:text-black transition-colors"
        >
          <span>Read article</span>
          <ArrowUpRight
            size={15}
            className="text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      </div>
    </MotionArticle>
  );
};

export default BlogCard;
