import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useMotionValueEvent,
} from "framer-motion";
import { ChevronUp, ChevronDown } from "lucide-react";
import { PLANETARY_SKILLS_DATA } from "../data/skills";
import { getSkillIcon, getCategoryIcon } from "./skillIcons";

/**
 * Shortest signed cyclic distance from continuous progress `p` to integer `index` in [0, total).
 */
function getCyclicOffset(index, progress, total) {
  let diff = (((index - progress) % total) + total) % total;
  if (diff > total / 2) diff -= total;
  return diff;
}

/**
 * Viewport-calibrated fixed component dimensions across mobile, tablet, and desktop.
 * Height stays strictly constant regardless of how many skills the active category has.
 */
function useDialGeometry() {
  const computeGeometry = () => {
    const w = typeof window === "undefined" ? 1280 : window.innerWidth;
    const h = typeof window === "undefined" ? 800 : window.innerHeight;

    if (w < 640) {
      const stageHeight = Math.min(370, Math.max(300, Math.round(h * 0.45)));
      return {
        viewport: "mobile",
        radius: 146,
        angleStepDeg: 23,
        stageHeight,
        maxVisibleOffset: 2.35,
        dragStepPx: 50,
        anchorRightOffset: 10,
        cardMinWidth: 120,
      };
    }
    if (w < 1024) {
      const stageHeight = Math.min(420, Math.max(350, Math.round(h * 0.48)));
      return {
        viewport: "tablet",
        radius: 200,
        angleStepDeg: 24,
        stageHeight,
        maxVisibleOffset: 2.55,
        dragStepPx: 62,
        anchorRightOffset: 18,
        cardMinWidth: 180,
      };
    }
    const stageHeight = Math.min(460, Math.max(380, Math.round(h * 0.54)));
    return {
      viewport: "desktop",
      radius: 250,
      angleStepDeg: 24,
      stageHeight,
      maxVisibleOffset: 2.65,
      dragStepPx: 68,
      anchorRightOffset: 24,
      cardMinWidth: 218,
    };
  };

  const [geometry, setGeometry] = useState(computeGeometry);

  useEffect(() => {
    const onResize = () => setGeometry(computeGeometry());
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return geometry;
}

/**
 * Computes optimal grid columns, card density, and whether scrolling is needed
 * based on measured panel dimensions (`width`, `height`) and `skillCount`.
 * Allows any number of skills (2 to 50+) to render cleanly inside the fixed-size panel.
 */
function computeSkillGridLayout(panelWidth, panelHeight, skillCount, viewport) {
  const safeW = panelWidth || (viewport === "mobile" ? 185 : viewport === "tablet" ? 380 : 560);
  const safeH = panelHeight || (viewport === "mobile" ? 310 : 380);

  // Determine candidate column count from available width & skill count
  let cols = 1;
  if (safeW >= 540 && skillCount >= 7) {
    cols = 3;
  } else if (safeW >= 360 && skillCount >= 2) {
    cols = 2;
  } else if (safeW >= 250 && skillCount >= 5) {
    cols = 2;
  }

  // Row height estimates (including borders + vertical safety buffer) for three density tiers
  const tiers = [
    { density: "regular", rowH: viewport === "mobile" ? 58 : 70, gap: viewport === "mobile" ? 8 : 12 },
    { density: "compact", rowH: viewport === "mobile" ? 46 : 56, gap: viewport === "mobile" ? 6 : 8 },
    { density: "dense", rowH: viewport === "mobile" ? 38 : 46, gap: 6 },
  ];

  for (const tier of tiers) {
    const rows = Math.ceil(skillCount / cols);
    const estimatedHeight = rows * tier.rowH + Math.max(0, rows - 1) * tier.gap;
    if (estimatedHeight <= safeH) {
      return {
        cols,
        density: tier.density,
        gap: tier.gap,
        needsScroll: false,
      };
    }
  }

  // If even dense mode exceeds available height, use dense multi-column + contained scroll
  const fallbackCols = safeW >= 520 ? 3 : safeW >= 320 ? 2 : 1;
  return {
    cols: fallbackCols,
    density: "dense",
    gap: 6,
    needsScroll: true,
  };
}

/**
 * Individual category item riding along the circular trajectory.
 */
const ArcCategoryNode = ({
  category,
  index,
  total,
  springProgress,
  geometry,
  isActive,
  onSelect,
}) => {
  const nodeRef = useRef(null);
  const CategoryIcon = getCategoryIcon(category.id);
  const isMobile = geometry.viewport === "mobile";

  const applyTransform = useCallback(
    (progress) => {
      const el = nodeRef.current;
      if (!el) return;

      const d = getCyclicOffset(index, progress, total);
      const absD = Math.abs(d);

      if (absD > geometry.maxVisibleOffset) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        el.style.visibility = "hidden";
        return;
      }

      const theta = (d * geometry.angleStepDeg * Math.PI) / 180;

      // Circular trajectory bowing right (smartwatch dial rim)
      const x = geometry.radius * (Math.cos(theta) - 1);
      const y = geometry.radius * Math.sin(theta);

      const scale = Math.max(0.62, 1 - absD * 0.145);
      const normalized = Math.min(1, absD / geometry.maxVisibleOffset);
      const opacity = Math.max(0, 1 - normalized);
      const blur = absD < 0.22 ? 0 : Math.min(1.5, Math.pow(absD, 1.05) * 0.45);

      el.style.visibility = "visible";
      el.style.pointerEvents = absD < 2.25 ? "auto" : "none";
      el.style.opacity = opacity.toFixed(3);
      el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none";
      el.style.zIndex = String(Math.round(50 - absD * 10));
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translateY(-50%) scale(${scale.toFixed(4)})`;
    },
    [index, total, geometry]
  );

  useEffect(() => {
    applyTransform(springProgress.get());
  }, [applyTransform, springProgress]);

  useMotionValueEvent(springProgress, "change", applyTransform);

  return (
    <button
      ref={nodeRef}
      type="button"
      onClick={() => onSelect(index)}
      aria-pressed={isActive}
      aria-label={`Select ${category.name} (${category.skills.length} skills)`}
      className="absolute right-0 top-1/2 origin-right select-none text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl will-change-transform cursor-pointer group"
      style={{
        right: `${geometry.anchorRightOffset}px`,
      }}
    >
      <div
        className={`flex items-center border transition-colors duration-200 paper-grain ${
          isMobile
            ? "gap-2 px-2.5 py-2 rounded-xl"
            : "gap-3.5 px-4 py-3 rounded-2xl"
        } ${
          isActive
            ? "bg-white text-[#111111]"
            : "bg-white/80 text-[#555555] hover:bg-white hover:text-[#111111]"
        }`}
        style={{
          borderColor: isActive ? "rgba(0, 0, 0, 0.12)" : "rgba(0, 0, 0, 0.06)",
          boxShadow: isActive
            ? "0 6px 20px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.04)"
            : "0 1px 4px rgba(0, 0, 0, 0.02)",
          minWidth: `${geometry.cardMinWidth}px`,
        }}
      >
        <div
          className={`flex items-center justify-center shrink-0 border transition-colors duration-200 ${
            isMobile ? "w-7 h-7 rounded-lg" : "w-9 h-9 rounded-xl"
          }`}
          style={{
            backgroundColor: isActive ? category.theme.bgLight : "#fafafa",
            borderColor: "rgba(0, 0, 0, 0.06)",
            color: isActive ? category.theme.accent : "#71717a",
          }}
        >
          <CategoryIcon size={isMobile ? 14 : 18} strokeWidth={2} />
        </div>

        <div className="flex flex-col min-w-0 flex-1">
          <span
            className={`leading-tight truncate transition-all duration-200 ${
              isMobile
                ? isActive
                  ? "text-[13px] font-bold tracking-tight text-[#111111]"
                  : "text-[12px] font-medium text-[#555555]"
                : isActive
                  ? "text-[17px] font-bold tracking-tight text-[#111111]"
                  : "text-[15px] font-medium text-[#555555] group-hover:text-[#111111]"
            }`}
          >
            {geometry.viewport === "desktop" ? category.name : category.shortName}
          </span>
        </div>
      </div>
    </button>
  );
};

function normalizeCategories(rawData) {
  const list = Array.isArray(rawData)
    ? rawData
    : Array.isArray(rawData?.categories)
      ? rawData.categories
      : [];

  return list.map((cat, idx) => {
    const name = cat.name || cat.category || cat.id || `Category ${idx + 1}`;
    const id = cat.id || String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const theme = {
      accent: cat.theme?.accent || cat.color || "#555555",
      bgLight: cat.theme?.bgLight || cat.tint || "#f4f4f5",
      border: cat.theme?.border || "rgba(0, 0, 0, 0.12)",
      glow: cat.theme?.glow || "rgba(0, 0, 0, 0.08)",
    };

    const skills = (cat.skills || []).map((rawSkill) => {
      if (typeof rawSkill === "string") {
        return {
          name: rawSkill,
          icon: null,
          color: theme.accent,
        };
      }
      return {
        name: rawSkill.name || "",
        icon: rawSkill.icon || null,
        color: rawSkill.color || rawSkill.brandColor || theme.accent,
      };
    });

    return {
      id,
      name,
      shortName: cat.shortName || name,
      theme,
      skills,
    };
  });
}

/**
 * Circular Curved Vertical Carousel for Portfolio Skills
 * Fixed-height, side-by-side responsive container that adapts skill grid density to available space.
 */
const CircularSkillsCarousel = ({ categories: rawCategories = PLANETARY_SKILLS_DATA }) => {
  const categories = useMemo(() => normalizeCategories(rawCategories), [rawCategories]);
  const total = categories.length;
  const geometry = useDialGeometry();

  const targetMotion = useMotionValue(0);
  const springProgress = useSpring(targetMotion, {
    stiffness: 420,
    damping: 34,
    mass: 0.65,
  });

  const [activeIdx, setActiveIdx] = useState(0);

  // Measure right panel interior space so any number of skills adapts cleanly
  const rightPanelRef = useRef(null);
  const [panelSize, setPanelSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = rightPanelRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setPanelSize((prev) =>
          Math.abs(prev.width - width) > 2 || Math.abs(prev.height - height) > 2
            ? { width, height }
            : prev
        );
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const dialRef = useRef(null);
  const wheelAccumRef = useRef(0);
  const lastWheelSnapRef = useRef(0);
  const dragStateRef = useRef({
    active: false,
    startY: 0,
    startTarget: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    moved: false,
  });

  const commitTarget = useCallback(
    (nextTarget) => {
      targetMotion.set(nextTarget);
      const normalized = ((Math.round(nextTarget) % total) + total) % total;
      setActiveIdx(normalized);
    },
    [targetMotion, total]
  );

  const stepBy = useCallback(
    (delta) => {
      const currentRounded = Math.round(targetMotion.get());
      commitTarget(currentRounded + delta);
    },
    [targetMotion, commitTarget]
  );

  const selectCategoryIndex = useCallback(
    (targetLogicalIdx) => {
      if (dragStateRef.current.moved) return;
      const current = Math.round(targetMotion.get());
      const delta = getCyclicOffset(targetLogicalIdx, current, total);
      commitTarget(current + delta);
    },
    [targetMotion, total, commitTarget]
  );

  useEffect(() => {
    const el = dialRef.current;
    if (!el) return;

    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX) * 0.8) return;
      e.preventDefault();

      const now = performance.now();
      if (now - lastWheelSnapRef.current > 180 && Math.abs(wheelAccumRef.current) > 0) {
        wheelAccumRef.current *= 0.5;
      }

      wheelAccumRef.current += e.deltaY;
      const threshold = 42;

      if (Math.abs(wheelAccumRef.current) >= threshold) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        lastWheelSnapRef.current = now;
        stepBy(dir);
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [stepBy]);

  const handlePointerDown = (e) => {
    dragStateRef.current = {
      active: true,
      startY: e.clientY,
      startTarget: targetMotion.get(),
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active) return;

    const dy = e.clientY - st.startY;
    if (Math.abs(dy) > 6) {
      st.moved = true;
    }
    if (!st.moved) return;

    const now = performance.now();
    const dt = Math.max(1, now - st.lastTime);
    st.velocityY = (e.clientY - st.lastY) / dt;
    st.lastY = e.clientY;
    st.lastTime = now;

    const nextContinuous = st.startTarget - dy / geometry.dragStepPx;
    targetMotion.set(nextContinuous);

    const nearest = ((Math.round(nextContinuous) % total) + total) % total;
    if (nearest !== activeIdx) {
      setActiveIdx(nearest);
    }
  };

  const handlePointerUp = () => {
    const st = dragStateRef.current;
    if (!st.active) return;
    st.active = false;

    if (st.moved) {
      const momentumSteps = Math.max(-2, Math.min(2, (-st.velocityY * 140) / geometry.dragStepPx));
      const snapped = Math.round(targetMotion.get() + momentumSteps);
      commitTarget(snapped);
      requestAnimationFrame(() => {
        dragStateRef.current.moved = false;
      });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      stepBy(-1);
    }
  };

  const activeCategory = categories[activeIdx] || categories[0];
  const isMobile = geometry.viewport === "mobile";

  const gridLayout = useMemo(
    () =>
      computeSkillGridLayout(
        panelSize.width,
        panelSize.height,
        activeCategory?.skills?.length || 0,
        geometry.viewport
      ),
    [panelSize.width, panelSize.height, activeCategory?.skills?.length, geometry.viewport]
  );

  // Card padding & icon size classes driven by calculated density tier
  const densityStyles = {
    regular: {
      card: isMobile ? "gap-2.5 p-2.5 rounded-xl" : "gap-3.5 p-3.5 rounded-2xl",
      iconBox: isMobile ? "w-8 h-8 rounded-lg" : "w-10 h-10 rounded-xl",
      iconSize: isMobile ? 16 : 20,
      text: isMobile ? "text-[12.5px]" : "text-[15px]",
    },
    compact: {
      card: isMobile ? "gap-2 px-2.5 py-1.5 rounded-xl" : "gap-3 px-3 py-2.5 rounded-xl",
      iconBox: isMobile ? "w-6.5 h-6.5 rounded-lg" : "w-8 h-8 rounded-lg",
      iconSize: isMobile ? 14 : 17,
      text: isMobile ? "text-[12px]" : "text-[13.5px]",
    },
    dense: {
      card: isMobile ? "gap-2 px-2 py-1.5 rounded-lg" : "gap-2.5 px-2.5 py-2 rounded-xl",
      iconBox: isMobile ? "w-6 h-6 rounded-md" : "w-7 h-7 rounded-lg",
      iconSize: isMobile ? 13 : 15,
      text: isMobile ? "text-[11.5px]" : "text-[13px]",
    },
  }[gridLayout.density];

  if (!activeCategory) return null;

  return (
    <div
      className="w-full rounded-2xl sm:rounded-3xl border border-black/[0.08] bg-white/85 backdrop-blur-sm shadow-[0_12px_40px_-16px_rgba(0,0,0,0.08)] overflow-hidden"
      onKeyDown={handleKeyDown}
    >
      <div
        className="grid grid-cols-[44%_56%] sm:grid-cols-[290px_1fr] lg:grid-cols-[345px_1fr] items-stretch"
        style={{ height: `${geometry.stageHeight}px` }}
      >
        {/* ── LEFT: Smartwatch Circular Curved Carousel (no orbit line) ───── */}
        <div
          ref={dialRef}
          tabIndex={0}
          role="listbox"
          aria-label="Skill categories circular carousel"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="relative h-full flex items-center justify-end border-r border-black/[0.06] bg-gradient-to-br from-zinc-50/70 via-white to-white select-none touch-none outline-none overflow-hidden"
          style={{ cursor: "grab" }}
        >
          {/* Subtle top/bottom fade masks for smartwatch depth */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-10 z-20"
            style={{
              background: "linear-gradient(to bottom, rgba(255,255,255,0.92), transparent)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 z-20"
            style={{
              background: "linear-gradient(to top, rgba(255,255,255,0.92), transparent)",
            }}
          />

          {/* Category Nodes positioned along the circular curve */}
          <div className="relative w-full h-full">
            {categories.map((category, index) => (
              <ArcCategoryNode
                key={category.id}
                category={category}
                index={index}
                total={total}
                springProgress={springProgress}
                geometry={geometry}
                isActive={index === activeIdx}
                onSelect={selectCategoryIndex}
              />
            ))}
          </div>

          {/* Stepper Controls on Tablet & Desktop */}
          <div className="hidden sm:flex absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepBy(-1);
              }}
              aria-label="Previous category"
              className="w-7 h-7 lg:w-8 lg:h-8 rounded-full border border-black/[0.08] bg-white/90 hover:bg-white text-[#555555] hover:text-[#111111] flex items-center justify-center shadow-xs transition-all active:scale-90 cursor-pointer"
            >
              <ChevronUp size={14} />
            </button>

            <span className="font-mono text-[9px] lg:text-[10px] text-[#888888] py-0.5 tabular-nums">
              {String(activeIdx + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepBy(1);
              }}
              aria-label="Next category"
              className="w-7 h-7 lg:w-8 lg:h-8 rounded-full border border-black/[0.08] bg-white/90 hover:bg-white text-[#555555] hover:text-[#111111] flex items-center justify-center shadow-xs transition-all active:scale-90 cursor-pointer"
            >
              <ChevronDown size={14} />
            </button>
          </div>
        </div>

        {/* ── RIGHT: Fixed-Size Adaptive Skills Stack (no category header) ── */}
        <div className="relative h-full p-3 sm:p-6 md:p-7 lg:p-9 bg-white overflow-hidden">
          <div
            ref={rightPanelRef}
            className={`w-full h-full flex flex-col ${
              gridLayout.needsScroll
                ? "justify-start overflow-y-auto overscroll-contain clean-scrollbar pr-1"
                : "justify-center overflow-hidden"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeCategory.id}
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="grid w-full"
                style={{
                  gridTemplateColumns: `repeat(${gridLayout.cols}, minmax(0, 1fr))`,
                  gap: `${gridLayout.gap}px`,
                }}
              >
                {activeCategory.skills.map((skill, idx) => {
                  const SkillIcon = getSkillIcon(skill.icon, skill.name);

                  return (
                    <motion.div
                      key={skill.name}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.16,
                        delay: Math.min(idx * 0.02, 0.16),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={`flex items-center border border-black/[0.08] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)] paper-grain ${densityStyles.card}`}
                    >
                      <div
                        className={`flex items-center justify-center shrink-0 border ${densityStyles.iconBox}`}
                        style={{
                          backgroundColor: `${skill.color}12`,
                          borderColor: `${skill.color}28`,
                        }}
                      >
                        <SkillIcon size={densityStyles.iconSize} color={skill.color} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div
                          className={`font-semibold text-[#111111] leading-snug break-words ${densityStyles.text}`}
                        >
                          {skill.name}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CircularSkillsCarousel;
