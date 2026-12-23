import { Suspense } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Pill, Avatar, AvatarFallback, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@solvfast/ui";
import { Languages, Sun, Moon, CreditCard, User as UserIcon, Bell, ShieldCheck, LogOut } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { initials } from "@/lib/utils";
import { PageSkeleton } from "@/components/layouts/PageSkeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";

/**
 * "Your system" shell (brief §1.2 / §9.4) — the client's own side at /system/*. Its own header shows Rihlat's
 * brand + the rihlat.solvfast.com address chip, and end-side language/theme toggles + the HA avatar; NO Sewar
 * sidebar, coins or builder controls. Opened in a new tab.
 */
export function SystemShell() {
  const { language, theme, toggleLanguage, toggleTheme } = useApp();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAr = language === "ar";
  return (
    <div className="sf-app flex min-h-dvh w-full flex-col bg-background text-foreground" dir={isAr ? "rtl" : "ltr"}>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-card/70 px-4 backdrop-blur-xl sf-glass">
        <button onClick={() => navigate("/system/")} className="flex items-center gap-2 font-semibold text-foreground">
          {/* Rihlat brand placeholder (logo file absent — build report). Solid accent, NOT the brand gradient (§2.4). */}
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">R</span>
          {isAr ? "رحلات" : "Rihlat Travel"}
        </button>
        <Pill className="bg-muted text-muted-foreground font-mono text-xs">rihlat.solvfast.com</Pill>
        <div className="ms-auto flex items-center gap-1">
          <button onClick={toggleLanguage} aria-label="Language" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Languages className="h-[18px] w-[18px]" /></button>
          <button onClick={toggleTheme} aria-label="Theme" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Account"><Avatar className="h-8 w-8"><AvatarFallback>{initials(user?.name)}</AvatarFallback></Avatar></DropdownMenuTrigger>
            <DropdownMenuContent align={isAr ? "start" : "end"}>
              <DropdownMenuItem onClick={() => navigate("/system/settings/profile")}><UserIcon className="h-4 w-4" /> {isAr ? "الملف الشخصي" : "Profile"}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/system/settings/notifications")}><Bell className="h-4 w-4" /> {isAr ? "الإشعارات" : "Notifications"}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/system/settings/security")}><ShieldCheck className="h-4 w-4" /> {isAr ? "الأمان" : "Security"}</DropdownMenuItem>
              {user?.portal && <DropdownMenuItem onClick={() => navigate("/billing/plan")}><CreditCard className="h-4 w-4" /> {isAr ? "الاشتراك والفوترة" : "Subscription and billing"}</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => { logout(); toast.success(isAr ? "تم تسجيل خروجك." : "You're signed out."); navigate("/signin?bye=1"); }} className="text-destructive"><LogOut className="h-4 w-4" /> {isAr ? "تسجيل الخروج" : "Sign out"}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto">
        <ErrorBoundary>
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
      </main>
    </div>
  );
}
