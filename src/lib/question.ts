import { QuestionFormValues } from "@/lib/validations/question.schema";
import { OPTION_KEYS, Question, QuestionPayload, createEmptyOptions } from "@/types/question.types";

function normalizeCorrectKeys(question: Question): string[] {
  const correctAnswer = question.correctAnswer;
  const rawKeys = Array.isArray(correctAnswer) ? correctAnswer : correctAnswer ? [correctAnswer] : [];
  if (question.type !== "true_false") {
    return rawKeys;
  }
  return rawKeys.map((key) => {
    const normalized = key.trim().toUpperCase();
    if (normalized === "A" || normalized === "TRUE") return "TRUE";
    if (normalized === "B" || normalized === "FALSE") return "FALSE";
    return key;
  });
}

export function questionToFormValues(question: Question): QuestionFormValues {
  const isChoice = question.type === "single_choice" || question.type === "multiple_choice";

  return {
    type: question.type,
    content: question.content,
    options: isChoice
      ? OPTION_KEYS.map((key) => ({
          key,
          content: question.options.find((option) => option.key === key)?.content ?? "",
        }))
      : createEmptyOptions(),
    correctKeys: normalizeCorrectKeys(question),
    explanation: question.explanation ?? "",
    difficulty: question.difficulty,
    lessonId: question.lessonId ?? "",
    courseId: question.courseId ?? "",
  };
}

export function formValuesToPayload(values: QuestionFormValues): QuestionPayload {
  const base = {
    type: values.type,
    content: values.content,
    explanation: values.explanation === "" ? null : values.explanation,
    difficulty: values.difficulty,
    lessonId: values.lessonId === "" ? null : values.lessonId,
    courseId: values.courseId === "" ? null : values.courseId,
  };
  const choiceOptions = values.options.map(({ key, content }) => ({ key, content: content.trim() }));

  if (values.type === "single_choice") {
    return { ...base, options: choiceOptions, correctAnswer: values.correctKeys[0] };
  }
  if (values.type === "multiple_choice") {
    return {
      ...base,
      options: choiceOptions,
      correctAnswer: OPTION_KEYS.filter((key) => values.correctKeys.includes(key)),
    };
  }
  if (values.type === "true_false") {
    return { ...base, options: [], correctAnswer: values.correctKeys[0] };
  }
  return { ...base, options: [], correctAnswer: null };
}
