import { Card, CardContent, Button } from "@solvfast/ui";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";

/**
 * My Work (§9.4) — the client's own surface inside SystemShell (no PageHeader; the Rihlat header is the shell's).
 * This is the client's side, not Sewar: a plain task list, no coins/builder controls. Mock tasks are inline (no
 * get_my_work reader exists in the contract).
 */
export default function MyWork() {
  const { t, direction } = useApp();
  const navigate = useNavigate();
  const Back = direction === "rtl" ? ArrowRight : ArrowLeft;

  const tasks = [
    { id: "t1", title: t("sys_task1_title"), meta: t("sys_task1_meta") },
    { id: "t2", title: t("sys_task2_title"), meta: t("sys_task2_meta") },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl p-4 md:p-6 space-y-6">
      <button
        type="button"
        onClick={() => navigate("/system/")}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <Back className="h-4 w-4" /> {t("sys_my_work")}
      </button>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{t("sys_my_work")}</h1>
        <p className="text-sm text-muted-foreground">{t("sys_my_work_desc")}</p>
      </div>

      <div className="space-y-3">
        {tasks.map((task) => (
          <Card key={task.id}>
            <CardContent className="flex items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <h2 className="truncate font-semibold">{task.title}</h2>
                <p className="text-sm text-muted-foreground">{task.meta}</p>
              </div>
              <Button variant="secondary" size="sm">{t("sys_task_open")}</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
