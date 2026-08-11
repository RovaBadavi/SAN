import * as React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { repairWorkspaceData } from "@/services/storageService";

type Props = {
  children: React.ReactNode;
  startupError?: Error | null;
};

type State = {
  error: Error | null;
  repairing: boolean;
  repairFailed: boolean;
};

export default class AppErrorBoundary extends React.Component<Props, State> {
  state: State = {
    error: this.props.startupError ?? null,
    repairing: false,
    repairFailed: false,
  };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Smart Audit Navigator render error", error, info);
  }

  private repairWorkspace = () => {
    this.setState({ repairing: true, repairFailed: false });
    try {
      repairWorkspaceData();
      window.location.hash = "#/dashboard";
      window.location.reload();
    } catch (error) {
      console.error("Unable to repair the local workspace", error);
      this.setState({ repairing: false, repairFailed: true });
    }
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-12">
        <section className="w-full max-w-xl rounded-2xl border bg-card p-6 shadow-soft sm:p-8" role="alert">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <h1 className="mt-5 text-xl font-semibold tracking-tight">Workspace data needs a compatibility refresh</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Saved records from an earlier Smart Audit Navigator build can be normalized in place. The repair keeps assessment, workshop, transcript, and configuration records, then reloads the dashboard.
          </p>
          <button
            type="button"
            onClick={this.repairWorkspace}
            disabled={this.state.repairing}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${this.state.repairing ? "animate-spin" : ""}`} />
            {this.state.repairing ? "Repairing…" : "Repair and reload"}
          </button>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            No Smart Audit Navigator records are deleted by this repair. Unreadable raw values are preserved under the local recovery-backup key before a compatible fallback is used.
          </p>
          {this.state.repairFailed ? (
            <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-5 text-destructive">
              The automatic repair could not finish. Open the browser console for the technical error, or start the app once on another port to confirm the application bundle itself is healthy.
            </p>
          ) : null}
        </section>
      </main>
    );
  }
}
