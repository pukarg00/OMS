import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteEnquiry,
  fetchEnquiries,
  fetchEnquirySummary,
} from "../api/enquiries";
import { ApiClientError } from "../api/client";
import { AdminNavbar } from "../components/AdminNavbar";
import { ConfirmDeleteModal } from "../components/ConfirmDeleteModal";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { StatusBadge } from "../components/StatusBadge";
import {
  ENQUIRY_STATUSES,
  Enquiry,
  EnquiryStatusFilter,
  EnquirySummary,
  PaginationMeta,
} from "../types";
import { formatPhone, formatRelativeTime, formatShortDate } from "../utils/format";

const PAGE_SIZE = 10;

interface SummaryCardConfig {
  key: EnquiryStatusFilter;
  label: string;
  accent: string;
  activeRing: string;
  valueKey: keyof EnquirySummary;
}

const SUMMARY_CARDS: SummaryCardConfig[] = [
  {
    key: "All",
    label: "Total",
    accent: "text-slate-900",
    activeRing: "ring-2 ring-indigo-500 border-indigo-300",
    valueKey: "total",
  },
  {
    key: "New",
    label: "New",
    accent: "text-blue-700",
    activeRing: "ring-2 ring-blue-500 border-blue-300",
    valueKey: "New",
  },
  {
    key: "Contacted",
    label: "Contacted",
    accent: "text-amber-700",
    activeRing: "ring-2 ring-amber-500 border-amber-300",
    valueKey: "Contacted",
  },
  {
    key: "Won",
    label: "Won",
    accent: "text-emerald-700",
    activeRing: "ring-2 ring-emerald-500 border-emerald-300",
    valueKey: "Won",
  },
  {
    key: "Lost",
    label: "Lost",
    accent: "text-rose-700",
    activeRing: "ring-2 ring-rose-500 border-rose-300",
    valueKey: "Lost",
  },
];

function parseStatusParam(raw: string | null): EnquiryStatusFilter {
  if (raw && (ENQUIRY_STATUSES as readonly string[]).includes(raw)) {
    return raw as EnquiryStatusFilter;
  }
  return "All";
}

function parsePageParam(raw: string | null): number {
  const num = Number(raw);
  return Number.isInteger(num) && num >= 1 ? num : 1;
}

export function AdminDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get("search") ?? "";
  const urlStatus = parseStatusParam(searchParams.get("status"));
  const urlPage = parsePageParam(searchParams.get("page"));

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [summary, setSummary] = useState<EnquirySummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: urlPage,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Enquiry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const updateParams = useCallback(
    (updates: { search?: string; status?: EnquiryStatusFilter; page?: number }) => {
      const next = new URLSearchParams(searchParams);

      if (updates.search !== undefined) {
        const trimmed = updates.search.trim();
        if (trimmed) next.set("search", trimmed);
        else next.delete("search");
      }

      if (updates.status !== undefined) {
        if (updates.status === "All") next.delete("status");
        else next.set("status", updates.status);
      }

      if (updates.page !== undefined) {
        if (updates.page <= 1) next.delete("page");
        else next.set("page", String(updates.page));
      }

      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Keep input synced when navigating back/forward
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Debounce search input before sending query to PostgreSQL
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;

    const timer = window.setTimeout(() => {
      updateParams({ search: trimmed, page: 1 });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput, urlSearch, updateParams]);

  const loadSummary = useCallback(async () => {
    setSummaryError(null);
    try {
      const data = await fetchEnquirySummary();
      setSummary(data);
    } catch (err) {
      setSummaryError(
        err instanceof ApiClientError ? err.message : "Failed to load summary."
      );
    }
  }, []);

  const loadEnquiries = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const data = await fetchEnquiries({
        search: urlSearch,
        status: urlStatus,
        page: urlPage,
        limit: PAGE_SIZE,
      });
      setEnquiries(data.enquiries);
      setPagination(data.pagination);
    } catch (err) {
      setListError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load enquiries."
      );
    } finally {
      setIsLoadingList(false);
    }
  }, [urlSearch, urlStatus, urlPage]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  function handleRefresh() {
    setBannerMessage(null);
    loadSummary();
    loadEnquiries();
  }

  function handleClearFilters() {
    setSearchInput("");
    setSearchParams({}, { replace: true });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteEnquiry(deleteTarget.id);
      const deletedName = deleteTarget.name;
      const shouldStepBack = enquiries.length === 1 && urlPage > 1;
      setDeleteTarget(null);
      setBannerMessage(`Deleted enquiry from ${deletedName}.`);
      await loadSummary();
      if (shouldStepBack) {
        updateParams({ page: urlPage - 1 });
      } else {
        await loadEnquiries();
      }
    } catch (err) {
      setDeleteError(
        err instanceof ApiClientError
          ? err.message
          : "Could not delete enquiry. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const hasActiveFilters = urlSearch.length > 0 || urlStatus !== "All";
  const rangeStart =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNavbar />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Page Heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Enquiries
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review incoming leads, filter by status, and track follow-ups.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoadingList}
            className="btn-secondary w-fit"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoadingList ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {/* Summary KPI Strip */}
        <section aria-label="Enquiry summary" className="mt-6">
          {summaryError && !summary ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {summaryError}
              </span>
              <button
                type="button"
                onClick={loadSummary}
                className="font-semibold underline hover:text-rose-900"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {SUMMARY_CARDS.map((card) => {
                const isActive = urlStatus === card.key;
                const value = summary ? summary[card.valueKey] : null;
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => updateParams({ status: card.key, page: 1 })}
                    className={`card flex flex-col items-start p-4 text-left transition hover:border-slate-300 ${
                      isActive ? card.activeRing : ""
                    }`}
                  >
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                      {card.label}
                    </span>
                    <span
                      className={`mt-1.5 text-2xl font-bold tabular-nums ${card.accent}`}
                    >
                      {value === null ? (
                        <span className="inline-block h-7 w-10 animate-pulse rounded bg-slate-200" />
                      ) : (
                        value
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Feedback Banner */}
        {bannerMessage && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          >
            <span>{bannerMessage}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              aria-label="Dismiss message"
              className="rounded p-1 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Filters & Table Card */}
        <section className="card mt-6 overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or phone..."
                aria-label="Search enquiries by name or phone"
                className="input-base pl-9 pr-9"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    updateParams({ search: "", page: 1 });
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="status-filter"
                  className="text-sm font-medium text-slate-600"
                >
                  Status
                </label>
                <select
                  id="status-filter"
                  value={urlStatus}
                  onChange={(e) =>
                    updateParams({
                      status: e.target.value as EnquiryStatusFilter,
                      page: 1,
                    })
                  }
                  className="input-base w-auto py-2 pr-8"
                >
                  <option value="All">All statuses</option>
                  {ENQUIRY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Content States */}
          {isLoadingList ? (
            <LoadingSpinner label="Loading enquiries..." />
          ) : listError ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                Could not load enquiries
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">{listError}</p>
              <button
                type="button"
                onClick={loadEnquiries}
                className="btn-secondary mt-5"
              >
                Try again
              </button>
            </div>
          ) : enquiries.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Inbox className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                {hasActiveFilters
                  ? "No matching enquiries"
                  : "No enquiries yet"}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {hasActiveFilters
                  ? "Try adjusting your search query or clearing the status filter."
                  : "New submissions from your public enquiry form will appear here."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="btn-secondary mt-5"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50/80">
                    <tr>
                      <th
                        scope="col"
                        className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Customer
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Service
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Received
                      </th>
                      <th
                        scope="col"
                        className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {enquiries.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <Link
                            to={`/admin/enquiries/${item.id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {item.name}
                          </Link>
                          <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                            <span className="tabular-nums">
                              {formatPhone(item.phone)}
                            </span>
                            {typeof item.noteCount === "number" &&
                              item.noteCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <MessageSquareText className="h-3 w-3" />
                                  {item.noteCount}
                                </span>
                              )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-700">
                          {item.service}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm text-slate-700">
                            {formatShortDate(item.createdAt)}
                          </p>
                          <p className="text-xs text-slate-400">
                            {formatRelativeTime(item.createdAt)}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/admin/enquiries/${item.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-indigo-600"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget(item);
                              }}
                              aria-label={`Delete enquiry from ${item.name}`}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="divide-y divide-slate-200 md:hidden">
                {enquiries.map((item) => (
                  <div key={item.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/admin/enquiries/${item.id}`}
                          className="block truncate text-base font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm tabular-nums text-slate-600">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {formatPhone(item.phone)}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {item.service}
                      </span>
                      <span className="flex items-center gap-3">
                        {typeof item.noteCount === "number" &&
                          item.noteCount > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <MessageSquareText className="h-3 w-3" />
                              {item.noteCount}
                            </span>
                          )}
                        <span>{formatRelativeTime(item.createdAt)}</span>
                      </span>
                    </div>

                    <div className="mt-3.5 flex items-center gap-2">
                      <Link
                        to={`/admin/enquiries/${item.id}`}
                        className="btn-secondary flex-1 py-2 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View & manage
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(item);
                        }}
                        aria-label={`Delete enquiry from ${item.name}`}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-rose-600 shadow-sm transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3.5 sm:flex-row sm:px-5">
                <p className="text-sm text-slate-600">
                  Showing{" "}
                  <span className="font-semibold tabular-nums text-slate-900">
                    {rangeStart}–{rangeEnd}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold tabular-nums text-slate-900">
                    {pagination.total}
                  </span>{" "}
                  enquiries
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => updateParams({ page: pagination.page - 1 })}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>

                  <span className="px-2.5 text-xs font-medium tabular-nums text-slate-600">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateParams({ page: pagination.page + 1 })}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        enquiryName={deleteTarget?.name ?? ""}
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
