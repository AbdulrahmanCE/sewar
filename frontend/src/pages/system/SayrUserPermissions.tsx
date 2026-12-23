import { Card, CardContent, Pill } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";
import { useConfig } from "@/hooks/useConfig";
import { loc } from "@/lib/format";
import { MEMBERS } from "@/pages/system/SystemMembers";

/**
 * Sayr Studio → User permissions. The roles defined in Sayr Studio and who holds each one.
 * Opened from a project's Settings → Access ("Manage roles ↗"). Read-only overview — assigning
 * a role to a person is done per member in Members.
 */
export default function SayrUserPermissions() {
  const { language } = useApp();
  const config = useConfig();
  const isAr = language === "ar";
  if (!config) return null;

  const peopleFor = (label: string) =>
    MEMBERS.filter((m) => m.role === label || m.role.startsWith(label)).map((m) => m.name);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:p-6">
      <div>
        <h1 className="text-xl font-bold">{isAr ? "صلاحيات المستخدمين" : "User permissions"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{isAr ? "الأدوار المعرّفة في سَيْر ستوديو ومن يحملها." : "The roles defined in Sayr Studio and who holds each one."}</p>
      </div>
      <Card><CardContent className="p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-xs text-muted-foreground">
            <th className="px-4 py-2 text-start font-medium">{isAr ? "الدور" : "Role"}</th>
            <th className="px-4 py-2 text-start font-medium">{isAr ? "الأشخاص" : "People"}</th>
          </tr></thead>
          <tbody>
            {config.sayr_studio_roles.map((r) => {
              const people = peopleFor(r.name.en);
              return (
                <tr key={r.key} className="border-b border-border/60 last:border-0 align-top">
                  <td className="px-4 py-3 font-medium">{loc(r.name, language)}</td>
                  <td className="px-4 py-3">
                    {people.length ? (
                      <div className="flex flex-wrap gap-1.5">{people.map((p) => <Pill key={p} className="bg-primary/10 text-primary">{p}</Pill>)}</div>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  );
}
