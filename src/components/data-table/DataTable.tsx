"use client";

import React, { useId } from "react";
import {
  MagnifyingGlass,
  X,
  CaretUp,
  CaretDown,
  CaretUpDown,
} from "@phosphor-icons/react";
import { DataTableProps } from "./types";
import { useDataTableState } from "./useDataTableState";
import { DataTableEmpty } from "./DataTableEmpty";
import { Skeleton } from "@/components/ui/Skeleton";
import { Pagination } from "@/components/ui/Pagination";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { cn } from "@/lib/utils";
import { useAdminTokens } from "@/context/AdminStyleContext";

export function DataTable<T>({
  data,
  columns,
  rowKey,
  mode = "client",
  isLoading = false,
  skeletonRows = 6,
  searchable = true,
  searchPlaceholder = "Tìm kiếm...",
  searchQuery,
  searchKeys,
  filters = [],
  filterValues,
  sort: controlledSort,
  onSortChange,
  page: controlledPage,
  pageSize: controlledPageSize,
  pageSizeOptions = [5, 10, 20, 50],
  total: controlledTotal,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  entityName = "khóa học",
  onRowClick,
  emptyState,
  toolbar,
  integrated = false,
  selectionBar,
  className,
}: DataTableProps<T>) {
  const standard = useAdminTokens() || integrated;
  const searchInputId = useId();
  const state = useDataTableState({
    data,
    columns,
    mode,
    pageSizeDefault: controlledPageSize || 10,
    searchKeys,
    initialSort: controlledSort,
    initialSearchQuery: searchQuery,
    initialFilterValues: filterValues,
    onSortChangeExternal: onSortChange,
    onPageChangeExternal: onPageChange,
    onPageSizeChangeExternal: onPageSizeChange,
    onSearchChangeExternal: onSearchChange,
    onFilterChangeExternal: onFilterChange,
    onResetFiltersExternal: onResetFilters,
  });

  const currentPage = mode === "server" ? (controlledPage || 1) : state.page;
  const currentPageSize = mode === "server" ? (controlledPageSize || 10) : state.pageSize;
  const currentTotal = mode === "server" ? (controlledTotal || 0) : state.totalItems;
  const activeSort = mode === "server" ? controlledSort : state.sortState;

  const totalPages = Math.ceil(currentTotal / currentPageSize) || 1;
  const fromIndex = currentTotal === 0 ? 0 : (currentPage - 1) * currentPageSize + 1;
  const toIndex = Math.min(currentPage * currentPageSize, currentTotal);

  const displayData = mode === "server" ? data : state.paginatedData;

  const currentSearchQuery = searchQuery !== undefined ? searchQuery : state.searchQuery;
  const currentFilterValues = filterValues ?? state.filterValues;
  const isFiltered =
    mode === "server" && filterValues
      ? Boolean((currentSearchQuery || "").trim()) ||
        Object.values(filterValues).some((v) => Boolean(v))
      : state.isFiltered;

  return (
    <div className={cn(integrated ? "rounded-xl border border-neutral-200 bg-white" : "space-y-4", className)}>
      {(searchable || filters.length > 0 || toolbar) && (
        <div className={cn(
          "items-center justify-between gap-3",
          integrated
            ? "grid grid-cols-1 border-b border-neutral-200 p-3 sm:grid-cols-2 sm:p-4 lg:flex lg:flex-wrap"
            : "flex flex-wrap gap-4 bg-white p-4 rounded-xl border border-purple-100/80 shadow-xs"
        )}>
          <div className={integrated
            ? "contents lg:flex lg:flex-1 lg:flex-wrap lg:items-center lg:gap-3 lg:[&>div]:w-auto"
            : "flex flex-wrap items-center gap-3 flex-1"}
          >
            {searchable && (
              <div className={integrated ? "relative w-full lg:min-w-[192px] lg:max-w-sm lg:flex-1" : "relative flex-1 min-w-[220px] max-w-xs"}>
                <span className={cn("absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs", standard && "text-primary-600")}>
                  <MagnifyingGlass size={standard ? 20 : 14} />
                </span>
                <input
                  id={`table-search-${searchInputId}`}
                  name="tableSearch"
                  type="text"
                  value={currentSearchQuery}
                  onChange={(e) => state.handleSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  disabled={isLoading}
                  className={cn(
                    "w-full pl-8 pr-7 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:border-purple-600 focus:bg-white transition-colors disabled:opacity-50",
                    standard && "h-10 pl-11 pr-10 py-2 text-sm leading-[22px] bg-neutral-50/90 border-neutral-200/80 rounded-xl text-neutral-950 hover:bg-white hover:border-primary-300 focus:border-primary-500",
                    integrated && "rounded-lg border-neutral-300 bg-white placeholder:text-neutral-500 focus:border-primary-700 focus:ring-2 focus:ring-primary-300"
                  )}
                />
                {Boolean(currentSearchQuery) && (
                  <button
                    type="button"
                    onClick={() => state.handleSearchChange("")}
                    className={cn("absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 p-0.5", standard && "right-2 p-1")}
                    title="Xóa tìm kiếm"
                  >
                    <X size={standard ? 20 : 12} />
                  </button>
                )}
              </div>
            )}

            {filters.map((filter) => (
              <SelectDropdown
                key={filter.key}
                className={integrated ? "h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm lg:w-44" : undefined}
                fullWidth={integrated}
                dropdownClassName={integrated ? "[&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:break-words" : undefined}
                title={standard ? filter.label : undefined}
                value={currentFilterValues[filter.key] || ""}
                options={[
                  { label: filter.label, value: "" },
                  ...filter.options,
                ]}
                onChange={(val) => state.handleFilterChange(filter.key, val)}
                disabled={isLoading}
              />
            ))}
          </div>

          {toolbar && <div className={cn("flex items-center gap-2", integrated && "min-w-0 lg:w-auto")}>{toolbar}</div>}
        </div>
      )}

      {selectionBar}
      <div className={integrated ? undefined : cn("bg-white rounded-xl border border-purple-100/80 shadow-xs", standard && "rounded-2xl border-primary-100")}>
        <div className={integrated ? "w-full overflow-x-auto custom-scrollbar [container-type:inline-size]" : cn("w-full overflow-x-auto custom-scrollbar rounded-t-xl", standard && "rounded-2xl")}>
          <table
            className={cn("w-full min-w-[960px] table-fixed border-collapse", integrated ? "text-center" : "text-left")}
            aria-busy={isLoading}
          >
            <thead>
              <tr className={cn(
                "bg-purple-50/50 text-[11px] font-bold text-neutral-600 uppercase tracking-wider border-b border-purple-100 whitespace-nowrap",
                standard && "bg-primary-50/20 text-xs leading-[18px] tracking-[0.02em] text-neutral-700 whitespace-normal",
                integrated && "border-neutral-200 bg-neutral-50 normal-case tracking-normal"
              )}>
                {columns.map((col) => {
                  const isSorted = activeSort?.key === col.key;
                  const sortDir = activeSort?.direction;
                  const hAlign = col.headerAlign || "center";

                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={
                        col.sortable
                          ? isSorted
                            ? sortDir === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                          : undefined
                      }
                      style={{ width: col.width }}
                      className={cn(
                        "py-3.5 px-4 text-xs font-semibold text-neutral-600",
                        standard && "px-2 py-4 font-bold text-neutral-700 leading-[18px]",
                        integrated && "py-3 text-[13px] font-semibold leading-5",
                        hAlign === "center" && "text-center",
                        hAlign === "left" && "text-left",
                        hAlign === "right" && "text-right",
                        col.className
                      )}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => {
                            if (mode === "server") {
                              const nextDir =
                                !isSorted ? "asc" : sortDir === "asc" ? "desc" : null;
                              onSortChange?.(nextDir ? { key: col.key, direction: nextDir } : null);
                            } else {
                              state.handleSort(col.key);
                            }
                          }}
                          className={cn(
                            "inline-flex items-center gap-1.5 text-neutral-600 hover:text-purple-700 transition font-bold group",
                            integrated && "gap-1 font-semibold",
                            hAlign === "center" && "mx-auto justify-center",
                            hAlign === "left" && "mr-auto justify-start",
                            hAlign === "right" && "ml-auto justify-end"
                          )}
                        >
                          <span>{col.header}</span>
                          <span className="text-neutral-400 group-hover:text-purple-600">
                            {isSorted ? (
                              sortDir === "asc" ? (
                                <CaretUp size={14} weight="bold" className="text-purple-700" />
                              ) : (
                                <CaretDown size={14} weight="bold" className="text-purple-700" />
                              )
                            ) : (
                              <CaretUpDown size={14} />
                            )}
                          </span>
                        </button>
                      ) : (
                        <span
                          className={cn(
                            "inline-block",
                            hAlign === "center" && "text-center",
                            hAlign === "left" && "text-left",
                            hAlign === "right" && "text-right"
                          )}
                        >
                          {col.header}
                        </span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className={standard ? "divide-y divide-neutral-100 text-sm leading-[22px] text-neutral-900" : "divide-y divide-purple-50 text-xs text-neutral-800"}>
              {isLoading ? (
                Array.from({ length: skeletonRows }).map((_, rIdx) => (
                  <tr key={`skeleton-row-${rIdx}`} className={cn("animate-pulse", standard && "h-14")}>
                    {columns.map((col, cIdx) => (
                      <td key={`skeleton-cell-${rIdx}-${cIdx}`} className="py-4 px-4">
                        <Skeleton
                          className={cn(
                            "h-4 rounded",
                            cIdx === 0 ? "w-4/5" : cIdx % 2 === 0 ? "w-2/3" : "w-1/2",
                            (col.align === "center" || (integrated && !col.align)) && "mx-auto",
                            col.align === "right" && "ml-auto"
                          )}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              ) : displayData.length === 0 ? (
                <DataTableEmpty
                  contentClassName={integrated ? "sticky left-4 right-4 w-[calc(100cqw-2rem)]" : undefined}
                  isFiltered={isFiltered}
                  title={emptyState?.title}
                  description={emptyState?.description}
                  action={emptyState?.action}
                  onResetFilters={() => {
                    state.resetFilters();
                    onResetFilters?.();
                  }}
                  colSpan={columns.length}
                />
              ) : (
                displayData.map((row) => {
                  const key = rowKey(row);
                  return (
                    <tr
                      key={key}
                      onClick={() => onRowClick?.(row)}
                      className={cn(
                        "transition-colors hover:bg-purple-50/30",
                        standard && "h-14 hover:bg-primary-50/40",
                        integrated && "has-[:checked]:bg-primary-50",
                        onRowClick && "cursor-pointer"
                      )}
                    >
                      {columns.map((col) => {
                        let content: React.ReactNode = null;
                        if (col.cell) {
                          content = col.cell(row);
                        } else if (typeof col.accessor === "function") {
                          content = col.accessor(row) as React.ReactNode;
                        } else if (col.accessor) {
                          content = row[col.accessor] as unknown as React.ReactNode;
                        }

                        return (
                          <td
                            key={`${key}-${col.key}`}
                            className={cn(
                              "py-3.5 px-4 text-xs font-normal",
                              standard && "px-2 py-2 text-sm leading-[22px]",
                              (col.align === "center" || (integrated && !col.align)) && "text-center",
                              col.align === "right" && "text-right",
                              col.className
                            )}
                          >
                            {content}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && currentTotal > 0 && (
          <div className={cn(
            "p-4 border-t border-purple-100 bg-white flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-500 rounded-b-xl",
            standard && "rounded-b-2xl leading-[18px] tracking-[0.01em]",
            integrated && "rounded-b-xl border-neutral-200 text-neutral-600"
          )}>
            <div className={cn("flex items-center gap-3", integrated && "flex-wrap")}>
              <span>
                Hiển thị{" "}
                <strong className="text-neutral-800 font-bold tabular-nums">
                  {fromIndex} - {toIndex}
                </strong>{" "}
                trong tổng số{" "}
                <strong className="text-neutral-800 font-bold tabular-nums">
                  {currentTotal}
                </strong>{" "}
                {entityName}
              </span>

              <div className={cn("flex items-center gap-1.5 ml-2", standard && "gap-2")}>
                <span>Dòng:</span>
                <SelectDropdown
                  value={currentPageSize}
                  options={pageSizeOptions.map((sz) => ({
                    label: `${sz}`,
                    value: `${sz}`,
                  }))}
                  onChange={(val) => {
                    const newSize = Number(val);
                    if (mode === "server") {
                      onPageSizeChange?.(newSize);
                    } else {
                      state.handlePageSizeChange(newSize);
                    }
                  }}
                  size="sm"
                  placement="top"
                  title={standard ? "Số dòng mỗi trang" : undefined}
                  className={integrated ? "h-10 !rounded-lg !bg-white !text-sm" : "bg-white"}
                />
              </div>
            </div>

            <Pagination
              className={integrated ? "flex-wrap [&_button]:h-10 [&_[aria-current]]:bg-primary-700" : undefined}
              page={currentPage}
              pageCount={totalPages}
              onPageChange={(p) => {
                if (mode === "server") {
                  onPageChange?.(p);
                } else {
                  state.handlePageChange(p);
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
