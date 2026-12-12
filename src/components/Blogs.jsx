import React, { useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowUpRight, PenLine } from "lucide-react";
import RevealHeading from "./RevealHeading";
import BlogCard from "./BlogCard";
import { getAllBlogs } from "../utils/blogs";

const MotionDiv = motion.div;

const Blogs = ({ id }) => {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, margin: "-10% 0px" });
  const posts = useMemo(() => getAllBlogs(), []);
  const latestPosts = posts.slice(0, 3);

  return (
    <section
      id={id}
      className="w-full px-6 sm:px-10 md:px-16 lg:px-24 py-24 bg-white border-t border-black/[0.05]"
    >
      <div ref={sectionRef} className="max-w-6xl mx-auto">
        {/* Section Header */}
        <MotionDiv
          initial={{ opacity: 0, y: 18 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.35, ease: [0.33, 1, 0.68, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12"
        >
          <div>
            <RevealHeading text="Writing" />
            <div className="mt-2 w-10 h-[1.5px] bg-zinc-200" />
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs sm:text-sm text-zinc-400 font-normal">
              Notes, engineering write-ups & build logs
            </p>
            {import.meta.env.DEV && (
              <Link
                to="/write"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffd84d]/35 hover:bg-[#ffd84d]/60 border border-amber-300/70 text-xs font-semibold text-zinc-900 transition-colors"
              >
                <PenLine size={13} />
                <span>Write</span>
              </Link>
            )}
          </div>
        </MotionDiv>

        {/* Posts List */}
        {latestPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {latestPosts.map((post, index) => (
              <BlogCard key={post.slug} post={post} index={index} />
            ))}
          </div>
        ) : (
          <div className="lined-notebook rounded-3xl p-8 text-center">
            <p className="text-sm text-zinc-600">
              No blog posts yet. Add a{" "}
              <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">
                .md
              </code>{" "}
              file in{" "}
              <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">
                src/content/blogs/
              </code>{" "}
              to publish your first post.
            </p>
          </div>
        )}

        {/* View All Link */}
        {posts.length > 0 && (
          <MotionDiv
            initial={{ opacity: 0, y: 16 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.35, ease: [0.33, 1, 0.68, 1], delay: 0.2 }}
            className="mt-14 flex justify-center"
          >
            <Link
              to="/blogs"
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs sm:text-sm font-semibold text-zinc-800 transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
            >
              <span>View all articles ({posts.length})</span>
              <ArrowUpRight
                size={15}
                className="text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </MotionDiv>
        )}
      </div>
    </section>
  );
};

export default Blogs;
