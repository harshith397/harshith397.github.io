import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";
import RevealHeading from "./RevealHeading";
import CircularSkillsCarousel from "./CircularSkillsCarousel";
import OrbitalSkills3D from "./OrbitalSkills3D/OrbitalSkills3D";
import PlanetarySkillsPortfolio from "./PlanetarySkillsPortfolio";
import { PLANETARY_SKILLS_DATA } from "../data/skills";

/**
 * Skills Section
 * Smartwatch-inspired Circular Curved Vertical Carousel
 * Replicates the portfolio's crisp white theme, typography, and subtle architectural grid
 */
const Skills = ({ id }) => {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, margin: "-5% 0px" });

  return (
    <section
      id={id}
      ref={sectionRef}
      className="relative w-full px-3 xs:px-6 sm:px-10 md:px-16 lg:px-24 py-16 sm:py-24 md:py-28 bg-white border-t border-black/[0.05] overflow-hidden"
    >
      <div className="relative z-10 max-w-6xl mx-auto flex flex-col items-center">
        {/* Section Header */}
        <div className="w-full flex flex-col items-start mb-6 sm:mb-10 pb-4 border-b border-zinc-100">
          <RevealHeading text="Skills" />
          <div className="mt-2 w-10 h-[1.5px] bg-zinc-200" />
        </div>

        {/* Circular Curved Vertical Carousel */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full"
        >
          <CircularSkillsCarousel categories={PLANETARY_SKILLS_DATA} />
        </motion.div>
      </div>
    </section>
  );
};

export { CircularSkillsCarousel, PlanetarySkillsPortfolio, OrbitalSkills3D };
export default Skills;
