"use client";

import { FormEvent, useState } from "react";

const CATEGORIES = ["Address", "Website", "Price", "Closed or moved", "Duplicate listing", "Score or evidence", "Other"] as const;

export function CorrectionForm({ restaurant = "", city = "", returnTo = "/" }: { restaurant?: string; city?: string; returnTo?: string }) {
  const [draftOpened, setDraftOpened] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [formRef, setFormRef] = useState<HTMLFormElement | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category") || "Other");
    const subject = `Listing correction: ${category}${restaurant ? ` — ${restaurant}` : ""}`;
    const body = [
      `Restaurant: ${String(form.get("restaurant") || "Not specified")}`,
      `City: ${String(form.get("city") || "Not specified")}`,
      `Category: ${category}`,
      "",
      String(form.get("details") || ""),
    ].join("\n");
    window.location.href = `mailto:hello@demeter.guide?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setDraftOpened(true);
  }

  async function copyCorrection() {
    if (!formRef) return;
    const form = new FormData(formRef);
    const text = [
      `Restaurant: ${String(form.get("restaurant") || "Not specified")}`,
      `City: ${String(form.get("city") || "Not specified")}`,
      `Category: ${String(form.get("category") || "Other")}`,
      "",
      String(form.get("details") || ""),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <form className="correction-form" onSubmit={submit} ref={setFormRef}>
      <label>Restaurant<input name="restaurant" defaultValue={restaurant} required /></label>
      <label>City<input name="city" defaultValue={city} required /></label>
      <label>Correction category<select name="category" defaultValue={CATEGORIES[0]}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
      <label>Details<textarea name="details" rows={7} required placeholder="Tell us what changed or what is inaccurate." /></label>
      <button className="primary-link" type="submit">Open email draft</button>
      {draftOpened ? <p className="form-note" role="status">Email draft opened. Nothing has been sent yet. Email hello@demeter.guide if your draft did not open.</p> : null}
      <button className="text-link" type="button" onClick={() => void copyCorrection()}>Copy correction</button>
      {copyFailed ? <p role="status">Copying failed. Select the correction details and copy them manually.</p> : null}
      <a className="text-link" href={returnTo}>Return to the listing</a>
    </form>
  );
}
