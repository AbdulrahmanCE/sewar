import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@solvfast/ui";
import { SENAIY } from "@/lib/senaiy";

export default function NotFound() {
  const { t } = useApp();
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-10 text-center">
      <img src={SENAIY.thinking} alt="" className="h-[180px] w-auto object-contain" />
      <div className="text-5xl font-bold text-muted-foreground">404</div>
      <p className="text-sm text-muted-foreground">{t("not_found")}</p>
      <Button variant="secondary" onClick={() => navigate("/overview")}>{t("go_home")}</Button>
    </div>
  );
}
