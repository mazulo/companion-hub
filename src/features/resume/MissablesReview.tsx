import type { MissableAnswer, ResumePlan } from "@/core/resume/plan.ts";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { Button } from "@/ui/Button.tsx";
import { Card } from "@/ui/Card.tsx";
import { cn } from "@/ui/cn.ts";
import { AlertIcon } from "@/ui/icons.tsx";

type Props = {
  plan: ResumePlan;
  unknownIds: readonly string[];
  answers: Readonly<Record<string, MissableAnswer>>;
  onAnswer: (cardId: string, answer: MissableAnswer) => void;
  onBack: () => void;
  onConfirm: () => void;
};

export function MissablesReview({ plan, unknownIds, answers, onAnswer, onBack, onConfirm }: Props) {
  const { t } = useLocale();
  const checkedMissables = plan.missables.filter((c) => {
    const answer = answers[c.id] ?? "unsure";
    return answer === "done" || answer === "missed";
  }).length;
  const totalToMark = plan.toMark.length + checkedMissables;

  const choices: Array<{ value: MissableAnswer; label: string }> = [
    { value: "done", label: t.resume.answerDone },
    { value: "missed", label: t.resume.answerMissed },
    { value: "unsure", label: t.resume.answerUnsure },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 id="resume-sheet-title" className="text-lg font-bold">
          {plan.checkpoint.title}
        </h2>
        <p className="mt-1 text-sm text-gray-300">
          {t.resume.willMark(totalToMark)}
          {plan.alreadyDone > 0 && ` ${t.resume.alreadyHave(plan.alreadyDone)}`}
        </p>
      </div>

      {unknownIds.length > 0 && (
        <p className="rounded-xl border border-obsidian-600 bg-obsidian-800 p-3 text-xs text-gray-400">
          {t.resume.unknownItems(unknownIds.length)}
        </p>
      )}

      {plan.missables.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-missable">
            <AlertIcon />
            <span>{t.resume.missablesHeading}</span>
          </div>
          <p className="text-xs text-gray-400">{t.resume.missablesNote}</p>
          <ul className="space-y-2">
            {plan.missables.map((card) => {
              const current = answers[card.id] ?? "unsure";
              return (
                <Card as="li" key={card.id} tone="missableTint" className="space-y-2 p-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-100">{card.title}</p>
                    <p className="text-xs text-gray-400">{card.areaLabel}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {choices.map(({ value, label }) => {
                      const active = current === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onAnswer(card.id, value)}
                          className={cn(
                            "min-h-11 cursor-pointer rounded-lg border px-2 text-xs font-medium transition-colors",
                            active
                              ? "border-accent bg-accent/15 text-accent"
                              : "border-obsidian-600 bg-obsidian-800 text-gray-300 hover:bg-obsidian-700",
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button onClick={onBack}>{t.resume.back}</Button>
        <Button variant="primary" onClick={onConfirm}>
          {plan.missables.length > 0 ? t.resume.applyWithMissables : t.resume.apply}
        </Button>
      </div>
    </div>
  );
}
