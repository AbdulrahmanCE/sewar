/**
 * The one Senaiy image set used across the whole app (A1 §6). All transparent PNGs, trimmed to the figure.
 * Display rule: scale by HEIGHT only (`height: X; width: auto`), never stretched; no background/border/crop
 * (except the onboarding slim-strip head crop). "Pointing" flips in Arabic so he faces the form/content.
 */
import wave from "@/assets/senaiy/senaiy-wave.png";
import pointing from "@/assets/senaiy/senaiy-pointing.png";
import phone from "@/assets/senaiy/senaiy-phone.png";
import shield from "@/assets/senaiy/senaiy-shield.png";
import thinking from "@/assets/senaiy/senaiy-thinking.png";
import thumbsUp from "@/assets/senaiy/senaiy-thumbs-up.png";
import thumbsUpHalf from "@/assets/senaiy/senaiy-thumbs-up-half.png";
import armsCrossed from "@/assets/senaiy/senaiy-arms-crossed.png";

export const SENAIY = {
  wave, pointing, phone, shield, thinking, thumbs_up: thumbsUp, thumbs_up_half: thumbsUpHalf, arms_crossed: armsCrossed,
} as const;
export type SenaiyPose = keyof typeof SENAIY;
