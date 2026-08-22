"use client";

import { useState } from "react";
import { addShortlistItem, readShortlist, writeShortlist } from "@/lib/demeter/shortlist";

export function ShortlistButton({ citySlug, restaurantSlug }: { citySlug: string; restaurantSlug: string }) {
  const [saved, setSaved] = useState(false);
  const [limitMessage, setLimitMessage] = useState("");

  function save() {
    const state = readShortlist(window.localStorage);
    if (state.restaurantSlugs.length >= 4 && !state.restaurantSlugs.includes(restaurantSlug)) {
      setLimitMessage("Shortlist is full. Remove a restaurant before adding another.");
      return;
    }
    writeShortlist(window.localStorage, addShortlistItem({ ...state, citySlug }, restaurantSlug));
    setSaved(true);
    setLimitMessage("");
  }

  return (
    <div>
      <button className="text-link" type="button" aria-pressed={saved} onClick={save} disabled={saved}>{saved ? "Saved to shortlist" : "Save to shortlist"}</button>
      {limitMessage ? <p role="status">{limitMessage}</p> : null}
    </div>
  );
}
