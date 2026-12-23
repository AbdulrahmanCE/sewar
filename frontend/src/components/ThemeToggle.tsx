import { Moon, Sun } from "lucide-react";
import { Button } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";

export function ThemeToggle() {
  const { theme, toggleTheme, t } = useApp();
  return (
    <Button className="!rounded-lg" variant="ghost" size="icon" onClick={toggleTheme} title={t("theme")} aria-label={t("theme")}>
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
