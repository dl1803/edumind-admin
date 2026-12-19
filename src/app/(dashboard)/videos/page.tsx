"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  Article,
  CloudArrowUp,
  Cpu,
  FilmStrip,
  MagnifyingGlass,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import { useVideos } from "@/hooks/useVideos";
import { toast } from "@/hooks/useToast";
import { resolveActionErrorMessage } from "@/hooks/usePipelineActions";
import { isVideoMockEnabled, videoService } from "@/services/video.service";
import { formatDateTime } from "@/lib/utils";
import { PipelineStatusText } from "@/components/video/PipelineStatusText";
import { VideoThumbnail } from "@/components/video/VideoThumbnail";
import { VideoActionMenu } from "@/components/video/VideoActionMenu";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { Pagination } from "@/components/ui/Pagination";
import type {
  VideoListParams,
  VideoListSort,
  VideoOverallStatus,
} from "@/types/video.types";

interface ListQuery {
  search: string;
  course: string;
  status: VideoOverallStatus | "";
  sort: VideoListSort;
  page: number;
  pageSize: number;
}

const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_SORT: VideoListSort = "newest";

const STATUS_OPTIONS = [
  { label: "Tất cả trạng thái", value: "" },
  { label: "Hoàn tất", value: "completed" },
  { label: "Đang xử lý", value: "processing" },
  { label: "Đang tải lên", value: "uploading" },
  { label: "Chờ xử lý", value: "uploaded" },
  { label: "Lỗi", value: "failed" },
];

const PAGE_SIZE_OPTIONS = [
  { label: "5", value: "5" },
  { label: "10", value: "10" },
  { label: "20", value: "20" },
  { label: "50", value: "50" },
];

const actionGridClass = "grid grid-cols-[9rem_2.5rem] items-center justify-end gap-2 lg:justify-center";
const actionButtonClass = "inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border bg-white px-2 text-sm font-medium transition-colors focus-visible:outline-primary-700 disabled:cursor-not-allowed disabled:opacity-60";
const progressClass = "border-neutral-300 text-neutral-800 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700";

const ROW_LINK_ACTIONS: Record<
  Exclude<VideoOverallStatus, "failed">,
  {
    label: string;
    getHref: (videoId: string) => string;
    Icon: typeof Article;
    className: string;
  }
> = {
  completed: {
    label: "Duyệt phụ đề",
    getHref: (videoId) => `/videos/transcript?videoId=${encodeURIComponent(videoId)}`,
    Icon: Article,
    className:
      "border-primary-200 text-primary-700 hover:border-primary-300 hover:bg-primary-50",
  },
  processing: {
    label: "Tiến trình",
    getHref: (videoId) => `/videos/pipeline?videoId=${encodeURIComponent(videoId)}`,
    Icon: Cpu,
    className: progressClass,
  },
  uploading: {
    label: "Tiến trình",
    getHref: (videoId) => `/videos/pipeline?videoId=${encodeURIComponent(videoId)}`,
    Icon: Cpu,
    className: progressClass,
  },
  uploaded: {
    label: "Tiến trình",
    getHref: (videoId) => `/videos/pipeline?videoId=${encodeURIComponent(videoId)}`,
    Icon: Cpu,
    className: progressClass,
  },
};

function parseStatus(value: string | null): VideoOverallStatus | "" {
  const matched = STATUS_OPTIONS.find((s) => s.value === value);
  return matched ? (matched.value as VideoOverallStatus | "") : "";
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
}

function VideosContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [openMenuVideoId, setOpenMenuVideoId] = useState<string | null>(null);

  const retryMutation = useMutation({
    mutationFn: (videoId: string) => videoService.retryPipelineStep(videoId),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["pipeline", result.videoId] });
      toast.success(result.message);
    },
    onError: (error) => {
      toast.error(resolveActionErrorMessage(error, "retry"));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  const query: ListQuery = useMemo(
    () => ({
      search: searchParams.get("search") || "",
      course: "",
      status: parseStatus(searchParams.get("status")),
      sort: (searchParams.get("sort") === "oldest" ? "oldest" : DEFAULT_SORT) as VideoListSort,
      page: parsePositiveInt(searchParams.get("page"), 1),
      pageSize: parsePositiveInt(searchParams.get("pageSize"), DEFAULT_PAGE_SIZE),
    }),
    [searchParams]
  );

  const updateQuery = useCallback(
    (patch: Partial<ListQuery>) => {
      const next = { ...query, ...patch };
      const nextParams = new URLSearchParams();
      if (next.search) nextParams.set("search", next.search);
      if (next.status) nextParams.set("status", next.status);
      if (next.sort !== DEFAULT_SORT) nextParams.set("sort", next.sort);
      if (next.page > 1) nextParams.set("page", String(next.page));
      if (next.pageSize !== DEFAULT_PAGE_SIZE) nextParams.set("pageSize", String(next.pageSize));
      const queryString = nextParams.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    },
    [pathname, query, router]
  );

  const localSearch = !isVideoMockEnabled();
  const listParams: VideoListParams = useMemo(
    () => ({
      search: localSearch ? undefined : query.search || undefined,
      status: query.status || undefined,
      sort: query.sort,
      page: query.page,
      limit: query.pageSize,
    }),
    [localSearch, query]
  );

  const { data, isLoading, isError, refetch } = useVideos(listParams);

  const items = useMemo(() => {
    let list = data?.items ?? [];
    if (query.search.trim()) {
      const s = query.search.toLowerCase().trim();
      list = list.filter(
        (it) =>
          (localSearch && it.courseTitle?.toLowerCase().includes(s)) ||
          it.lessonTitle?.toLowerCase().includes(s) ||
          it.videoTitle?.toLowerCase().includes(s) ||
          it.videoId?.toLowerCase().includes(s)
      );
    }
    return list;
  }, [data?.items, localSearch, query.search]);

  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / query.pageSize) || 1;
  const fromIndex = total === 0 ? 0 : (query.page - 1) * query.pageSize + 1;
  const toIndex = Math.min(query.page * query.pageSize, total);
  const isFiltered = Boolean(query.search || query.status);

  return (
    <div className="space-y-4 sm:space-y-6">
      <TopBarContent
        breadcrumb={
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden text-neutral-600 sm:inline">Video &amp; Xử lý AI</span>
            <span className="hidden text-neutral-600 sm:inline">/</span>
            <span className="truncate font-medium text-neutral-900">Kho video bài học</span>
          </div>
        }
      />
      <PageHeader
        title="Kho video bài học"
        description="Theo dõi trạng thái xử lý video và duyệt phụ đề cho từng bài học."
        actions={
          <Link
            href="/videos/upload"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800"
          >
            <CloudArrowUp size={16} weight="bold" />
            <span>Tải video mới</span>
          </Link>
        }
      />

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-error-100 p-4 text-sm text-error-700">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="text-red-600" />
            <span>Không thể tải danh sách video. Vui lòng thử lại.</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-100/70 font-semibold text-xs flex items-center gap-1.5 transition"
          >
            <ArrowClockwise size={14} />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 basis-full sm:max-w-md sm:flex-1">
          <MagnifyingGlass
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600"
          />
          <input
            type="text"
            value={query.search}
            onChange={(e) => updateQuery({ search: e.target.value, page: localSearch ? query.page : 1 })}
            aria-label="Tìm video hoặc bài học"
            placeholder={localSearch ? "Tìm trong trang này" : "Tìm tên video hoặc bài học"}
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-10 text-sm text-neutral-900 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-200"
          />
          {query.search && (
            <button
              type="button"
              onClick={() => updateQuery({ search: "", page: localSearch ? query.page : 1 })}
              className="absolute inset-y-0 right-0 grid w-10 place-items-center text-neutral-600 hover:text-primary-700"
              title="Xóa tìm kiếm"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1 sm:w-56 sm:flex-none">
          <SelectDropdown
            title="Trạng thái video"
            className="!h-10 !rounded-lg !bg-white !text-sm [&_span]:!text-neutral-700"
            dropdownClassName="[&_[role=option]]:text-sm [&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:[overflow-wrap:anywhere]"
            value={query.status}
            placeholder="Tất cả trạng thái"
            options={STATUS_OPTIONS}
            onChange={(val) => updateQuery({ status: parseStatus(val), page: 1 })}
            fullWidth
          />
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={() => updateQuery({ search: "", status: "", page: 1 })}
            className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-primary-700 hover:bg-primary-50"
          >
            <ArrowCounterClockwise size={13} />
            <span>Đặt lại</span>
          </button>
        )}
      </div>

      {localSearch && query.search.trim() && !isLoading && !isError && (
        <p role="status" className="text-sm text-neutral-600">
          Tìm thấy {items.length} video trên trang {query.page}. Tổng số và phân trang bên dưới chưa tính từ khóa.
        </p>
      )}
      {(!isError || items.length > 0) && (
        <div className="rounded-xl border border-neutral-200 bg-white">
          <div className="rounded-t-xl">
            <table className="w-full table-fixed lg:text-center max-lg:block" aria-label="Bảng dữ liệu kho video">
              <thead className="max-lg:sr-only">
                <tr className="border-b border-neutral-200 bg-neutral-50 text-sm text-neutral-700 [&_th]:px-3 [&_th]:py-3 [&_th]:font-semibold">
                  <th scope="col" className="rounded-tl-xl">Video và bài học</th>
                  <th scope="col">Khóa học</th>
                  <th scope="col" className="text-center">Trạng thái</th>
                  <th scope="col" className="text-center">{localSearch ? "Bắt đầu xử lý" : "Ngày tải lên"}</th>
                  <th scope="col" className="w-52 rounded-tr-xl !px-2 xl:w-56">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm text-neutral-800 max-lg:block">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <tr key={`skeleton-${index}`} className="animate-pulse max-lg:block max-lg:[&>td:not(:first-child)]:hidden">
                      <td className="p-4 max-lg:block">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-20 shrink-0 rounded-lg bg-neutral-200 lg:max-xl:h-10 lg:max-xl:w-16" />
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="h-3 w-3/4 rounded bg-neutral-200" />
                            <div className="h-3 w-1/2 rounded bg-neutral-100" />
                          </div>
                        </div>
                      </td>
                      <td className="p-3"><div className="h-3 w-3/4 rounded bg-neutral-200" /></td>
                      <td><div className="mx-auto h-7 w-28 rounded-md bg-neutral-100" /></td>
                      <td><div className="mx-auto h-3 w-20 rounded bg-neutral-200" /></td>
                      <td>
                        <div className={actionGridClass}>
                          <div className="h-10 rounded-lg bg-neutral-100" />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : items.length === 0 ? (
                  <tr className="max-lg:block">
                    <td colSpan={5} className="py-12 text-center max-lg:block">
                      {isFiltered ? (
                        <div className="space-y-3">
                          <p className="text-sm font-semibold text-neutral-700">Không tìm thấy video phù hợp</p>
                          <p className="text-xs text-neutral-600">Thử thay đổi từ khóa hoặc bộ lọc để xem các video khác.</p>
                          <button
                            type="button"
                            onClick={() => updateQuery({ search: "", course: "", status: "", page: 1 })}
                            className="px-4 py-2 rounded-lg text-primary-700 bg-primary-50 hover:bg-primary-100 font-semibold text-xs transition cursor-pointer"
                          >
                            Xóa bộ lọc
                          </button>
                        </div>
                      ) : (
                        <div className="w-[480px] max-w-full mx-auto p-6 text-center flex flex-col items-center">
                          <div className="w-20 h-20 rounded-2xl bg-primary-50 border border-neutral-200 flex items-center justify-center text-primary-700 mb-4 shadow-2xs">
                            <FilmStrip size={36} />
                          </div>
                          <h3 className="text-base font-bold text-neutral-900 mb-2">Chưa có video bài giảng nào</h3>
                          <p className="text-xs text-neutral-600 leading-relaxed max-w-sm mb-6">
                            Hãy tải lên video bài giảng đầu tiên để hệ thống tự động xử lý video, tạo phụ đề và đồng bộ bài học cho Trợ giảng AI.
                          </p>
                          <Link
                            href="/videos/upload"
                            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800"
                          >
                            <CloudArrowUp size={16} weight="bold" />
                            <span>Tải lên video đầu tiên</span>
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  items.map((row, index) => {
                    const isMenuOpen = openMenuVideoId === row.videoId;
                    const isNearBottom = index >= items.length - 2 && items.length > 3;

                    return (
                      <tr
                        key={row.videoId}
                        className={`transition hover:bg-primary-50/50 max-lg:grid max-lg:grid-cols-2 max-lg:items-center max-lg:gap-3 max-lg:p-4 ${isMenuOpen ? "relative z-30 bg-primary-50" : ""}`}
                      >
                        <td className="col-span-2 min-w-0 lg:px-3 lg:py-4">
                          <div className="flex min-w-0 items-center justify-center gap-3 lg:flex-col lg:gap-2">
                            <VideoThumbnail
                              className="lg:max-xl:h-10 lg:max-xl:w-16"
                              src={row.thumbnailUrl}
                              alt={row.videoTitle || row.lessonTitle}
                              durationSec={row.durationSec}
                              status={row.overallStatus}
                            />
                            <div className="min-w-0 max-lg:flex-1 overflow-hidden lg:w-full lg:text-center">
                              <p
                                className="font-medium leading-[22px] text-neutral-900 [overflow-wrap:anywhere] [text-wrap:pretty]"
                                title={row.videoTitle || row.lessonTitle}
                              >
                                {row.videoTitle || row.lessonTitle}
                              </p>
                              {row.videoTitle && row.videoTitle !== row.lessonTitle && (
                                <p
                                  className="mt-1 text-xs leading-[18px] text-neutral-600 [overflow-wrap:anywhere]"
                                  title={row.lessonTitle}
                                >
                                  {row.lessonTitle}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="col-span-2 min-w-0 lg:p-3">
                          <div className="min-w-0 [overflow-wrap:anywhere]">
                            <span className="text-neutral-600 lg:hidden">Khóa học · </span>
                            {row.courseTitle ? (
                              <span
                                className="leading-[22px] text-neutral-800 lg:block lg:[text-wrap:balance]"
                                title={row.courseTitle}
                              >
                                {row.courseTitle}
                              </span>
                            ) : (
                              <span aria-label="Chưa có khóa học">—</span>
                            )}
                          </div>
                        </td>

                        <td className="align-middle lg:px-2 lg:py-3 lg:text-center xl:px-3">
                          <PipelineStatusText
                            status={row.overallStatus}
                            className="min-w-24"
                          />
                        </td>

                        <td className="whitespace-nowrap text-right align-middle lg:px-2 lg:py-3 lg:text-center xl:px-3">
                          <span className="text-sm tabular-nums text-neutral-600">
                            {row.uploadedAt ? formatDateTime(row.uploadedAt).split(" ")[0] : "—"}
                          </span>
                        </td>

                        <td className="col-span-2 align-middle lg:px-2 lg:py-3">
                          <div className={actionGridClass}>
                            {row.overallStatus === "failed" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuVideoId(null);
                                  retryMutation.mutate(row.videoId);
                                }}
                                disabled={retryMutation.isPending}
                                className={`${actionButtonClass} border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50`}
                              >
                                <ArrowClockwise
                                  size={16}
                                  weight="bold"
                                  className={`shrink-0 ${retryMutation.isPending && retryMutation.variables === row.videoId
                                    ? "animate-spin"
                                    : ""
                                  }`}
                                />
                                <span>
                                  {retryMutation.isPending && retryMutation.variables === row.videoId
                                    ? "Đang thử lại..."
                                    : "Thử lại"}
                                </span>
                              </button>
                            ) : (
                              (() => {
                                const action = ROW_LINK_ACTIONS[row.overallStatus];
                                if (!action) return null;
                                const ActionIcon = action.Icon;
                                return (
                                  <Link
                                    href={action.getHref(row.videoId)}
                                    className={`${actionButtonClass} ${action.className}`}
                                  >
                                    <ActionIcon size={16} weight="bold" className="shrink-0" />
                                    <span>{action.label}</span>
                                  </Link>
                                );
                              })()
                            )}

                            {(row.overallStatus === "completed" || row.overallStatus === "failed") && (
                              <VideoActionMenu
                                video={row}
                                isOpen={isMenuOpen}
                                onOpenChange={(open) => setOpenMenuVideoId(open ? row.videoId : null)}
                                dropUp={isNearBottom}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 p-4 text-sm text-neutral-600">
              <div className="flex flex-wrap items-center gap-3">
                {localSearch && query.search.trim() ? (
                  <span>Trang {query.page}/{totalPages} · {total} video trước khi tìm</span>
                ) : (
                  <span>
                    Hiển thị <strong className="tabular-nums text-neutral-800">{fromIndex} - {toIndex}</strong>{" "}
                    trong tổng số <strong className="tabular-nums text-neutral-800">{total}</strong> video
                  </span>
                )}

                <div className="flex items-center gap-1.5 ml-2">
                  <span>Dòng:</span>
                  <SelectDropdown
                    title="Số dòng mỗi trang"
                    value={String(query.pageSize)}
                    options={PAGE_SIZE_OPTIONS}
                    onChange={(val) => updateQuery({ pageSize: Number(val), page: 1 })}
                    size="sm"
                    placement="top"
                    className="bg-white"
                  />
                </div>
              </div>

              <Pagination
                page={query.page}
                pageCount={totalPages}
                onPageChange={(p) => updateQuery({ page: p })}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VideosLoadingSkeleton() {
  return <div className="h-96 bg-white rounded-xl border border-neutral-200 animate-pulse" />;
}

export default function VideosPage() {
  return (
    <Suspense fallback={<VideosLoadingSkeleton />}>
      <VideosContent />
    </Suspense>
  );
}
