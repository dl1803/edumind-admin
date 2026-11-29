import { QuestionFormValues } from "@/lib/validations/question.schema";
import { OPTION_KEYS, Question, QuestionPayload, createEmptyOptions } from "@/types/question.types";

export function questionToFormValues(question: Question): QuestionFormValues {
  const isChoice = question.type === "single_choice" || question.type === "multiple_choice";
  const correctAnswer = question.correctAnswer;

  return {
    type: question.type,
    content: question.content,
    options: isChoice
      ? OPTION_KEYS.map((key) => ({
          key,
          content: question.options.find((option) => option.key === key)?.content ?? "",
        }))
      : createEmptyOptions(),
    correctKeys: Array.isArray(correctAnswer) ? correctAnswer : correctAnswer ? [correctAnswer] : [],
    explanation: question.explanation ?? "",
    difficulty: question.difficulty,
    lessonId: question.lessonId ?? "",
    courseId: question.courseId ?? "",
    gradingGuide: question.gradingGuide ?? "",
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
    return { ...base, options: choiceOptions, correctAnswer: values.correctKeys[0], gradingGuide: null };
  }
  if (values.type === "multiple_choice") {
    return {
      ...base,
      options: choiceOptions,
      correctAnswer: OPTION_KEYS.filter((key) => values.correctKeys.includes(key)),
      gradingGuide: null,
    };
  }
  if (values.type === "true_false") {
    return { ...base, options: [], correctAnswer: values.correctKeys[0], gradingGuide: null };
  }
  return { ...base, options: [], correctAnswer: null, gradingGuide: values.gradingGuide };
}
