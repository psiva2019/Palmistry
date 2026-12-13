export type HandSide = "இடது கை" | "வலது கை";
export type PalmLineId = "life" | "head" | "heart" | "fate";

export type PalmPoint = { x: number; y: number };
export type PalmLine = {
  id: PalmLineId;
  nameTa: string;
  nameEn: string;
  color: string;
  points: PalmPoint[];
};

export type PalmGeometry = {
  cropWidth: number;
  cropHeight: number;
  lines: PalmLine[];
  quality: { brightness: number; sharpness: number; tiltDegrees: number };
};

export type PalmReading = {
  overall_summary_ta: string;
  lines: Array<{
    line_name_ta: string;
    line_name_en: string;
    visual_observation_ta: string;
    life_prediction_ta: string;
    visual_observation_en: string;
    life_prediction_en: string;
    strength_score: number;
  }>;
  mounts_analysis_ta: string;
  career_and_wealth_ta: string;
  relationships_and_family_ta: string;
  health_and_wellness_ta: string;
  positive_guidance_ta: string;
  disclaimer_ta: string;
  overall_summary_en: string;
  mounts_analysis_en: string;
  career_and_wealth_en: string;
  relationships_and_family_en: string;
  health_and_wellness_en: string;
  positive_guidance_en: string;
  disclaimer_en: string;
};

export const PALM_LINE_NAMES: Record<PalmLineId, { ta: string; en: string; color: string }> = {
  life: { ta: "ஆயுள் ரேகை", en: "Life line", color: "#30b77a" },
  head: { ta: "புத்தி ரேகை", en: "Head line", color: "#5298ff" },
  heart: { ta: "இருதய ரேகை", en: "Heart line", color: "#f16e83" },
  fate: { ta: "விதி ரேகை", en: "Fate line", color: "#f4b740" },
};
