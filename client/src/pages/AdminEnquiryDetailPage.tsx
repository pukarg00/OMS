import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageSquarePlus,
  Phone,
  Trash2,
} from "lucide-react";
import {
  addEnquiryNote,
  deleteEnquiry,
  fetchEnquiryDetail,
  updateEnquiryStatus,
} from "../api/enquiries";
import { ApiClientError } from "../api/client";
import { AdminNavbar } from "../components/AdminNavbar";
import { ConfirmDeleteModal } from "../components/ConfirmDeleteModal";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { StatusBadge } from "../components/StatusBadge";
import {
  ENQUIRY_STATUSES,
  Enquiry,
  EnquiryNote,
  EnquiryStatus,
} from "../types";
import {
  formatDateTime,
  formatPhone,
  formatRelativeTime,
} from "../utils/format";

export function AdminEnquiryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const numericId = id && /^\d+$/.test(id) ? Number(id) : null;

  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [notes, setNotes] = useState<EnquiryNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);

  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [noteText, setNoteText] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isAddingNote, setIsAddingNote] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (numericId === null) {
      setIsLoading(false);
      setIsNotFound(false);
      setLoadError("Invalid enquiry ID.");
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    setIsNotFound(false);

    try {
      const data = await fetchEnquiryDetail(numericId);
      setEnquiry(data.enquiry);
      setNotes(data.notes);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        setIsNotFound(true);
        setLoadError("This enquiry could not be found. It may have been deleted.");
      } else if (err instanceof ApiClientError) {
        setLoadError(err.message);
      } else {
        setLoadError("Failed to load enquiry details.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [numericId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleStatusChange(nextStatus: EnquiryStatus) {
    if (!enquiry || nextStatus === enquiry.status || isUpdatingStatus) return;

    setIsUpdatingStatus(true);
    setStatusFeedback(null);

    try {
      const res = await updateEnquiryStatus(enquiry.id, nextStatus);
      setEnquiry(res.enquiry);
      setStatusFeedback({
        type: "success",
        text: `Status updated to ${res.enquiry.status}.`,
      });
    } catch (err) {
      setStatusFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Could not update status.",
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!enquiry) return;

    const trimmed = noteText.trim();
    if (!trimmed) {
      setNoteError("Please write a note before saving.");
      return;
    }
    if (trimmed.length > 1000) {
      setNoteError("Note cannot exceed 1000 characters.");
      return;
    }

    setNoteError(null);
    setIsAddingNote(true);
    try {
      const res = await addEnquiryNote(enquiry.id, trimmed);
      setNotes((prev) => [res.note, ...prev]);
      setEnquiry((prev) =>
        prev ? { ...prev, updatedAt: res.note.createdAt } : prev
      );
      setNoteText("");
    } catch (err) {
      setNoteError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to save note. Please try again."
      );
    } finally {
      setIsAddingNote(false);
    }
  }

  async function handleConfirmDelete() {
    if (!enquiry) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteEnquiry(enquiry.id);
      navigate("/admin", { replace: true });
    } catch (err) {
      setDeleteError(
        err instanceof ApiClientError
          ? err.message
          : "Could not delete enquiry. Please try again."
      );
      setIsDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNavbar />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-5">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to enquiries
          </Link>
        </div>

        {isLoading ? (
          <div className="card">
            <LoadingSpinner label="Loading enquiry details..." className="py-16" />
          </div>
        ) : loadError || !enquiry ? (
          <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-slate-900">
              {isNotFound ? "Enquiry not found" : "Unable to load enquiry"}
            </h1>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              {loadError || "An unexpected error occurred."}
            </p>
            <div className="mt-6 flex items-center gap-3">
              {!isNotFound && numericId !== null && (
                <button
                  type="button"
                  onClick={loadDetail}
                  className="btn-secondary"
                >
                  Retry
                </button>
              )}
              <Link to="/admin" className="btn-primary">
                Go to dashboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="card p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      {enquiry.name}
                    </h1>
                    <StatusBadge status={enquiry.status} size="md" />
                  </div>
                  <p className="mt-1.5 text-sm text-slate-500">
                    Enquiry #{enquiry.id} &middot; Received{" "}
                    {formatDateTime(enquiry.createdAt)} (
                    {formatRelativeTime(enquiry.createdAt)})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setIsDeleteOpen(true);
                  }}
                  className="inline-flex w-fit items-center gap-2 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete enquiry
                </button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left Column: Details & Message */}
              <div className="space-y-6 lg:col-span-7">
                <section className="card p-5 sm:p-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Contact Details
                  </h2>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Phone className="h-4 w-4" />
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-500">
                          Phone
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
                          <a
                            href={`tel:${enquiry.phone}`}
                            className="hover:text-indigo-600"
                          >
                            {formatPhone(enquiry.phone)}
                          </a>
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Mail className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-slate-500">
                          Email
                        </dt>
                        <dd className="mt-0.5 truncate text-sm font-medium text-slate-900">
                          {enquiry.email ? (
                            <a
                              href={`mailto:${enquiry.email}`}
                              className="hover:text-indigo-600"
                            >
                              {enquiry.email}
                            </a>
                          ) : (
                            <span className="font-normal text-slate-400">
                              Not provided
                            </span>
                          )}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Briefcase className="h-4 w-4" />
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-500">
                          Requested Service
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                          {enquiry.service}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Calendar className="h-4 w-4" />
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-500">
                          Last Updated
                        </dt>
                        <dd className="mt-0.5 text-sm text-slate-700">
                          {formatDateTime(enquiry.updatedAt)}
                        </dd>
                      </div>
                    </div>
                  </dl>
                </section>

                <section className="card p-5 sm:p-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Customer Message
                  </h2>
                  <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 ring-1 ring-inset ring-slate-200/80">
                    {enquiry.message}
                  </div>
                </section>
              </div>

              {/* Right Column: Status Control & Notes */}
              <div className="space-y-6 lg:col-span-5">
                {/* Status Update */}
                <section className="card p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                      Update Status
                    </h2>
                    {isUpdatingStatus && (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {ENQUIRY_STATUSES.map((statusOption) => {
                      const isSelected = enquiry.status === statusOption;
                      return (
                        <button
                          key={statusOption}
                          type="button"
                          disabled={isUpdatingStatus}
                          onClick={() => handleStatusChange(statusOption)}
                          className={`flex items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            isSelected
                              ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {statusOption}
                        </button>
                      );
                    })}
                  </div>

                  {statusFeedback && (
                    <div
                      role={statusFeedback.type === "error" ? "alert" : "status"}
                      className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                        statusFeedback.type === "success"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {statusFeedback.type === "success" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0" />
                      )}
                      {statusFeedback.text}
                    </div>
                  )}
                </section>

                {/* Follow-up Notes */}
                <section className="card p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                      Follow-up Notes
                    </h2>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium tabular-nums text-slate-600">
                      {notes.length}
                    </span>
                  </div>

                  <form onSubmit={handleAddNote} className="mt-4 space-y-2.5">
                    <label htmlFor="new-note" className="sr-only">
                      Add a follow-up note
                    </label>
                    <textarea
                      id="new-note"
                      rows={3}
                      maxLength={1000}
                      placeholder="Log a call summary, next step, or customer update..."
                      value={noteText}
                      onChange={(e) => {
                        setNoteText(e.target.value);
                        if (noteError) setNoteError(null);
                      }}
                      disabled={isAddingNote}
                      className={`input-base resize-y ${
                        noteError ? "input-error" : ""
                      }`}
                    />
                    {noteError && (
                      <p className="text-xs font-medium text-rose-600">
                        {noteError}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-xs tabular-nums text-slate-400">
                        {noteText.length}/1000
                      </span>
                      <button
                        type="submit"
                        disabled={isAddingNote}
                        className="btn-primary py-2 text-xs"
                      >
                        {isAddingNote ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                        )}
                        Add note
                      </button>
                    </div>
                  </form>

                  <div className="mt-5 border-t border-slate-100 pt-5">
                    {notes.length === 0 ? (
                      <p className="py-4 text-center text-sm text-slate-400">
                        No follow-up notes yet. Add the first update above.
                      </p>
                    ) : (
                      <ul className="space-y-4">
                        {notes.map((item) => (
                          <li
                            key={item.id}
                            className="rounded-lg bg-slate-50 p-3.5 ring-1 ring-inset ring-slate-200/70"
                          >
                            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                              {item.note}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="font-medium text-slate-600">
                                {item.authorName}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3 w-3" />
                                {formatDateTime(item.createdAt)}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}
      </main>

      <ConfirmDeleteModal
        isOpen={isDeleteOpen}
        enquiryName={enquiry?.name ?? ""}
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={() => {
          setIsDeleteOpen(false);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
