import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { questionService } from "@/services/question.service";
import { useQuestionDetail } from "../useQuestions";

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

afterEach(() => { jest.restoreAllMocks(); });

it("mở lại bản ghi vừa tải trong danh sách mà không quét từng trang", async () => {
  const { client, wrapper } = setup();
  const read = jest.spyOn(questionService, "getQuestionById").mockRejectedValue(new Error("unexpected"));
  const item = { id: "q1", content: "Câu hỏi" };
  client.setQueryData(["questions", { page: 5 }], { items: [item] });
  const { result } = renderHook(() => useQuestionDetail("q1"), { wrapper });
  await waitFor(() => expect(result.current.data).toEqual(item));
  expect(read).not.toHaveBeenCalled();
});

it("bỏ qua danh sách đã bị vô hiệu hóa và hủy yêu cầu khi rời trang", async () => {
  const { client, wrapper } = setup();
  client.setQueryData(["questions", { page: 1 }], { items: [{ id: "q1" }] });
  await client.invalidateQueries({ queryKey: ["questions"] });
  const read = jest.spyOn(questionService, "getQuestionById").mockImplementation(() => new Promise(() => {}));
  const { unmount } = renderHook(() => useQuestionDetail("q1"), { wrapper });
  await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
  const signal = read.mock.calls[0][1];
  expect(signal?.aborted).toBe(false);
  unmount();
  expect(signal?.aborted).toBe(true);
});
