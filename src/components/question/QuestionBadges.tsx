import { CheckCircle, CheckSquare, Circle, ListChecks, TextAlignLeft, ToggleLeft, WarningCircle } from "@phosphor-icons/react";
import { ListBadge } from "@/components/ui/Badge";
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, type Difficulty, type QuestionType } from "@/types/question.types";

const typeIcons = {
  single_choice: Circle,
  multiple_choice: CheckSquare,
  true_false: ToggleLeft,
  essay: TextAlignLeft,
};

const levels = {
  easy: { icon: CheckCircle, color: "bg-green-100 text-green-700" },
  medium: { icon: ListChecks, color: "bg-yellow-100 text-yellow-800" },
  hard: { icon: WarningCircle, color: "bg-red-100 text-red-700" },
};

const badge = "inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium leading-4 whitespace-nowrap";

export function QuestionTypeBadge({ type, showIcon = true }: { type: QuestionType; showIcon?: boolean }) {
  if (!showIcon) return <ListBadge>{QUESTION_TYPE_LABELS[type]}</ListBadge>;
  const Icon = typeIcons[type];
  return (
    <span className={`${badge} bg-neutral-100 text-neutral-700`}>
      <Icon size={14} aria-hidden="true" />
      {QUESTION_TYPE_LABELS[type]}
    </span>
  );
}

export function DifficultyBadge({ difficulty, showIcon = true }: { difficulty: Difficulty; showIcon?: boolean }) {
  if (!showIcon) {
    return <ListBadge tone={difficulty === "easy" ? "success" : difficulty === "medium" ? "warning" : "error"}>{DIFFICULTY_LABELS[difficulty]}</ListBadge>;
  }
  const { icon: Icon, color } = levels[difficulty];
  return (
    <span className={`${badge} ${color}`}>
      <Icon size={14} aria-hidden="true" />
      {DIFFICULTY_LABELS[difficulty]}
    </span>
  );
}
