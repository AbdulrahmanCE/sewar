/**
 * Button styles (U1 §1.1). The design system's glass `outline`/`secondary` variants read as disabled, so for
 * Secondary / Text / Destructive we start from the flat `text` variant (no glass) and add the needed borders.
 *
 *  Primary      → <Button> (default, filled brand primary)
 *  Secondary    → <Button variant="text" className={SECONDARY}>  (1px primary border, primary text)
 *  Text         → <Button variant="text" className={TEXT}>       (primary text, no border)
 *  Destructive  → <Button variant="text" className={DESTRUCTIVE}>(1px red border, red text)
 */
export const SECONDARY = "border border-primary/50 bg-transparent !text-primary hover:bg-primary/5";
export const TEXT = "bg-transparent !text-primary hover:bg-primary/5";
export const DESTRUCTIVE = "border border-destructive/50 bg-transparent !text-destructive hover:bg-destructive/5";
