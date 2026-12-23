import { useId } from "react";

/**
 * The Senaiy brand icon — the exact mark + brand gradient used across the SolvFast projects
 * (Senaiy Marketplace, AI Copilot, Sear Product, Sada). The gradient `linear-gradient(90deg,#FE4E18,#512195)`
 * is used ONLY on this icon, never on buttons or text. Pass `monochrome` to fill with `currentColor`.
 */
export function SenaiyMark({ className, monochrome, style }: { className?: string; monochrome?: boolean; style?: React.CSSProperties }) {
  const id = useId().replace(/:/g, "");
  const gradId = `senaiy-grad-${id}`;
  const fill = monochrome ? "currentColor" : `url(#${gradId})`;
  return (
    <svg viewBox="0 0 350.89 346.38" className={className} style={style} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FE4E18" />
          <stop offset="1" stopColor="#512195" />
        </linearGradient>
      </defs>
      <path fill={fill} fillRule="evenodd" d="M171.56,93.38l12.67,3.01c19.26,4.57,34.29,19.61,38.87,38.87l3.01,12.67c.73,3.09,5.12,3.09,5.86,0l3.01-12.67c4.57-19.26,19.61-34.29,38.87-38.87l12.67-3.01c3.09-.73,3.09-5.12,0-5.86l-12.67-3.01c-19.26-4.57-34.29-19.61-38.87-38.87l-3.01-12.67c-.73-3.09-5.12-3.09-5.86,0l-3.01,12.67c-4.57,19.26-19.61,34.29-38.87,38.87l-12.67,3.01c-3.09.73-3.09,5.12,0,5.86Z" />
      <path fill={fill} fillRule="evenodd" d="M212.25,167.6h-58.27c-4.61,0-8.33-3.77-8.33-8.33v-57.05c0-3.77-2.17-7.38-5.77-8.54-2.89-.95-5.89-.34-8.16,1.77l-69.65,63.11v12.54c0,38.63,31.64,70.26,70.26,70.26h58.28c4.61,0,8.33,3.77,8.33,8.33v57.05c0,3.77,2.16,7.38,5.76,8.54,2.89.95,5.89.34,8.16-1.77l69.65-63.11v-12.54c0-38.63-31.63-70.26-70.26-70.26Z" />
    </svg>
  );
}
