import { useState } from "react";
import { Card, CardContent, Button, Pill } from "@solvfast/ui";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";

/** Members in Sayr Studio on the client's system (S1 §2.6 / U1 §2.3) — the 12 users: name, email, role, status. */
export const MEMBERS = [
  { name: "Zeina Mohamed", email: "zeina@rihlat.sa", role: "System Manager" },
  { name: "Nora Al-Harbi", email: "nora@rihlat.sa", role: "Customer Service Lead" },
  { name: "Fahad Al-Qahtani", email: "fahad@rihlat.sa", role: "Sales Manager" },
  { name: "Sara Al-Otaibi", email: "sara@rihlat.sa", role: "Operations" },
  { name: "Ahmad Al-Rashid", email: "ahmad@rihlat.sa", role: "Finance" },
  { name: "Layla Hassan", email: "layla@rihlat.sa", role: "Marketing" },
  { name: "Omar Khaled", email: "omar@rihlat.sa", role: "Customer Service" },
  { name: "Maha Saad", email: "maha@rihlat.sa", role: "Customer Service" },
  { name: "Yousef Ali", email: "yousef@rihlat.sa", role: "Sales" },
  { name: "Reem Nasser", email: "reem@rihlat.sa", role: "Sales" },
  { name: "Khalid Aziz", email: "khalid@rihlat.sa", role: "Support" },
  { name: "Dana Faris", email: "dana@rihlat.sa", role: "Content" },
];

export default function SystemMembers() {
  const { t, language } = useApp();
  const isAr = language === "ar";
  const [inactive, setInactive] = useState<Set<string>>(new Set());
  const activeCount = MEMBERS.length - inactive.size;

  return (
    <div className="mx-auto w-full max-w-4xl p-4 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{isAr ? "الأعضاء" : "Members"}</h1>
        <span className="text-sm text-muted-foreground">{isAr ? `${activeCount} من ${MEMBERS.length} نشط` : `${activeCount} of ${MEMBERS.length} active`}</span>
      </div>
      <Card><CardContent className="p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-xs text-muted-foreground">
            <th className="px-4 py-2 text-start font-medium">{isAr ? "الاسم" : "Name"}</th>
            <th className="px-4 py-2 text-start font-medium">{isAr ? "البريد" : "Email"}</th>
            <th className="px-4 py-2 text-start font-medium">{isAr ? "الدور" : "Role"}</th>
            <th className="px-4 py-2 text-start font-medium">{isAr ? "الحالة" : "Status"}</th>
            <th className="px-4 py-2" />
          </tr></thead>
          <tbody>
            {MEMBERS.map((m) => {
              const off = inactive.has(m.name);
              return (
                <tr key={m.name} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-2.5 font-medium">{m.name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{m.email}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{m.role}</td>
                  <td className="px-4 py-2.5"><Pill className={off ? "bg-muted text-muted-foreground" : "bg-success/15 text-success"}>{off ? (isAr ? "غير نشط" : "Inactive") : (isAr ? "نشط" : "Active")}</Pill></td>
                  <td className="px-4 py-2.5 text-end">
                    <Button variant="ghost" size="sm" onClick={() => { setInactive((s) => { const n = new Set(s); if (off) n.delete(m.name); else n.add(m.name); return n; }); toast.success(off ? (isAr ? "أُعيد التفعيل" : "Reactivated") : (isAr ? "تم التعطيل" : "Deactivated")); }}>
                      {off ? (isAr ? "تفعيل" : "Reactivate") : (isAr ? "تعطيل" : "Deactivate")}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent></Card>
      <p className="text-xs text-muted-foreground">{t("cp_hours_not_refunded")}</p>
    </div>
  );
}
