import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QuestionFormScreen } from "../QuestionFormScreen";
import { QUESTION_TYPES, QUESTION_TYPE_LABELS } from "@/types/question.types";

const save = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/hooks/useQuestions", () => ({
  useSaveQuestion: () => ({ save, isPending: false }),
}));
jest.mock("@/hooks/useLessonOptions", () => ({
  useLessonOptions: () => ({
    courseOptions: [{ label: "Python", value: "c1" }],
    lessonOptions: [{ label: "Kiểu dữ liệu", value: "l1" }],
  }),
}));

const button = (name: string) => screen.getByRole("button", { name });
const change = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });
const choose = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));

beforeEach(() => { save.mockReset(); });

it("chỉ hỏi khi có đáp án và giữ phần soạn thảo khi hủy đổi loại", () => {
  render(<QuestionFormScreen />);
  change(screen.getByLabelText("Nội dung câu hỏi"), "Đâu là một danh sách?");
  choose("Đa lựa chọn");
  expect(screen.queryByRole("dialog")).toBeNull();
  change(screen.getByLabelText("Nội dung phương án A"), "list()");
  choose("Tự luận");
  const dialog = screen.getByRole("dialog", { name: "Đổi loại câu hỏi" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Quay lại" }));
  expect(screen.getByLabelText("Nội dung phương án A")).toHaveValue("list()");
  choose("Tự luận");
  fireEvent.click(button("Đổi loại"));
  expect(screen.getByLabelText("Nội dung câu hỏi lý thuyết")).toHaveValue("Đâu là một danh sách?");
  choose("Đơn lựa chọn");
  expect(screen.getByLabelText("Nội dung phương án A")).toHaveValue("");
  fireEvent.click(button("Hủy bỏ"));
  expect(screen.getByRole("dialog", { name: "Thay đổi chưa được lưu" })).toBeVisible();
  expect(save).not.toHaveBeenCalled();
});

it.each(QUESTION_TYPES)("xem trước %s dùng draft, trả focus và không lưu", (type) => {
  render(<QuestionFormScreen />);
  choose(QUESTION_TYPE_LABELS[type]);
  const content = screen.getByRole("textbox", { name: /Nội dung câu hỏi|Mệnh đề/ });
  const text = "Giá trị nào có kiểu số nguyên?";
  change(content, text);
  if (type.endsWith("_choice")) change(screen.getByLabelText("Nội dung phương án A"), "123");
  const preview = button("Xem trước");
  preview.focus();
  fireEvent.click(preview);
  const body = within(screen.getByRole("dialog", { name: "Xem trước câu hỏi" }));
  expect(body.getByText(text)).toBeVisible();
  if (type === "essay") expect(body.getByRole("textbox")).toBeDisabled();
  else if (type === "true_false") expect(body.getByRole("radio", { name: "Sai" })).toBeDisabled();
  else {
    expect(body.getByText("123")).toBeVisible();
    expect(body.getAllByRole(type === "multiple_choice" ? "checkbox" : "radio")).toHaveLength(4);
  }
  fireEvent.keyDown(window, { key: "Escape" });
  expect(preview).toHaveFocus();
  expect(content).toHaveValue(text);
  expect(save).not.toHaveBeenCalled();
});

it("bỏ liên kết bài cũ khi đổi khóa và giữ draft khi lưu lỗi", async () => {
  save.mockRejectedValueOnce(new Error("offline"));
  render(<QuestionFormScreen />);
  choose("Đúng / Sai");
  const statement = screen.getByLabelText("Mệnh đề khẳng định");
  change(statement, "Một chuỗi Python có thể thay đổi tại chỗ.");
  choose("Đáp án đúng: Sai");
  fireEvent.click(button("Khó"));
  const course = screen.getByTitle("Khóa học");
  change(course, "c1");
  const lesson = screen.getByTitle("Bài giảng liên quan");
  change(lesson, "l1");
  change(course, "");
  expect(lesson).toBeDisabled();
  expect(lesson).toHaveValue("");
  fireEvent.click(button("Lưu câu hỏi"));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({
    type: "true_false", correctAnswer: "FALSE", difficulty: "hard", lessonId: null, courseId: null,
  }));
  expect(statement).toHaveValue("Một chuỗi Python có thể thay đổi tại chỗ.");
});
