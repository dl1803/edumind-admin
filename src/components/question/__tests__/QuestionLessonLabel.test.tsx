import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { formValuesToPayload } from "@/lib/exercise";
import { exerciseFormSchema } from "@/lib/validations/exercise.schema";
import { courseService } from "@/services/course.service";
import { QuestionLessonLabel } from "../QuestionLessonLabel";

jest.mock("@/services/course.service", () => ({
  courseService: { getCourseById: jest.fn() },
}));

const linked = { courseId: "course-1", lessonId: "lesson-2", lessonTitle: null };
const getCourse = courseService.getCourseById as jest.Mock;

function renderLabels(children: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
  return client;
}

beforeEach(() => {
  getCourse.mockReset();
});

it("tra đúng bài theo ID qua các chương và dùng chung một lần tải khóa học", async () => {
  getCourse.mockResolvedValue({
    chapters: [
      { lessons: [{ id: "lesson-1", title: "Bài khác" }] },
      { lessons: [{ id: "lesson-2", title: "Bài tập nhập môn" }] },
    ],
  });
  renderLabels(
    <>
      <QuestionLessonLabel question={linked} />
      <QuestionLessonLabel question={linked} />
    </>
  );
  expect(screen.queryByText("Không gắn bài giảng")).not.toBeInTheDocument();
  expect(await screen.findAllByText("Bài tập nhập môn")).toHaveLength(2);
  expect(getCourse).toHaveBeenCalledWith("course-1");
  expect(getCourse).toHaveBeenCalledTimes(1);
});

it("giữ tên có sẵn, phân biệt thiếu mã khóa học với câu hỏi chưa liên kết", () => {
  renderLabels(
    <>
      <QuestionLessonLabel question={{ ...linked, lessonTitle: "Bài mẫu" }} />
      <QuestionLessonLabel question={{ ...linked, courseId: null }} />
      <QuestionLessonLabel question={{ ...linked, lessonId: null }} />
      <QuestionLessonLabel question={{ lessonId: null }} emptyLabel="—" />
    </>
  );
  for (const label of ["Bài mẫu", "Đã gắn bài giảng", "Không gắn bài giảng", "—"]) {
    expect(screen.getByText(label)).toBeInTheDocument();
  }
  expect(getCourse).not.toHaveBeenCalled();
});

it.each(["không tìm thấy bài", "lỗi tải khóa học"])("giữ trạng thái liên kết khi %s", async (reason) => {
  if (reason === "lỗi tải khóa học") getCourse.mockRejectedValue(new Error("offline"));
  else getCourse.mockResolvedValue({ chapters: [{ lessons: [{ id: "other", title: "Bài khác" }] }] });
  const client = renderLabels(<QuestionLessonLabel question={linked} />);
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(screen.getByText("Đã gắn bài giảng")).toBeInTheDocument();
});

it("giữ liên kết của câu đã chọn trong form và chỉ gửi ID câu hỏi khi tạo đề", () => {
  const values = exerciseFormSchema.parse({
    title: "Bài kiểm tra",
    examType: "end_lesson_exam",
    courseId: "course-1",
    lessonId: "lesson-1",
    triggerTimestamp: "",
    durationMinutes: 0,
    passingScore: 60,
    maxAttempts: 3,
    questions: [
      { ...linked, id: "q1", type: "true_false", difficulty: "easy", content: "Đúng hay sai?" },
    ],
  });
  expect(values.questions[0]).toMatchObject(linked);
  const payload = formValuesToPayload(values);
  expect(payload.questionIds).toEqual(["q1"]);
  expect(payload.lessonId).toBe("lesson-1");
  expect(payload).not.toHaveProperty("questions");
});
