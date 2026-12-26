import { useState, useEffect } from "react";
const prefix = "pahaeOS.v2.";
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    if (value === undefined) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {}
}
export function useStored(key, fallback) {
  const [value, set] = useState(() => (key ? read(key, fallback) : fallback));
  useEffect(() => {
    if (key) save(key, value);
  }, [key, value]);
  return [value, set];
}
