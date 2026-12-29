import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
} from "lucide-react";
import { createEnquiry } from "../api/enquiries";
import { ApiClientError } from "../api/client";
import { CreateEnquiryPayload, Enquiry, SERVICE_OPTIONS } from "../types";
import { FieldErrors, validateEnquiryForm } from "../utils/validation";

const INITIAL_VALUES: CreateEnquiryPayload = {
  name: "",
  phone: "",
  email: "",
  service: "",
  message: "",
};

export function PublicEnquiryPage() {
  const [values, setValues] = useState<CreateEnquiryPayload>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof CreateEnquiryPayload, boolean>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEnquiry, setSubmittedEnquiry] = useState<Enquiry | null>(null);

  function updateField<K extends keyof CreateEnquiryPayload>(
    field: K,
    value: CreateEnquiryPayload[K]
  ) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setSubmitError(null);

    if (touched[field] || errors[field]) {
      const nextErrors = validateEnquiryForm(nextValues);
      setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
    }
  }

  function handleBlur(field: keyof CreateEnquiryPayload) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validateEnquiryForm(values);
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validateEnquiryForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setTouched({
        name: true,
        phone: true,
        email: true,
        service: true,
        message: true,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createEnquiry(values);
      setSubmittedEnquiry(res.enquiry);
      setValues(INITIAL_VALUES);
      setErrors({});
      setTouched({});
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.details) {
          setErrors(err.details as FieldErrors);
        }
        setSubmitError(err.message);
      } else {
        setSubmitError("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Top Header */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <Inbox className="h-5 w-5" />
            </span>
            <span className="text-base">
              Enquiry <span className="text-indigo-600">Manager</span>
            </span>
          </Link>

          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Lock className="h-3.5 w-3.5 text-slate-500" />
            Admin Login
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-start px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid w-full gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Intro Column */}
          <div className="lg:col-span-5 lg:pt-6">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
              Customer Enquiries
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Tell us how we can help.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Fill out the enquiry form and our team will review your request
              and follow up by phone or email as soon as possible.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Fast follow-up
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Every submission is logged immediately for our staff to
                    track and respond to.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Private & secure
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Your contact details are only accessible to authorized team
                    members.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7">
            <div className="card p-6 sm:p-8">
              {submittedEnquiry ? (
                <div className="py-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h2 className="mt-4 text-xl font-semibold text-slate-900">
                    Enquiry submitted!
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                    Thank you,{" "}
                    <span className="font-semibold text-slate-900">
                      {submittedEnquiry.name}
                    </span>
                    . We received your enquiry about{" "}
                    <span className="font-semibold text-slate-900">
                      {submittedEnquiry.service}
                    </span>{" "}
                    and will contact you on{" "}
                    <span className="font-semibold tabular-nums text-slate-900">
                      {submittedEnquiry.phone}
                    </span>
                    .
                  </p>
                  <p className="mt-4 inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                    Reference #{submittedEnquiry.id} &middot; Status:{" "}
                    {submittedEnquiry.status}
                  </p>
                  <div className="mt-7">
                    <button
                      type="button"
                      onClick={() => setSubmittedEnquiry(null)}
                      className="btn-primary"
                    >
                      Submit another enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      Send an Enquiry
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Fields marked with{" "}
                      <span className="text-rose-600">*</span> are required.
                    </p>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    {/* Name */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="name"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                      >
                        Full Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Aarav Shrestha"
                        value={values.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        onBlur={() => handleBlur("name")}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? "name-error" : undefined}
                        className={`input-base ${errors.name ? "input-error" : ""}`}
                        disabled={isSubmitting}
                      />
                      {errors.name && (
                        <p id="name-error" className="mt-1.5 text-xs font-medium text-rose-600">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    {/* Phone */}
                    <div>
                      <label
                        htmlFor="phone"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                      >
                        Phone Number <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        autoComplete="tel"
                        placeholder="98XXXXXXXX"
                        value={values.phone}
                        onChange={(e) =>
                          updateField("phone", e.target.value.replace(/[^\d]/g, ""))
                        }
                        onBlur={() => handleBlur("phone")}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby="phone-help"
                        className={`input-base tabular-nums ${errors.phone ? "input-error" : ""}`}
                        disabled={isSubmitting}
                      />
                      {errors.phone ? (
                        <p id="phone-help" className="mt-1.5 text-xs font-medium text-rose-600">
                          {errors.phone}
                        </p>
                      ) : (
                        <p id="phone-help" className="mt-1.5 text-xs text-slate-500">
                          10 digits starting with 97 or 98.
                        </p>
                      )}
                    </div>

                    {/* Email */}
                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                      >
                        Email{" "}
                        <span className="font-normal text-slate-400">
                          (optional)
                        </span>
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={values.email ?? ""}
                        onChange={(e) => updateField("email", e.target.value)}
                        onBlur={() => handleBlur("email")}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? "email-error" : undefined}
                        className={`input-base ${errors.email ? "input-error" : ""}`}
                        disabled={isSubmitting}
                      />
                      {errors.email && (
                        <p id="email-error" className="mt-1.5 text-xs font-medium text-rose-600">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    {/* Service */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="service"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                      >
                        Service <span className="text-rose-600">*</span>
                      </label>
                      <select
                        id="service"
                        name="service"
                        value={values.service}
                        onChange={(e) => updateField("service", e.target.value)}
                        onBlur={() => handleBlur("service")}
                        aria-invalid={Boolean(errors.service)}
                        aria-describedby={errors.service ? "service-error" : undefined}
                        className={`input-base ${errors.service ? "input-error" : ""} ${
                          !values.service ? "text-slate-500" : ""
                        }`}
                        disabled={isSubmitting}
                      >
                        <option value="">Select a service...</option>
                        {SERVICE_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      {errors.service && (
                        <p id="service-error" className="mt-1.5 text-xs font-medium text-rose-600">
                          {errors.service}
                        </p>
                      )}
                    </div>

                    {/* Message */}
                    <div className="sm:col-span-2">
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="message"
                          className="block text-sm font-medium text-slate-700"
                        >
                          Message <span className="text-rose-600">*</span>
                        </label>
                        <span className="text-xs tabular-nums text-slate-400">
                          {values.message.length}/2000
                        </span>
                      </div>
                      <textarea
                        id="message"
                        name="message"
                        rows={4}
                        maxLength={2000}
                        placeholder="Describe your requirements, timeline, or any questions..."
                        value={values.message}
                        onChange={(e) => updateField("message", e.target.value)}
                        onBlur={() => handleBlur("message")}
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={errors.message ? "message-error" : undefined}
                        className={`input-base resize-y ${errors.message ? "input-error" : ""}`}
                        disabled={isSubmitting}
                      />
                      {errors.message && (
                        <p id="message-error" className="mt-1.5 text-xs font-medium text-rose-600">
                          {errors.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary w-full py-3"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting enquiry...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Submit Enquiry
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-5">
        <div className="mx-auto max-w-5xl px-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          Enquiry Manager &middot; Public Enquiry Portal
        </div>
      </footer>
    </div>
  );
}
