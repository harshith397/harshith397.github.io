import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X, Volume2, VolumeX, FileText, Check } from "lucide-react";
import {
  TypewriterLoader,
  createAudioContext,
  loadSounds,
  playSound,
} from "./typewriter";

const TypewriterResume = ({ resumeUrl = "/Resume.pdf" }) => {
  // States: "idle" | "active" | "closing"
  const [state, setState] = useState("idle");
  const [runId, setRunId] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [downloaded, setDownloaded] = useState(false);

  const containerRef = useRef(null);
  const soundBankRef = useRef(null);
  const audioCtxRef = useRef(null);
  const closeTimerRef = useRef(null);

  const isActive = state !== "idle";
  const isClosing = state === "closing";

  const ensureToolbarAudio = useCallback(() => {
    const ctx = createAudioContext();
    audioCtxRef.current = ctx;
    if (ctx && !soundBankRef.current) {
      loadSounds(ctx)
        .then((bank) => {
          soundBankRef.current = bank;
        })
        .catch(() => {});
    }
    return ctx;
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    if (state === "idle" || isClosing) return;
    setState("closing");
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setState("idle");
    }, 450);
  }, [isClosing, state]);

  // Keyboard shortcut: ESC to close typewriter
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isActive) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose, isActive]);

  // Smoothly shift screen view to the typewriter's position upon opening
  useEffect(() => {
    if (isActive && containerRef.current) {
      const el = containerRef.current;
      const rect = el.getBoundingClientRect();
      const targetY = window.scrollY + rect.top - 75;

      if (window.__lenis) {
        window.__lenis.scrollTo(targetY, { duration: 0.6, force: true });
      } else {
        window.scrollTo({
          top: Math.max(0, targetY),
          behavior: "smooth",
        });
      }
    }
  }, [isActive]);

  const handleStartTyping = () => {
    if (state !== "idle") return;
    ensureToolbarAudio();
    setState("active");
    setRunId((id) => id + 1);
  };

  // Download official PDF with tactile carriage sound
  const handleDownload = () => {
    ensureToolbarAudio();
    if (soundEnabled) {
      playSound(audioCtxRef.current, soundBankRef.current, "return", false);
    }
    const link = document.createElement("a");
    link.href = resumeUrl;
    link.download = "Harshith-Medichelme-Resume.pdf";
    link.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2400);
  };

  const handleToggleSound = () => {
    ensureToolbarAudio();
    const next = !soundEnabled;
    if (next) {
      playSound(audioCtxRef.current, soundBankRef.current, "strike", false);
    }
    setSoundEnabled(next);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-xl">
      {/* ── 1. IDLE STATE: Action Buttons Row ── */}
      <AnimatePresence mode="wait">
        {!isActive && (
          <motion.div
            key="action-buttons-row"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="flex flex-wrap items-center gap-3"
          >
            {/* Say Hi Button with yellow hover glow */}
            <a
              href="mailto:medichelmeharshith6@gmail.com?subject=Hi%20Harshith!"
              className="group relative inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-zinc-100 hover:bg-[#ffd84d] text-zinc-900 text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(210,160,0,0.24)]"
            >
              <span>Say hi</span>
              <span className="transition-transform group-hover:rotate-12 duration-200">👋</span>
            </a>

            {/* Resume Button */}
            <motion.button
              type="button"
              onClick={handleStartTyping}
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.97 }}
              className="group relative inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-zinc-50 text-zinc-900 text-sm font-medium transition-all duration-300 shadow-sm hover:shadow-md border border-zinc-200 cursor-pointer"
            >
              <FileText size={15} className="text-zinc-600 group-hover:text-black transition-colors" />
              <span>Resume</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 2. ACTIVE STATE: Original Top Control Bar + New TypewriterLoader ── */}
      <AnimatePresence>
        {isActive && (
          <motion.div
            key="real-typewriter-apparatus"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{
              opacity: isClosing ? 0 : 1,
              y: isClosing ? 12 : 0,
              scale: isClosing ? 0.96 : 1,
            }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[360px] sm:max-w-[380px] flex flex-col items-center"
          >
            {/* Original Top Control Bar: Download PDF, Volume, Close */}
            <div className="w-full flex items-center justify-end px-1 py-1 mb-2.5">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full bg-zinc-900 hover:bg-black text-white text-xs font-medium shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  title="Download official PDF"
                >
                  {downloaded ? <Check size={13} className="text-emerald-400" /> : <Download size={13} />}
                  <span>{downloaded ? "Saved" : "Download PDF"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleSound}
                  className="p-1.5 sm:p-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
                  title={soundEnabled ? "Mute audio" : "Enable audio"}
                >
                  {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 sm:p-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
                  title="Close typewriter (ESC)"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <TypewriterLoader
              trigger={runId}
              resumeSrc={resumeUrl}
              resumeAlt="Harshith Medichelme Resume"
              pdfHref={resumeUrl}
              name="HARSHITH"
              soundEnabled={soundEnabled}
              showControls={false}
              minLoadingMs={1200}
              maxLoadingMs={8000}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TypewriterResume;
