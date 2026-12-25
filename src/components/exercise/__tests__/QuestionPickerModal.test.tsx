import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QuestionPickerModal } from "../QuestionPickerModal";
import { ExerciseForm } from "../ExerciseForm";
import { createDefaultExerciseFormValues, formValuesToPayload } from "@/lib/exercise";
import { exerciseService } from "@/services/exercise.service";
import { apiClient } from "@/services/api-client";
import { EXAM_TYPES, getAllowedQuestionTypes } from "@/types/exercise.types";
import { QUESTION_TYPES } from "@/types/question.types";
import type { ExerciseFormValues } from "@/lib/validations/exercise.schema";

jest.mock("@/services/api-client", () => ({ apiClient: { post: jest.fn(), put: jest.fn() } }));
jest.mock("@/hooks/useCourses", () => ({ useCourseDetail: () => ({ data: undefined }) }));
jest.mock("@/hooks/useQuestions", () => ({
  useQuestions: () => ({ data: { items: questions, totalPages: 1 } }),
}));
jest.mock("@/hooks/useLessonOptions", () => ({
  useLessonOptions: () => ({
    courseOptions: [{ label: "Python", value: "c1" }],
    lessonOptions: [{ label: "Danh sách", value: "l1" }],
  }),
}));
jest.mock("next/dynamic", () => () => jest.requireActual("../SelectedQuestionList").SelectedQuestionList);

const questions = QUESTION_TYPES.map((type, i) => ({
  id: "q" + i,
  content: "Câu hỏi số " + i,
  difficulty: "medium" as const,
  type,
  lessonTitle: "Danh sách",
}));
const button = (name: string) => screen.getByRole("button", { name });
const box = (index: number) => screen.getByRole("checkbox", { name: "Chọn câu hỏi: " + questions[index].content });
const initial = {
  ...createDefaultExerciseFormValues(),
  title: "Kiểm tra kiến thức Python",
  courseId: "c1",
  lessonId: "l1",
  questions: [questions[2], questions[0]],
};

beforeEach(() => { jest.clearAllMocks(); });

it("khóa đúng câu đã thêm, đa lựa chọn và tự luận trong quiz giữa video", () => {
  const onConfirm = jest.fn();
  const onClose = jest.fn();
  render(<QuestionPickerModal open selectedIds={["q0"]} allowedTypes={getAllowedQuestionTypes("in_video_quiz")}
    onClose={onClose} onConfirm={onConfirm} />);
  expect(box(0)).toBeDisabled();
  expect(box(0)).toBeChecked();
  expect(screen.getByText("Đã thêm vào bài tập")).toBeVisible();
  expect(screen.getAllByText(/Không tương thích/)).toHaveLength(2);
  expect(box(1)).toBeDisabled();
  expect(box(3)).toBeDisabled();
  expect(button("Thêm vào bài tập")).toBeDisabled();
  fireEvent.click(box(2));
  fireEvent.click(button("Thêm vào bài tập"));
  expect(onConfirm).toHaveBeenCalledWith([expect.objectContaining({ id: "q2" })]);
});

it("hủy bỏ lựa chọn tạm, thêm theo thứ tự chọn rồi chặn lưu khi đổi sang quiz giữa video", async () => {
  const submit = jest.fn();
  render(<ExerciseForm formId="exam" initialValues={initial} onSubmit={submit} />);
  const open = button("Chọn câu hỏi từ Ngân hàng");
  fireEvent.click(open);
  fireEvent.click(box(3));
  fireEvent.click(button("Hủy bỏ"));
  expect(screen.queryByText(questions[3].content)).toBeNull();
  fireEvent.click(open);
  expect(box(3)).not.toBeChecked();
  fireEvent.click(box(3));
  fireEvent.click(box(1));
  fireEvent.click(button("Thêm vào bài tập"));
  expect(screen.getAllByText(/^Câu hỏi số/).map(el => el.textContent)).toEqual(
    [2, 0, 3, 1].map(i => questions[i].content)
  );
  fireEvent.click(button("Giữa video"));
  expect(screen.queryByRole("dialog")).toBeNull();
  const trigger = screen.getByLabelText(/Mốc thời gian/);
  fireEvent.change(trigger, { target: { value: "04:35" } });
  fireEvent.submit(trigger.closest("form")!);
  expect(await screen.findByText(/Quiz giữa video chỉ hỗ trợ/)).toBeVisible();
  expect(submit).not.toHaveBeenCalled();
  fireEvent.click(button("Gỡ câu hỏi 4 khỏi bài tập"));
  fireEvent.click(button("Gỡ câu hỏi 3 khỏi bài tập"));
  fireEvent.submit(trigger.closest("form")!);
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(submit.mock.calls[0][0].questions.map((q: { id: string }) => q.id)).toEqual(["q2", "q0"]);
});

it.each(EXAM_TYPES)("bảo toàn liên kết, đơn vị và thứ tự khi tạo và sửa %s", async (examType) => {
  const submit = jest.fn();
  const { container } = render(
    <ExerciseForm formId="exam" initialValues={{ ...initial, durationMinutes: 15 }} onSubmit={submit} />
  );
  const form = container.querySelector("form")!;
  if (examType === "in_video_quiz") {
    fireEvent.click(button("Giữa video"));
    fireEvent.change(within(form).getByLabelText(/Mốc thời gian/), { target: { value: "04:35" } });
  } else if (examType === "end_course_exam") {
    fireEvent.click(button("Cuối khóa học"));
    expect(within(form).queryByTitle("Bài giảng")).toBeNull();
  }
  fireEvent.submit(form);
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  const values: ExerciseFormValues = submit.mock.calls[0][0];
  const payload = formValuesToPayload(values);
  const expected = {
    title: initial.title, exam_type: examType, course_id: "c1",
    lesson_id: examType === "end_course_exam" ? null : "l1",
    trigger_timestamp: examType === "in_video_quiz" ? 275 : null,
    time_limit: 15, passing_score: 80, max_attempts: 0, question_ids: ["q2", "q0"],
  };
  const receipt = { id: "ex/1", title: initial.title };
  jest.mocked(apiClient.post).mockResolvedValueOnce({ data: receipt });
  jest.mocked(apiClient.put).mockResolvedValueOnce({ data: receipt });
  await expect(exerciseService.createExercise(payload)).resolves.toEqual(receipt);
  await expect(exerciseService.updateExercise("ex/1", payload)).resolves.toEqual(receipt);
  expect(apiClient.post).toHaveBeenCalledWith("/admin/exams", expected);
  expect(apiClient.put).toHaveBeenCalledWith("/admin/exams/ex%2F1", expected);
});
