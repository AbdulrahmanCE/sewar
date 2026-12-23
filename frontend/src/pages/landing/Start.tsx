import { useNavigate } from "react-router-dom";
import { Button, Card, CardContent } from "@solvfast/ui";
import { ChevronLeft, ArrowRight } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { SenaiyMark } from "@/components/ai/SenaiyMark";

/**
 * /start — customer onboarding (O2). O1 ships this as a minimal, on-brand placeholder so the landing's
 * "I Know What I Want" button leads somewhere real; O2 replaces the body with the full ask → price → pay flow.
 */
export default function Start() {
  const { t, direction } = useApp();
  const navigate = useNavigate();
  return (
    <div dir={direction} className="sf-app font-alexandria grid min-h-dvh place-items-center bg-background px-6 text-foreground">
      <Card className="w-full max-w-lg">
        <CardContent className="space-y-5 p-8 text-center">
          <SenaiyMark className="mx-auto h-12 w-12" />
          <h1 className="text-2xl font-bold">{t("lp_start_title")}</h1>
          <p className="text-muted-foreground">{t("lp_start_body")}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => navigate("/")}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("lp_start_back")}</Button>
            <Button onClick={() => navigate("/overview")}>{t("lp_start_skip")} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" /></Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
