import { NoAccessView } from "@/components/rbac/NoAccessView";

export default function Unauthorized() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <NoAccessView />
    </div>
  );
}
