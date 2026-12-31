import type { ShellTheme } from "@/lib/game/types";

export interface ShellThemeConfig {
  id: ShellTheme;
  label: string;
  shellGradient: string;
  shellBorder: string;
  bezelBg: string;
  buttonBg: string;
  buttonBorder: string;
  buttonText: string;
  accentDot: string;
  labelColor: string;
}

export const SHELL_THEMES: Record<ShellTheme, ShellThemeConfig> = {
  sakura: {
    id: "sakura",
    label: "Sakura",
    shellGradient:
      "linear-gradient(155deg, #ffb6d2 0%, #ff85b3 45%, #e65c96 100%)",
    shellBorder: "#b83b72",
    bezelBg: "#fff1f6",
    buttonBg: "#ffe08a",
    buttonBorder: "#c49022",
    buttonText: "#4f3205",
    accentDot: "#ff85b3",
    labelColor: "#36041b",
  },
  cyber: {
    id: "cyber",
    label: "Cyber",
    shellGradient:
      "linear-gradient(155deg, #6ef2ff 0%, #2fc4e8 45%, #2b90ca 100%)",
    shellBorder: "#114c78",
    bezelBg: "#eafbff",
    buttonBg: "#ff72b6",
    buttonBorder: "#a82d6b",
    buttonText: "#450728",
    accentDot: "#2fc4e8",
    labelColor: "#04192b",
  },
  matcha: {
    id: "matcha",
    label: "Matcha",
    shellGradient:
      "linear-gradient(155deg, #b8f2b2 0%, #6fd485 48%, #3da663 100%)",
    shellBorder: "#246e40",
    bezelBg: "#f2fff1",
    buttonBg: "#fff099",
    buttonBorder: "#b89c28",
    buttonText: "#4a3c03",
    accentDot: "#6fd485",
    labelColor: "#0b2e18",
  },
  midnight: {
    id: "midnight",
    label: "Medianoche",
    shellGradient:
      "linear-gradient(155deg, #6167a6 0%, #3a3f75 48%, #22254d 100%)",
    shellBorder: "#131530",
    bezelBg: "#e8ebff",
    buttonBg: "#72efdd",
    buttonBorder: "#278f80",
    buttonText: "#05332d",
    accentDot: "#4a5194",
    labelColor: "#ffffff",
  },
  solar: {
    id: "solar",
    label: "Solar",
    shellGradient:
      "linear-gradient(155deg, #ffe07d 0%, #ffb347 48%, #f07b3f 100%)",
    shellBorder: "#a84419",
    bezelBg: "#fff8eb",
    buttonBg: "#7bdff2",
    buttonBorder: "#27869c",
    buttonText: "#08333d",
    accentDot: "#ffb347",
    labelColor: "#451604",
  },
  crystal: {
    id: "crystal",
    label: "Cristal",
    shellGradient:
      "linear-gradient(155deg, #e8e0ff 0%, #c6b6ff 48%, #8f7be0 100%)",
    shellBorder: "#5944ab",
    bezelBg: "#faf7ff",
    buttonBg: "#ffb3d1",
    buttonBorder: "#b54c79",
    buttonText: "#4a102a",
    accentDot: "#a996ff",
    labelColor: "#1e0f4f",
  },
};

export const SHELL_THEME_LIST = Object.values(SHELL_THEMES);
