/** Fill `{name}` placeholders in a translated string: fill(t("x"), { n: 5 }). */
export const fill = (s: string, map: Record<string, string | number>): string =>
  Object.entries(map).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(String(v)), s);
