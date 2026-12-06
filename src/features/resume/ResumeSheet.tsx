import { useState } from "react";
import { setUi } from "@/core/progress/actions.ts";
import { decodeResumeCode, resolveResumeCode } from "@/core/resume/code.ts";
import { continueTarget } from "@/core/resume/continue.ts";
import { applyResume, type MissableAnswer, planResume, type ResumePlan } from "@/core/resume/plan.ts";
import { useProgress, useProgressStore } from "@/hooks/ProgressStoreContext.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import type { Checkpoint, Guide } from "@/types/guide.schema.ts";
import type { ProgressData } from "@/types/progress.schema.ts";
import { Button } from "@/ui/Button.tsx";
import { Sheet } from "@/ui/Sheet.tsx";
import { CheckpointPicker } from "./CheckpointPicker.tsx";
import { MissablesReview } from "./MissablesReview.tsx";

type Props = {
  open: boolean;
  initialMode: "welcome" | "pick";
  initialCode?: string | undefined;
  onClose: () => void;
};

type StepState =
  | { step: "welcome" }
  | { step: "pick"; outOfDate: boolean }
  | { step: "review"; plan: ResumePlan; unknownIds: string[] };

function resolveInitialStep(
  guide: Guide,
  data: ProgressData,
  initialMode: "welcome" | "pick",
  initialCode?: string,
): StepState {
  if (initialCode) {
    const decoded = decodeResumeCode(initialCode);
    const resolved = decoded ? resolveResumeCode(guide, decoded) : null;
    if (resolved?.ok) {
      return {
        step: "review",
        plan: planResume(guide, data, resolved.checkpoint, resolved.extraCardIds),
        unknownIds: resolved.unknownIds,
      };
    }
    return { step: "pick", outOfDate: true };
  }
  return initialMode === "welcome" ? { step: "welcome" } : { step: "pick", outOfDate: false };
}

export function ResumeSheet({ open, initialMode, initialCode, onClose }: Props) {
  const store = useProgressStore();
  const data = useProgress((s) => s.data);

  const dismiss = () => {
    if (!store.getSnapshot().data.ui.onboarded) {
      store.update((d) => setUi(d, { onboarded: true }));
    }
    onClose();
  };

  return (
    <Sheet open={open} onClose={dismiss} labelledBy="resume-sheet-title">
      {open && (
        <ResumeSheetBody
          key={`${initialMode}:${initialCode ?? ""}`}
          guide={store.guide}
          data={data}
          initialMode={initialMode}
          initialCode={initialCode}
          onDismiss={dismiss}
          onApply={(plan, answers) => {
            store.update((d) => {
              const next = applyResume(store.guide, d, plan, answers);
              const target = continueTarget(store.guide, next);
              return setUi(next, {
                onboarded: true,
                ...(target ? { activeSection: target.section.id } : {}),
              });
            });
            onClose();
          }}
        />
      )}
    </Sheet>
  );
}

function ResumeSheetBody({
  guide,
  data,
  initialMode,
  initialCode,
  onDismiss,
  onApply,
}: {
  guide: Guide;
  data: ProgressData;
  initialMode: "welcome" | "pick";
  initialCode?: string | undefined;
  onDismiss: () => void;
  onApply: (plan: ResumePlan, answers: Readonly<Record<string, MissableAnswer>>) => void;
}) {
  const { t } = useLocale();
  const [state, setState] = useState<StepState>(() => resolveInitialStep(guide, data, initialMode, initialCode));
  const [answers, setAnswers] = useState<Record<string, MissableAnswer>>({});

  const pickCheckpoint = (checkpoint: Checkpoint) => {
    setAnswers({});
    setState({ step: "review", plan: planResume(guide, data, checkpoint), unknownIds: [] });
  };

  return (
    <div className="p-5" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
      {state.step === "welcome" && (
        <div className="space-y-4">
          <div>
            <h2 id="resume-sheet-title" className="text-lg font-bold">
              {t.resume.welcomeTitle}
            </h2>
            <p className="mt-1 text-sm text-gray-400">{t.resume.welcomeBody}</p>
          </div>
          <div className="grid gap-2">
            <Button variant="primary" onClick={() => setState({ step: "pick", outOfDate: false })}>
              {t.resume.alreadyPlaying}
            </Button>
            <Button variant="secondary" onClick={onDismiss}>
              {t.resume.startFresh}
            </Button>
          </div>
        </div>
      )}

      {state.step === "pick" && (
        <CheckpointPicker
          checkpoints={guide.checkpoints}
          outOfDate={state.outOfDate}
          onSelect={pickCheckpoint}
          onSkip={onDismiss}
        />
      )}

      {state.step === "review" && (
        <MissablesReview
          plan={state.plan}
          unknownIds={state.unknownIds}
          answers={answers}
          onAnswer={(cardId, answer) => setAnswers((prev) => ({ ...prev, [cardId]: answer }))}
          onBack={() => setState({ step: "pick", outOfDate: false })}
          onConfirm={() => onApply(state.plan, answers)}
        />
      )}
    </div>
  );
}
