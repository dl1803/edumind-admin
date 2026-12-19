"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  Article,
  Code,
  CornersOut,
  GitCommit,
  Pause,
  PencilSimple,
  Play,
  Sparkle,
  SpeakerHigh,
  SpeakerSimpleSlash,
  WarningCircle,
} from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import {
  useTranscript,
  useTranscriptVersion,
  useTranscriptVersions,
} from "@/hooks/useTranscript";
import { useTranscriptActions } from "@/hooks/useTranscriptActions";
import { useTranscriptDraft, useUnsavedChangesWarning } from "@/hooks/useTranscriptDraft";
import { toast } from "@/hooks/useToast";
import {
  filterSegmentsByKeyword,
  findActiveSegmentId,
  hasTranscriptTextChanged,
  isHlsUrl,
  TranscriptConflictError,
} from "@/lib/transcript";
import { formatDateTime } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { SegmentList } from "@/components/transcript/SegmentList";
import { TranscriptToolbar } from "@/components/transcript/TranscriptToolbar";
import { VersionPanel } from "@/components/transcript/VersionPanel";
import { VideoSummaryDrawer } from "@/components/video/VideoSummaryDrawer";
import { isTranscriptMockEnabled } from "@/services/transcript.service";
import type { Transcript, TranscriptSegment } from "@/types/transcript.types";
import type { VideoOverallStatus } from "@/types/video.types";

const SPLIT_LAYOUT = "grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] xl:gap-6";
const IN_PROGRESS_STATUSES: VideoOverallStatus[] = ["uploading", "uploaded", "processing"];

function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const safe = Math.floor(seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

interface MessageCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

function MessageCard({
  icon,
  title,
  description,
  actionHref,
  actionLabel,
  onRefresh,
  isRefreshing = false,
}: MessageCardProps) {
  return (
    <div className="flex min-h-[calc(100vh-220px)] flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          {icon}
        </div>
        <h2 className="text-base font-bold text-neutral-900">{title}</h2>
        <p className="text-xs leading-relaxed text-neutral-600">{description}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-700 transition hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowClockwise size={14} weight="bold" className={isRefreshing ? "animate-spin" : undefined} />
              <span>{isRefreshing ? "Đang làm mới..." : "Làm mới"}</span>
            </button>
          )}
          <Link
            href={actionHref}
            className="inline-flex h-9 items-center justify-center rounded-xl px-5 text-xs font-semibold text-white transition bg-primary-700 hover:bg-primary-800"
          >
            {actionLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}

function TranscriptSkeleton() {
  return (
    <div role="status" aria-busy="true" className={SPLIT_LAYOUT}>
      <div className="space-y-4">
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
      <div className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
        <Skeleton className="h-9 w-64" />
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-20 w-full rounded-xl" />
        ))}
      </div>
      <span className="sr-only">Đang tải phụ đề...</span>
    </div>
  );
}

interface TranscriptWorkspaceProps {
  transcript: Transcript;
  segments: TranscriptSegment[];
  isEditing: boolean;
  isSegmentsLoading?: boolean;
  banner?: ReactNode;
  sidePanel?: ReactNode;
  onOpenSummary: () => void;
}

function TranscriptWorkspace({
  transcript,
  segments,
  isEditing,
  isSegmentsLoading = false,
  banner,
  sidePanel,
  onOpenSummary,
}: TranscriptWorkspaceProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [keyword, setKeyword] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  const totalDuration = duration > 0 ? duration : 560;

  const isMock = isTranscriptMockEnabled();
  const previewSrc =
    !isMock && transcript.previewUrl && !isHlsUrl(transcript.previewUrl)
      ? transcript.previewUrl
      : null;
  const hasPlayer = isMock || previewSrc !== null;

  const visibleSegments = useMemo(
    () => (isEditing ? segments : filterSegmentsByKeyword(segments, keyword)),
    [segments, keyword, isEditing]
  );

  const totalWords = useMemo(
    () =>
      segments.reduce(
        (acc, item) => acc + item.text.trim().split(/\s+/).filter(Boolean).length,
        0
      ),
    [segments]
  );

  const isViewingOldVersion = Boolean(banner);

  const editedCount = useMemo(
    () => segments.filter((item) => item.edited).length,
    [segments]
  );

  let statusLabel: string;
  let statusVariant: "amber" | "purple" | "neutral";
  let toolbarEditedCount: number | undefined;

  if (isViewingOldVersion) {
    statusLabel = "Bản lưu trữ (chỉ đọc)";
    statusVariant = "neutral";
    toolbarEditedCount = undefined;
  } else if (isEditing) {
    if (editedCount > 0) {
      statusLabel = "Đã có chỉnh sửa";
      statusVariant = "amber";
      toolbarEditedCount = editedCount;
    } else {
      statusLabel = "Chế độ chỉnh sửa";
      statusVariant = "purple";
      toolbarEditedCount = undefined;
    }
  } else {
    statusLabel =
      transcript.version > 1
        ? `Bản phát hành (v${transcript.version})`
        : transcript.version === 1
          ? "Bản nhận diện tự động"
          : "Bản hiện hành";
    statusVariant = "purple";
    toolbarEditedCount = undefined;
  }

  const activeSegment = useMemo(
    () => segments.find((item) => item.id === activeId) || null,
    [segments, activeId]
  );

  const lastSegmentId = segments.length > 0 ? segments[segments.length - 1].id : null;

  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * playbackRate;
        const total = totalDuration > 0 ? totalDuration : 560;
        if (next >= total) {
          const video = videoRef.current;
          if (video) {
            try {
              video.pause();
            } catch {
              // ignore
            }
          }
          setIsPlaying(false);
          return total;
        }
        return next;
      });
    }, 250);

    return () => clearInterval(interval);
  }, [isPlaying, totalDuration, playbackRate]);

  useEffect(() => {
    const currentMs = Math.round(currentTime * 1000);
    const active = findActiveSegmentId(segments, currentMs);
    setActiveId(active);
  }, [currentTime, segments]);

  const handleLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    setDuration(video.duration);
  }, []);

  const handleSeek = useCallback((segment: TranscriptSegment) => {
    const targetSec = segment.startMs / 1000;
    const video = videoRef.current;
    if (video) {
      try {
        video.currentTime = targetSec;
      } catch {
        // ignore
      }
    }
    setCurrentTime(targetSec);
    setActiveId(segment.id);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const nextPlaying = !prev;
      const video = videoRef.current;
      if (video) {
        if (nextPlaying) {
          if (currentTime >= totalDuration || video.ended) {
            try {
              video.currentTime = 0;
            } catch {
              // ignore
            }
            setCurrentTime(0);
          }
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      } else {
        if (nextPlaying && currentTime >= totalDuration) {
          setCurrentTime(0);
        }
      }
      return nextPlaying;
    });
  }, [currentTime, totalDuration]);

  const seekDelta = useCallback(
    (seconds: number) => {
      setCurrentTime((prev) => {
        const nextTime = Math.max(0, Math.min(totalDuration, prev + seconds));
        const video = videoRef.current;
        if (video) {
          try {
            video.currentTime = nextTime;
          } catch {
            // ignore
          }
        }
        return nextTime;
      });
    },
    [totalDuration]
  );

  const handleScrubberClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const percent = Math.max(0, Math.min(1, clickX / rect.width));
      const targetTime = percent * totalDuration;
      const video = videoRef.current;
      if (video) {
        try {
          video.currentTime = targetTime;
        } catch {
          // ignore
        }
      }
      setCurrentTime(targetTime);
    },
    [totalDuration]
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const cyclePlaybackRate = useCallback(() => {
    const rates = [1.0, 1.25, 1.5, 2.0, 0.75];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    const video = videoRef.current;
    if (video) {
      video.playbackRate = nextRate;
    }
    setPlaybackRate(nextRate);
  }, [playbackRate]);

  const toggleFullscreen = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      video.requestFullscreen?.();
    }
  }, []);

  const progressPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div className={SPLIT_LAYOUT}>
      <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
        {!hasPlayer && (
          <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-[22px] text-neutral-600">
            Chưa có bản xem trước phù hợp của video. Bạn vẫn có thể duyệt và tìm kiếm nội dung phụ đề.
          </div>
        )}
        <div
          className={`bg-neutral-950 rounded-xl overflow-hidden border border-neutral-800 w-full relative group isolate${hasPlayer ? "" : " hidden"}`}
        >
          <div
            className="relative flex aspect-video w-full cursor-pointer select-none flex-col justify-between overflow-hidden bg-neutral-950 text-white"
            onClick={togglePlay}
          >
            <div className="flex items-center justify-between text-xs opacity-90 px-4 pt-3.5 pb-2 absolute top-0 inset-x-0 z-10 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
              <span className="flex min-w-0 items-center gap-2 text-white">
                <Code size={14} weight="fill" />
                <span className="truncate">
                  {transcript.lessonTitle ||
                    transcript.videoTitle ||
                    (isMock ? "Python 3.11 Environment Setup" : "")}
                </span>
              </span>
              <div className="flex shrink-0 items-center gap-2">
                {isPlaying ? (
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-xs border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    Đang phát
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-white/10 text-xs font-mono text-white/70">
                    Tạm dừng
                  </span>
                )}
                {isMock && (
                  <span className="px-2 py-0.5 rounded bg-white/10 text-xs font-mono tabular-nums text-white/90">
                    1080p 60fps
                  </span>
                )}
              </div>
            </div>

            {isMock && (
              <div className="my-auto font-mono text-xs bg-black/60 p-4 rounded-xl border border-white/10 space-y-1.5 max-w-md mx-auto shadow-lg backdrop-blur-xs pointer-events-none z-10 transition">
                <div className="flex items-center justify-between text-primary-400 pb-1 border-b border-white/10 text-xs">
                  <span># Kiểm tra môi trường Python 3.11</span>
                  {isPlaying && (
                    <span className="text-xs text-emerald-400 font-mono flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live {playbackRate}x
                    </span>
                  )}
                </div>
                <p className="text-emerald-400 flex items-center gap-1.5 pt-1">
                  <span>$ python --version</span>
                  {isPlaying && <span className="inline-block w-1.5 h-3.5 bg-emerald-400 animate-pulse" />}
                </p>
                <p className="text-neutral-300 font-mono">Python 3.11.8 (tags/v3.11.8:d7440f9)</p>
                <p className="text-emerald-400 mt-2">
                  $ code . <span className="text-neutral-600 font-mono"># Khởi động VS Code</span>
                </p>
              </div>
            )}

            <video
              ref={videoRef}
              preload="metadata"
              playsInline
              muted={isMuted}
              src={previewSrc ?? undefined}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={() => {
                setIsPlaying(false);
                setCurrentTime(totalDuration);
              }}
              className="pointer-events-none absolute inset-0 z-0 h-full w-full object-contain"
            >
              {isMock && (
                <>
                  <source src="/sample-video.mp4" type="video/mp4" />
                  <source src={transcript.previewUrl} type="video/mp4" />
                </>
              )}
            </video>

            {!isPlaying && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition group z-10">
                <div className="grid size-12 place-items-center rounded-full bg-white text-neutral-900 shadow-lg">
                  <Play size={24} weight="fill" />
                </div>
              </div>
            )}

            <div className="absolute bottom-3 inset-x-0 text-center px-4 pointer-events-none z-10">
              <span className="inline-block max-w-full whitespace-pre-wrap rounded-lg bg-black/85 px-3 py-1 text-xs font-medium leading-[18px] text-white [overflow-wrap:anywhere]">
                {activeSegment ? activeSegment.text : "— Đang chờ phát —"}
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-neutral-800 bg-neutral-900 p-3">
            <div
              className="w-full h-1.5 bg-neutral-700 rounded-full overflow-hidden cursor-pointer relative"
              onClick={handleScrubberClick}
              title="Nhấn để tua đến mốc này"
            >
              <div
                className="h-full grad-nebula rounded-full transition-all duration-75"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-300 [&_button]:grid [&_button]:min-h-8 [&_button]:min-w-8 [&_button]:place-items-center [&_button]:rounded [&_button]:hover:bg-neutral-700">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="hover:text-primary-400 transition cursor-pointer"
                  title={isPlaying ? "Tạm dừng" : "Phát"}
                >
                  {isPlaying ? (
                    <Pause size={16} weight="fill" />
                  ) : (
                    <Play size={16} weight="fill" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => seekDelta(-5)}
                  className="hover:text-primary-400 transition cursor-pointer"
                  title="Tua lùi 5s"
                >
                  <ArrowCounterClockwise size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => seekDelta(5)}
                  className="hover:text-primary-400 transition cursor-pointer"
                  title="Tua tới 5s"
                >
                  <ArrowClockwise size={15} />
                </button>
                <span className="font-mono text-xs text-neutral-300 tabular-nums">
                  {formatPlayerTime(currentTime)} / {formatPlayerTime(totalDuration)}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="hover:text-primary-400 transition cursor-pointer"
                  title="Âm lượng"
                >
                  {isMuted ? (
                    <SpeakerSimpleSlash size={16} />
                  ) : (
                    <SpeakerHigh size={16} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={cyclePlaybackRate}
                  className="text-xs font-bold px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 font-mono hover:text-white transition cursor-pointer"
                  title="Tốc độ phát (Click để đổi)"
                >
                  {playbackRate.toFixed(1)}x
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="hover:text-primary-400 transition cursor-pointer"
                  title="Toàn màn hình"
                >
                  <CornersOut size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="order-2 min-w-0 space-y-3 rounded-xl border border-neutral-200 bg-white p-4 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-neutral-900">Thông tin bài học</h2>
            {isMock && <span className="text-xs font-semibold text-emerald-700">Đã xuất bản</span>}
          </div>
          <div className="space-y-2 text-sm leading-[22px] [&>div]:grid [&>div]:grid-cols-[5rem_minmax(0,1fr)] [&>div]:gap-2">
            {(isMock || transcript.courseTitle) && (
              <div>
                <span className="text-neutral-600 text-xs block">Khóa học</span>
                <span
                  className="font-medium text-neutral-900"
                  title={transcript.courseTitle}
                >
                  {transcript.courseTitle || "Nhập môn Lập trình Python"}
                </span>
              </div>
            )}
            <div>
              <span className="text-neutral-600 text-xs block">Bài học</span>
              <span
                className="font-medium text-neutral-900"
                title={transcript.lessonTitle}
              >
                {transcript.lessonTitle || (isMock ? "Bài 1.1: Cài đặt Python 3.11" : "—")}
              </span>
            </div>
            {isMock && (
              <div>
                <span className="text-neutral-600 text-xs block">Giảng viên phụ trách</span>
                <span className="font-semibold text-neutral-900">TS. Nguyễn Văn A</span>
              </div>
            )}
            {isMock && (
              <div>
                <span className="text-neutral-600 text-xs block">Tình trạng phụ đề</span>
                <span className="font-semibold text-primary-700">Tự động nhận diện từ âm thanh</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3">
            <span className="text-xs text-neutral-600">
              Mã video: <span className="font-mono text-neutral-800">{transcript.videoId}</span>
            </span>
            <button
              type="button"
              onClick={onOpenSummary}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary-50 px-3 text-sm font-medium text-primary-700 hover:bg-primary-100"
              title="Xem ví dụ tóm tắt bài giảng"
            >
              <Sparkle size={14} weight="fill" className="text-primary-600" />
              <span>Tóm tắt AI · Dữ liệu mẫu</span>
            </button>
          </div>
        </div>

        {sidePanel}
      </div>

      <section
        aria-label="Danh sách phụ đề"
        className="order-1 flex h-[calc(100dvh-15rem)] min-h-[28rem] min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white lg:order-none"
      >
        <TranscriptToolbar
          keyword={keyword}
          onKeywordChange={setKeyword}
          totalSegments={segments.length}
          totalWords={totalWords}
          autoScroll={autoScroll}
          onAutoScrollChange={setAutoScroll}
          statusLabel={statusLabel}
          statusVariant={statusVariant}
          editedCount={toolbarEditedCount}
          isEditing={isEditing}
        />
        {banner}
        <div className="custom-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {isSegmentsLoading ? (
            <div role="status" aria-busy="true" className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-full rounded-xl" />
              ))}
              <span className="sr-only">Đang tải phiên bản...</span>
            </div>
          ) : visibleSegments.length === 0 ? (
            <div className="space-y-2 px-4 py-12 text-center">
              <p className="text-xs font-semibold text-neutral-700">
                Không tìm thấy đoạn phụ đề nào khớp với từ khóa
              </p>
              <p className="text-xs text-neutral-600">
                Thử tìm với từ khóa khác hoặc xóa bộ lọc để xem toàn bộ danh sách.
              </p>
            </div>
          ) : (
            <SegmentList
              segments={visibleSegments}
              activeId={activeId}
              keyword={keyword}
              onSeek={handleSeek}
              autoScroll={autoScroll}
              editable={isEditing}
              lastSegmentId={lastSegmentId}
            />
          )}
        </div>
      </section>
    </div>
  );
}

function TranscriptContent() {
  const searchParams = useSearchParams();
  const videoId = searchParams.get("videoId")?.trim() || null;
  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch: refetchTranscript,
  } = useTranscript(videoId);
  const {
    data: versions,
    isLoading: isVersionsLoading,
    refetch: refetchVersions,
  } = useTranscriptVersions(videoId);
  const { save, restore } = useTranscriptActions(videoId);

  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [viewVersion, setViewVersion] = useState<number | null>(null);
  const [isReindexOpen, setIsReindexOpen] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<number | null>(null);
  const [isConflictReloading, setIsConflictReloading] = useState(false);

  const initDraft = useTranscriptDraft((state) => state.init);
  const resetDraft = useTranscriptDraft((state) => state.reset);
  const revertAll = useTranscriptDraft((state) => state.revertAll);
  const draftSegments = useTranscriptDraft((state) => state.segments);
  const dirty = useTranscriptDraft((state) => state.dirty);

  const currentVersion = data?.version ?? 0;
  const isViewingOldVersion = viewVersion !== null && viewVersion !== currentVersion;
  const {
    data: snapshot,
    isLoading: isSnapshotLoading,
    isError: isSnapshotError,
  } = useTranscriptVersion(videoId, isViewingOldVersion ? viewVersion : null);

  useEffect(() => {
    if (!data || data.segments.length === 0) return;
    const key = `${data.videoId}:${data.version}`;
    if (useTranscriptDraft.getState().key === key) return;
    initDraft(key, data.segments);
  }, [data, initDraft]);

  useEffect(() => resetDraft, [resetDraft]);

  useEffect(() => {
    setIsEditing(false);
    setViewVersion(null);
  }, [videoId]);

  useEffect(() => {
    if (!isSnapshotError) return;
    toast.error("Không tải được phiên bản này. Vui lòng thử lại.");
    setViewVersion(null);
  }, [isSnapshotError]);

  useUnsavedChangesWarning(dirty);

  const selectedMeta = versions?.find((item) => item.version === viewVersion);

  const displaySegments = isEditing
    ? draftSegments
    : isViewingOldVersion
    ? snapshot?.segments ?? []
    : data?.segments ?? [];

  const lockReason = dirty
    ? "Lưu hoặc hủy thay đổi hiện tại trước khi xem phiên bản khác."
    : save.isPending
    ? "Đang lưu thay đổi..."
    : restore.isPending
    ? "Đang khôi phục phiên bản..."
    : undefined;

  const handleStartEditing = () => {
    setViewVersion(null);
    setIsEditing(true);
  };

  const handleCancelEditing = () => {
    revertAll();
    setIsEditing(false);
  };

  const isConflictOpen = save.error instanceof TranscriptConflictError;

  const submitSave = () => {
    save.mutate(useTranscriptDraft.getState().segments, {
      onSuccess: (result) => {
        initDraft(`${videoId}:${result.version}`, result.segments);
        setIsEditing(false);
      },
      onSettled: () => setIsReindexOpen(false),
    });
  };

  const handleConflictReload = async () => {
    setIsConflictReloading(true);
    try {
      const result = await refetchTranscript();
      if (result.isError || !result.data) {
        toast.error("Không thể tải lại phụ đề. Vui lòng thử lại.");
        return;
      }
      initDraft(`${result.data.videoId}:${result.data.version}`, result.data.segments);
      void refetchVersions();
      setIsEditing(false);
      save.reset();
    } finally {
      setIsConflictReloading(false);
    }
  };

  const handleSave = () => {
    const { segments, baseSegments, errors } = useTranscriptDraft.getState();
    const invalidCount = Object.keys(errors).length;
    if (invalidCount > 0) {
      toast.error(`Còn ${invalidCount} đoạn chưa hợp lệ. Vui lòng sửa trước khi lưu.`);
      return;
    }
    if (hasTranscriptTextChanged(baseSegments, segments)) {
      setIsReindexOpen(true);
      return;
    }
    submitSave();
  };

  const handleSelectVersion = (version: number) => {
    setIsEditing(false);
    setViewVersion(version === currentVersion ? null : version);
  };

  const handleConfirmRestore = () => {
    if (restoreTarget === null) return;
    restore.mutate(restoreTarget, {
      onSuccess: () => setViewVersion(null),
      onSettled: () => setRestoreTarget(null),
    });
  };

  const topBar = (
    <TopBarContent
      breadcrumb={
        <div className="flex min-w-0 items-center gap-2 text-sm">
          {isEditing ? (
            <span
              className="hidden cursor-not-allowed text-neutral-600 sm:block"
              title="Đang ở chế độ chỉnh sửa. Vui lòng lưu hoặc hủy thay đổi trước khi chuyển trang."
            >
              Video &amp; Xử lý AI
            </span>
          ) : (
            <Link
              href="/videos"
              className="hidden text-neutral-600 hover:text-primary-700 sm:block"
            >
              Video &amp; Xử lý AI
            </Link>
          )}
          <span className="hidden sm:block">/</span>
          {isEditing ? (
            <span
              className="font-medium text-neutral-600 cursor-not-allowed"
              title="Đang ở chế độ chỉnh sửa. Vui lòng lưu hoặc hủy thay đổi trước khi chuyển trang."
            >
              Kho video bài học
            </span>
          ) : (
            <Link
              href="/videos"
              className="font-medium text-neutral-600 transition hover:text-primary-700"
            >
              Kho video bài học
            </Link>
          )}
          <span className="text-neutral-300">/</span>
          <span className="truncate font-medium text-neutral-900">Duyệt phụ đề</span>
        </div>
      }
    />
  );

  const pageActions = (
    <div className="flex flex-wrap items-center gap-2">
      {videoId && (
        isEditing ? (
          <span
            className="inline-flex items-center gap-1.5 h-10 px-3 text-sm font-medium text-neutral-600 bg-neutral-100 border border-neutral-200 rounded-xl cursor-not-allowed opacity-60"
            title="Đang ở chế độ chỉnh sửa. Vui lòng lưu hoặc hủy thay đổi trước khi chuyển trang."
          >
            <GitCommit size={14} className="text-neutral-600" />
            <span>Xem tiến trình</span>
          </span>
        ) : (
          <Link
            href={`/videos/pipeline?videoId=${encodeURIComponent(videoId)}`}
            className="inline-flex items-center gap-1.5 h-10 px-3 text-sm font-medium text-neutral-700 hover:text-primary-700 bg-white border border-neutral-200 rounded-xl hover:bg-primary-50 transition"
            title="Xem lại tiến trình xử lý video này"
          >
            <GitCommit size={14} className="text-primary-600" />
            <span>Xem tiến trình</span>
          </Link>
        )
      )}

      {isEditing ? (
        <>
          <button
            type="button"
            onClick={handleCancelEditing}
            disabled={save.isPending}
            className="inline-flex items-center h-10 px-3 text-sm font-medium text-neutral-600 hover:text-neutral-900 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            Hủy thay đổi
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || save.isPending}
            className="inline-flex items-center gap-2 min-h-10 px-4 rounded-lg text-white bg-primary-700 hover:bg-primary-800 font-medium text-sm transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{save.isPending ? "Đang lưu..." : "Lưu thay đổi phụ đề"}</span>
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={handleStartEditing}
          disabled={isViewingOldVersion || !data || data.segments.length === 0}
          className="inline-flex items-center gap-2 min-h-10 px-4 rounded-lg text-white bg-primary-700 hover:bg-primary-800 font-medium text-sm transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          title={
            isViewingOldVersion
              ? "Đang xem phiên bản cũ. Quay lại bản hiện tại để chỉnh sửa."
              : "Chuyển sang chế độ chỉnh sửa phụ đề"
          }
        >
          <PencilSimple size={14} weight="bold" />
          <span>Chỉnh sửa phụ đề</span>
        </button>
      )}
    </div>
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-6">
        {topBar}
        <PageHeader title="Duyệt phụ đề" actions={pageActions} />
        <TranscriptSkeleton />
      </div>
    );
  }

  if (isError || !videoId || !data) {
    return (
      <>
        {topBar}
        <PageHeader title="Duyệt phụ đề" actions={pageActions} />
        <MessageCard
          icon={<WarningCircle size={28} weight="fill" />}
          title={isError ? "Lỗi tải dữ liệu phụ đề" : "Không tìm thấy thông tin video"}
          description={
            isError
              ? "Đã xảy ra lỗi khi tải dữ liệu phụ đề. Vui lòng thử lại sau."
              : videoId
              ? "Mã video không tồn tại hoặc đã bị xóa khỏi hệ thống."
              : "Vui lòng chọn một video từ kho bài học để duyệt phụ đề."
          }
          actionHref="/videos"
          actionLabel="Về kho video bài học"
        />
      </>
    );
  }

  if (
    data.segments.length === 0 &&
    data.pipelineStatus !== undefined &&
    IN_PROGRESS_STATUSES.includes(data.pipelineStatus)
  ) {
    return (
      <>
        {topBar}
        <PageHeader title="Duyệt phụ đề" actions={pageActions} />
        <MessageCard
          icon={<Article size={28} weight="fill" />}
          title="Phụ đề đang được tạo"
          description="Video đang trong quá trình xử lý. Phụ đề sẽ xuất hiện sau khi hoàn tất, bạn có thể làm mới để kiểm tra lại."
          actionHref={`/videos/pipeline?videoId=${encodeURIComponent(data.videoId)}`}
          actionLabel="Xem tiến trình xử lý"
          onRefresh={() => void refetchTranscript()}
          isRefreshing={isFetching}
        />
      </>
    );
  }

  if (data.segments.length === 0) {
    return (
      <>
        {topBar}
        <PageHeader title="Duyệt phụ đề" actions={pageActions} />
        <MessageCard
          icon={<Article size={28} weight="fill" />}
          title="Video chưa có phụ đề"
          description="Phụ đề sẽ xuất hiện sau khi video hoàn tất bước tạo phụ đề."
          actionHref={`/videos/pipeline?videoId=${encodeURIComponent(data.videoId)}`}
          actionLabel="Xem tiến trình xử lý"
        />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-4 sm:space-y-6">
      {topBar}
      <PageHeader
        title="Duyệt phụ đề"
        description={<span className="[overflow-wrap:anywhere]">{data.lessonTitle || data.videoTitle}</span>}
        actions={pageActions}
      />
      {isEditing && dirty && (
        <p role="status" className="rounded-lg border border-amber-200 bg-warning-100 px-4 py-3 text-sm text-amber-900">
          Bạn có thay đổi chưa lưu. Hãy lưu trước khi rời trang để giữ lại nội dung đã sửa.
        </p>
      )}
      <TranscriptWorkspace
        transcript={data}
        segments={displaySegments}
        isEditing={isEditing}
        isSegmentsLoading={isViewingOldVersion && isSnapshotLoading}
        banner={
          isViewingOldVersion ? (
            <div
              role="status"
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 [overflow-wrap:anywhere]"
            >
              <span className="font-semibold">Đang xem phiên bản {viewVersion} (chỉ đọc)</span>
              {selectedMeta && (
                <span className="text-xs text-blue-800">
                  {selectedMeta.createdBy} · {formatDateTime(selectedMeta.createdAt)}
                </span>
              )}
            </div>
          ) : null
        }
        sidePanel={
          isVersionsLoading || (versions?.length ?? 0) > 0 ? (
            <VersionPanel
              versions={versions ?? []}
              currentVersion={currentVersion}
              selectedVersion={viewVersion ?? currentVersion}
              isLoading={isVersionsLoading}
              disabledReason={lockReason}
              onSelect={handleSelectVersion}
              onRestore={setRestoreTarget}
            />
          ) : null
        }
        onOpenSummary={() => setIsSummaryOpen(true)}
      />

      <ConfirmDialog
        open={isReindexOpen}
        title="Lưu thay đổi phụ đề"
        description="Nội dung lời thoại bài giảng đã được chỉnh sửa. Bạn có muốn lưu các thay đổi này và đồng bộ dữ liệu mới cho AI Trợ giảng không?"
        confirmLabel="Lưu & Đồng bộ"
        cancelLabel="Hủy bỏ"
        loading={save.isPending}
        onConfirm={submitSave}
        onClose={() => setIsReindexOpen(false)}
      />

      <ConfirmDialog
        open={isConflictOpen}
        title="Phụ đề có phiên bản mới"
        description="Đã có phiên bản phụ đề mới hơn cho bài giảng này. Bạn muốn tải lại bản mới nhất hay giữ lại bản nháp đang soạn?"
        confirmLabel="Tải lại"
        cancelLabel="Giữ bản nháp"
        destructive={true}
        loading={isConflictReloading}
        size="md"
        onConfirm={handleConflictReload}
        onClose={() => save.reset()}
      />

      <ConfirmDialog
        open={restoreTarget !== null}
        title="Khôi phục phiên bản"
        description={`Nội dung phiên bản ${restoreTarget ?? ""} sẽ được tạo thành phiên bản mới nhất. Các phiên bản hiện có vẫn được giữ lại.`}
        confirmLabel="Khôi phục"
        loading={restore.isPending}
        onConfirm={handleConfirmRestore}
        onClose={() => setRestoreTarget(null)}
      />

      <VideoSummaryDrawer
        video={{
          videoTitle: data.videoTitle,
          lessonTitle: data.lessonTitle || "—",
          courseTitle: data.courseTitle,
        }}
        isOpen={isSummaryOpen}
        onClose={() => setIsSummaryOpen(false)}
      />
    </div>
  );
}

export default function VideoTranscriptPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px]">
          <TranscriptSkeleton />
        </div>
      }
    >
      <TranscriptContent />
    </Suspense>
  );
}
