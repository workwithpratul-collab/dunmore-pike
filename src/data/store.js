// Enquiries live in this browser only. A real firm swaps this file for calls to its own secure server.
import { samples } from "../domain/cases.js";

const KEY = "dunmore.leads";
/** @typedef {import("../domain/cases.js").Lead} Lead */

/** @returns {Lead[]} */
export function readLeads() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(raw) && raw.every((l) => typeof l?.id === "string" && Array.isArray(l.notes)))
      return raw;
  } catch {
    // Storage may be blocked or damaged. Start fresh.
  }
  const fresh = samples(Date.now());
  saveLeads(fresh);
  return fresh;
}
/** @param {Lead[]} leads */
export function saveLeads(leads) {
  try {
    localStorage.setItem(KEY, JSON.stringify(leads));
  } catch {
    // The desk still works for this visit.
  }
}
export function clearLeads() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}
