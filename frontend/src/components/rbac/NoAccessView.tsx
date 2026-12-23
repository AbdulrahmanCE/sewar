import { ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@solvfast/ui";

export function NoAccessView() {
  const { t } = useApp();
  const navigate = useNavigate();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h2 className="text-lg font-semibold">{t("unauthorized")}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{t("unauthorized_desc")}</p>
      <Button variant="secondary" onClick={() => navigate("/overview")}>{t("go_home")}</Button>
    </div>
  );
}
