import React from "react";
import {
  SiPython,
  SiReact,
  SiTypescript,
  SiTailwindcss,
  SiFastapi,
  SiNodedotjs,
  SiHuggingface,
  SiPostgresql,
  SiMongodb,
  SiRedis,
  SiSqlite,
  SiDocker,
  SiGit,
  SiLinux,
  SiGithubactions,
  SiC,
  SiOpenjdk,
  SiGo,
  SiMqtt,
  SiArduino,
  SiOllama,
  SiRaspberrypi,
  SiJavascript,
  SiExpress,
  SiMilvus,
  SiPytorch,
  SiExpo,
} from "@icons-pack/react-simple-icons";
import {
  Terminal,
  Layers,
  Database,
  Wrench,
  Cpu,
  Sparkles,
  Code2,
} from "lucide-react";

export const SiChroma = ({ size = 20, className = "", style, ...props }) => (
  <svg
    viewBox="17.36 -11.81 221.29 141.62"
    width={size}
    height={size}
    className={className}
    style={style}
    {...props}
  >
    <g transform="matrix(0.86440678,0,0,0.86440678,17.355932,-11.812063)">
      <ellipse fill="#ffde2d" cx="170.66679" cy="81.919838" rx="85.333206" ry="81.919838" />
      <ellipse fill="#327eff" cx="85.333206" cy="81.919838" rx="85.333206" ry="81.919838" />
      <path
        d="m 170.66679,81.919964 c 0,45.243426 -38.20536,81.919196 -85.333713,81.919196 V 81.919964 Z M 85.333205,81.919836 C 85.333205,36.676791 123.53819,8.9599821e-5 170.66679,8.9599821e-5 V 81.919836 Z"
        fill="#ff6446"
      />
    </g>
  </svg>
);

export const SKILL_ICON_MAP = {
  SiPython,
  SiReact,
  SiTypescript,
  SiTailwindcss,
  SiFastapi,
  SiNodedotjs,
  SiHuggingface,
  SiPostgresql,
  SiMongodb,
  SiRedis,
  SiSqlite,
  SiDocker,
  SiGit,
  SiLinux,
  SiGithubactions,
  SiC,
  SiJava: SiOpenjdk,
  SiOpenjdk,
  SiGo,
  SiMqtt,
  SiArduino,
  SiOllama,
  SiRaspberrypi,
  SiJavascript,
  SiExpress,
  SiMilvus,
  SiPytorch,
  SiExpo,
  SiChroma,
  Chroma: SiChroma,
  ChromaDB: SiChroma,
};

export const CATEGORY_ICON_MAP = {
  languages: Code2,
  frontend: Layers,
  backend: Terminal,
  databases: Database,
  devops: Wrench,
  aiml: Sparkles,
  embedded: Cpu,
  systems: Cpu,
};

export const getSkillIcon = (iconName, fallbackName = "") => {
  if (iconName && SKILL_ICON_MAP[iconName]) {
    return SKILL_ICON_MAP[iconName];
  }
  if (fallbackName) {
    const clean = fallbackName.toLowerCase().replace(/[^a-z0-9]/g, "");
    const matchedKey = Object.keys(SKILL_ICON_MAP).find((key) => {
      const normalizedKey = key.toLowerCase().replace(/^si/, "");
      return clean === normalizedKey || clean.includes(normalizedKey);
    });
    if (matchedKey) return SKILL_ICON_MAP[matchedKey];
  }
  return Code2;
};

export const getCategoryIcon = (categoryId) => {
  return CATEGORY_ICON_MAP[categoryId] || Code2;
};
