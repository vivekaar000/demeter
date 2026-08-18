"use client";

import { FormEvent, useState } from "react";

export function CorrectionForm({ restaurant = "", city = "", returnTo = "/" }: { restaurant?: string; city?: string; returnTo?: string }) {
  const [sent, setSent] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = `Listing correction${restaurant ? `: ${restaurant}` : ""}`;
    const body = [`Restaurant: ${form.get("restaurant") || "Not specified"}`, `City: ${form.get("city") || "Not specified"}`, "", String(form.get("details") || "")].join("\n");
    window.location.href = `mailto:hello@demeter.guide?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }
  return (
    <form className="correction-form" onSubmit={submit}>
      <label>Restaurant<input name="restaurant" defaultValue={restaurant} required /></label>
      <label>City<input name="city" defaultValue={city} required /></label>
      <label>What should we correct?<textarea name="details" rows={7} required placeholder="Tell us what changed or what is inaccurate." /></label>
      <button className="primary-link" type="submit">Open email to send</button>
      {sent && <p className="form-note" role="status">Your email app should open with the correction ready to send. If it does not, email hello@demeter.guide and include the restaurant name and city.</p>}
      <a className="text-link" href={returnTo}>Return to the listing</a>
    </form>
  );
}
