import "./App.css";
import { Suspense, lazy } from "react";
import { HashRouter as Router, Routes, Route } from "react-router-dom";

import Home from "./pages/Home.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import AllProjects from "./pages/AllProjects";
import AllBlogs from "./pages/AllBlogs.jsx";
import BlogPost from "./pages/BlogPost.jsx";
import ScrollToTop from "./components/ScrollToTop";

// Dev-only lazy import so @mdxeditor/editor is excluded from production builds
const BlogStudio = import.meta.env.DEV
  ? lazy(() => import("./pages/BlogStudio.jsx"))
  : null;

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/project/:id" element={<ProjectPage />} />
        <Route path="/projects" element={<AllProjects />} />
        <Route path="/blogs" element={<AllBlogs />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        {import.meta.env.DEV && BlogStudio && (
          <Route
            path="/write"
            element={
              <Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">
                    Loading Blog Studio...
                  </div>
                }
              >
                <BlogStudio />
              </Suspense>
            }
          />
        )}
      </Routes>
    </Router>
  );
}

export default App;
