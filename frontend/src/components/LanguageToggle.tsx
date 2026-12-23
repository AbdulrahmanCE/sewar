import { Languages } from "lucide-react";
import { Button } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";

export function LanguageToggle() {
  const { language, toggleLanguage, t } = useApp();
  return (
    <Button variant="ghost" size="sm" onClick={toggleLanguage} title={t("language")} aria-label={t("language")} className="gap-1.5">
      <Languages className="h-4 w-4" />
      <span className="text-xs font-medium">{language === "ar" ? "EN" : "ع"}</span>
    </Button>
  );
}
