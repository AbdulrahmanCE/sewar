import { Component, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { isChunkError, reloadOnceForChunk } from "@/lib/chunkReload";
import { SENAIY } from "@/lib/senaiy";

/**
 * Page-level error boundary — a render error in one page shows an inline error state instead of blanking the
 * whole SPA (ui-system §19: explicit error states). Wraps each layout's <Outlet>. Reset on retry.
 */
interface State { error: Error | null; reloading: boolean }
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null, reloading: false };
  static getDerivedStateFromError(error: Error): State { return { error, reloading: isChunkError(error) }; }
  componentDidCatch(error: Error) {
    // A lazy chunk failed to load (stale build) — reload once instead of showing an error (B8 §0).
    if (isChunkError(error)) {
      if (reloadOnceForChunk()) return;              // reloading now → keep the spinner
      this.setState({ reloading: false });            // guard blocked a loop → fall through to the error screen
    }
    console.error("Sewar page error:", error);
  }
  render() {
    if (this.state.reloading) {
      return <div className="grid min-h-[50vh] place-items-center p-6 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
    }
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-[50vh] place-items-center p-6">
        <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center sf-glass">
          <img src={SENAIY.thinking} alt="" className="mx-auto mb-3 h-[180px] w-auto object-contain" />
          <h2 className="mb-1 text-lg font-semibold">Something went wrong</h2>
          <p className="mb-3 text-sm text-muted-foreground">This page hit an unexpected error. You can retry or go back.</p>
          {this.state.error.message && (
            <pre className="mb-4 max-h-32 overflow-auto rounded-lg bg-muted p-2 text-start text-[11px] text-muted-foreground">{this.state.error.message}</pre>
          )}
          <button
            onClick={() => this.setState({ error: null, reloading: false })}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
}
