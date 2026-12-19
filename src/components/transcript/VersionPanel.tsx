"use client";

import { ClockCounterClockwise } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn, formatDateTime } from "@/lib/utils";
import type { TranscriptVersion } from "@/types/transcript.types";

interface VersionPanelProps {
  versions: TranscriptVersion[];
  currentVersion: number;
  selectedVersion: number;
  isLoading?: boolean;
  disabledReason?: string;
  onSelect: (version: number) => void;
  onRestore: (version: number) => void;
}

export function VersionPanel({
  versions,
  currentVersion,
  selectedVersion,
  isLoading = false,
  disabledReason,
  onSelect,
  onRestore,
}: VersionPanelProps) {
  const sortedVersions = [...versions].sort((a, b) => b.version - a.version);
  const isViewingOldVersion = selectedVersion !== currentVersion;
  const isDisabled = Boolean(disabledReason);

  return (
    <details open className="order-3 min-w-0 lg:order-1 space-y-3 rounded-xl border border-neutral-200 bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold text-neutral-900 marker:text-primary-700">
        <ClockCounterClockwise size={18} className="mx-1 inline text-primary-700" />
        Lịch sử phiên bản ({versions.length})
      </summary>

      {isLoading ? (
        <div role="status" aria-busy="true" className="space-y-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <span className="sr-only">Đang tải lịch sử phiên bản...</span>
        </div>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {sortedVersions.map((item) => {
            const isSelected = item.version === selectedVersion;
            const isCurrent = item.version === currentVersion;
            return (
              <li key={item.version}>
                <button
                  type="button"
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(item.version)}
                  className={cn(
                  "w-full rounded-lg border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60",
                    isSelected
                      ? "border-primary-500 bg-primary-50"
                      : "border-neutral-200 bg-neutral-50/70 hover:bg-neutral-100/70 cursor-pointer"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-neutral-900">
                      Phiên bản {item.version}
                    </span>
                    {isCurrent && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Hiện tại
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs leading-[18px] text-neutral-600 [overflow-wrap:anywhere]">
                    <span>{item.createdBy}</span>
                    <span className="shrink-0">{formatDateTime(item.createdAt)}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {disabledReason && <p className="text-xs text-neutral-600">{disabledReason}</p>}

      {isViewingOldVersion && !isDisabled && (
        <div className="flex flex-wrap gap-2 border-t border-neutral-100 pt-3">
          <Button
            variant="outlined"
            size="sm"
            className="min-h-10 rounded-lg px-3 text-sm font-medium"
            onClick={() => onSelect(currentVersion)}
          >
            Xem bản hiện tại
          </Button>
          <Button
            size="sm"
            className="min-h-10 rounded-lg bg-primary-700 bg-none px-3 text-sm font-medium hover:bg-primary-800"
            onClick={() => onRestore(selectedVersion)}
          >
            Khôi phục phiên bản này
          </Button>
        </div>
      )}
    </details>
  );
}
