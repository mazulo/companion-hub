import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/ui/Button.tsx";
import { Card } from "@/ui/Card.tsx";
import { AlertIcon } from "@/ui/icons.tsx";

type Props = {
  title: string;
  message: string;
  actionLabel: string;
  onReset: () => void;
  children: ReactNode;
};

type State = { hasError: boolean };

/** Catches render errors inside screens and offers a safe return to the game list. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Fallback UI handles recovery.
  }

  private readonly reset = () => {
    this.setState({ hasError: false });
    this.props.onReset();
  };

  override render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl items-center px-4 py-10">
        <Card as="section" tone="missableTint" className="w-full p-6 text-center">
          <AlertIcon className="mx-auto mb-3 size-8 text-missable" />
          <h1 className="text-lg font-bold text-missable">{this.props.title}</h1>
          <p className="mt-2 text-sm text-gray-300">{this.props.message}</p>
          <Button variant="secondary" className="mt-5 text-accent" onClick={this.reset}>
            {this.props.actionLabel}
          </Button>
        </Card>
      </main>
    );
  }
}
