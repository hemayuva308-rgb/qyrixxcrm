"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { ChevronLeft, ChevronRight, MapPin, Mic } from "lucide-react";

const DRAFT_KEY = "quix_lead_draft";

const STEP_TITLES = ["Contact", "Business", "Services", "Requirement"];

type ServiceCategory = {
  id: string;
  name: string;
  services: { id: string; name: string }[];
};

interface FormState {
  leadName: string;
  businessName: string;
  jobTitle: string;
  phone: string;
  whatsapp: string;
  email: string;
  businessType: string;
  industry: string;
  location: string;
  website: string;
  instagram: string;
  linkedin: string;
  facebook: string;
  serviceIds: string[];
  requirement: string;
  painPoint: string;
  expectedSolution: string;
  budgetRange: string;
  timeline: string;
  priority: "HOT" | "WARM" | "COLD";
  notes: string;
}

const EMPTY_FORM: FormState = {
  leadName: "",
  businessName: "",
  jobTitle: "",
  phone: "",
  whatsapp: "",
  email: "",
  businessType: "",
  industry: "",
  location: "",
  website: "",
  instagram: "",
  linkedin: "",
  facebook: "",
  serviceIds: [],
  requirement: "",
  painPoint: "",
  expectedSolution: "",
  budgetRange: "",
  timeline: "",
  priority: "WARM",
  notes: "",
};

export default function NewLeadPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [duplicates, setDuplicates] = useState<any[] | null>(null);

  // Load draft + services on mount
  useEffect(() => {
    const draft = localStorage.getItem(DRAFT_KEY);
    if (draft) {
      try {
        setForm(JSON.parse(draft));
      } catch {
        /* ignore corrupt draft */
      }
    }
    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => setCategories([]));
  }, []);

  // Auto-save draft on every change — never lose typed info
  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleService(id: string) {
    setForm((f) => ({
      ...f,
      serviceIds: f.serviceIds.includes(id)
        ? f.serviceIds.filter((s) => s !== id)
        : [...f.serviceIds, id],
    }));
  }

  function useMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        update(
          "location",
          `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
        );
      },
      () => setError("Couldn't get your location. Please enter it manually.")
    );
  }

  function useVoiceToText() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input isn't supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      update("notes", (form.notes ? form.notes + " " : "") + transcript);
    };
    recognition.start();
  }

  function validateStep(): string | null {
    if (step === 0) {
      if (!form.leadName.trim()) return "Lead name is required.";
      if (!form.phone.trim() || form.phone.trim().length < 7)
        return "A valid phone number is required.";
    }
    if (step === 2 && form.serviceIds.length === 0) {
      return "Select at least one service.";
    }
    return null;
  }

  function next() {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, STEP_TITLES.length - 1));
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(s - 1, 0));
  }

  async function submit(force = false) {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads${force ? "?force=true" : ""}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email: form.email || undefined }),
      });
      const data = await res.json();

      if (res.status === 409 && data.possibleDuplicates) {
        setDuplicates(data.possibleDuplicates);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }

      localStorage.removeItem(DRAFT_KEY);
      router.push(`/leads/${data.lead.id}`);
    } catch {
      setError("Network error — your draft is saved locally, please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <TopBar title="Add Lead" />
      <div className="px-4 md:px-8 py-6 max-w-2xl mx-auto">
        <div className="hidden md:block mb-6">
          <h1 className="text-2xl font-semibold text-ink">Add New Lead</h1>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-1 mb-6">
          {STEP_TITLES.map((title, i) => (
            <div key={title} className="flex-1">
              <div
                className={`h-1.5 rounded-full ${i <= step ? "bg-ink" : "bg-grey-200"}`}
              />
              <p
                className={`mt-1.5 text-[11px] font-medium ${
                  i === step ? "text-ink" : "text-grey-400"
                }`}
              >
                {title}
              </p>
            </div>
          ))}
        </div>

        {duplicates && duplicates.length > 0 && (
          <div className="card p-4 mb-4 border-charcoal">
            <p className="text-sm font-semibold text-ink mb-2">Possible Duplicate Found</p>
            <ul className="space-y-2 mb-3">
              {duplicates.map((d) => (
                <li key={d.id} className="text-xs text-grey-700 border border-grey-200 rounded-lg p-2">
                  <p className="font-medium text-ink">{d.leadName}</p>
                  <p>{d.businessName} · {d.phone} · owned by {d.owner?.name}</p>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <button className="btn-secondary flex-1" onClick={() => setDuplicates(null)}>
                Go back &amp; edit
              </button>
              <button
                className="btn-primary flex-1"
                onClick={() => {
                  setDuplicates(null);
                  submit(true);
                }}
              >
                Create anyway
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-charcoal bg-grey-100 border border-grey-300 rounded-lg px-3 py-2 mb-4">
            {error}
          </p>
        )}

        <div className="card p-4 space-y-4">
          {step === 0 && (
            <>
              <Field label="Lead Name *">
                <input className="input" value={form.leadName} onChange={(e) => update("leadName", e.target.value)} />
              </Field>
              <Field label="Business Name">
                <input className="input" value={form.businessName} onChange={(e) => update("businessName", e.target.value)} />
              </Field>
              <Field label="Job Title / Role">
                <input className="input" value={form.jobTitle} onChange={(e) => update("jobTitle", e.target.value)} />
              </Field>
              <Field label="Phone Number *">
                <input
                  className="input"
                  type="tel"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                />
              </Field>
              <Field label="WhatsApp Number">
                <input
                  className="input"
                  type="tel"
                  inputMode="numeric"
                  value={form.whatsapp}
                  onChange={(e) => update("whatsapp", e.target.value)}
                />
              </Field>
              <Field label="Email">
                <input className="input" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <Field label="Business Type">
                <input className="input" value={form.businessType} onChange={(e) => update("businessType", e.target.value)} />
              </Field>
              <Field label="Industry">
                <input className="input" value={form.industry} onChange={(e) => update("industry", e.target.value)} />
              </Field>
              <Field label="Location">
                <div className="flex gap-2">
                  <input className="input" value={form.location} onChange={(e) => update("location", e.target.value)} />
                  <button type="button" onClick={useMyLocation} className="btn-secondary px-3" aria-label="Use my location">
                    <MapPin size={16} />
                  </button>
                </div>
              </Field>
              <Field label="Website">
                <input className="input" value={form.website} onChange={(e) => update("website", e.target.value)} />
              </Field>
              <Field label="Instagram">
                <input className="input" value={form.instagram} onChange={(e) => update("instagram", e.target.value)} />
              </Field>
              <Field label="LinkedIn">
                <input className="input" value={form.linkedin} onChange={(e) => update("linkedin", e.target.value)} />
              </Field>
              <Field label="Facebook">
                <input className="input" value={form.facebook} onChange={(e) => update("facebook", e.target.value)} />
              </Field>
            </>
          )}

          {step === 2 && (
            <div className="space-y-4">
              {categories.length === 0 && (
                <p className="text-sm text-grey-500">Loading services…</p>
              )}
              {categories.map((cat) => (
                <div key={cat.id}>
                  <p className="text-xs font-semibold text-grey-600 mb-2">{cat.name}</p>
                  <div className="flex flex-wrap gap-2">
                    {cat.services.map((s) => {
                      const selected = form.serviceIds.includes(s.id);
                      return (
                        <button
                          type="button"
                          key={s.id}
                          onClick={() => toggleService(s.id)}
                          className={`rounded-full border px-3 py-2 text-xs font-medium min-h-[36px] ${
                            selected
                              ? "bg-ink text-white border-ink"
                              : "bg-white text-charcoal border-grey-300"
                          }`}
                        >
                          {s.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 3 && (
            <>
              <Field label="Client Requirement">
                <textarea className="input" rows={3} value={form.requirement} onChange={(e) => update("requirement", e.target.value)} />
              </Field>
              <Field label="Pain Point">
                <textarea className="input" rows={2} value={form.painPoint} onChange={(e) => update("painPoint", e.target.value)} />
              </Field>
              <Field label="Expected Solution">
                <textarea className="input" rows={2} value={form.expectedSolution} onChange={(e) => update("expectedSolution", e.target.value)} />
              </Field>
              <Field label="Budget Range">
                <input className="input" value={form.budgetRange} onChange={(e) => update("budgetRange", e.target.value)} />
              </Field>
              <Field label="Expected Timeline">
                <input className="input" value={form.timeline} onChange={(e) => update("timeline", e.target.value)} />
              </Field>
              <Field label="Priority">
                <div className="flex gap-2">
                  {(["HOT", "WARM", "COLD"] as const).map((p) => (
                    <button
                      type="button"
                      key={p}
                      onClick={() => update("priority", p)}
                      className={`flex-1 rounded-xl border py-2.5 text-sm font-medium min-h-[44px] ${
                        form.priority === p
                          ? "bg-ink text-white border-ink"
                          : "bg-white text-charcoal border-grey-300"
                      }`}
                    >
                      {p.charAt(0) + p.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Notes">
                <div className="flex gap-2">
                  <textarea className="input" rows={3} value={form.notes} onChange={(e) => update("notes", e.target.value)} />
                  <button type="button" onClick={useVoiceToText} className="btn-secondary px-3 self-start" aria-label="Voice to text">
                    <Mic size={16} />
                  </button>
                </div>
              </Field>
            </>
          )}
        </div>

        <div className="flex gap-3 mt-6">
          {step > 0 && (
            <button className="btn-secondary flex-1 inline-flex items-center justify-center gap-1" onClick={back}>
              <ChevronLeft size={16} /> Back
            </button>
          )}
          {step < STEP_TITLES.length - 1 ? (
            <button className="btn-primary flex-1 inline-flex items-center justify-center gap-1" onClick={next}>
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button className="btn-primary flex-1" onClick={() => submit(false)} disabled={submitting}>
              {submitting ? "Creating…" : "Create Lead"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
