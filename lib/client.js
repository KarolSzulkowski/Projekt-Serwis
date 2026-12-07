"use client";
import { useEffect, useState } from "react";
import { dayKey } from "./model";
export function useToday() {
  const [today, setToday] = useState(() => dayKey());
  useEffect(() => {
    let timer;
    function syncDay() {
      clearTimeout(timer);
      const now = new Date();
      setToday(dayKey(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = setTimeout(syncDay, midnight - now);
    }
    syncDay();
    window.addEventListener("focus", syncDay);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", syncDay);
    };
  }, []);
  return today;
}
export async function api(url, options = {}) {
  const response = await fetch(url, { cache: "no-store", ...options });
  if (response.status === 401 && url !== "/api/session")
    window.location.replace("/logowanie");
  if (response.status === 204) return null;
  const data = await response
    .json()
    .catch(() => ({ error: "Serwer zwrócił nieczytelną odpowiedź." }));
  if (!response.ok)
    throw Object.assign(
      new Error(data.error || "Nie udało się wykonać operacji."),
      { fields: data.fields, status: response.status },
    );
  return data;
}
export function send(url, method, data) {
  return api(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}
export function useResource(url) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({});
  const key = url + "#" + version;
  useEffect(() => {
    const controller = new AbortController();
    api(url, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ key, error: error.message });
      });
    return () => controller.abort();
  }, [url, key]);
  return {
    ...(state.key === key ? state : {}),
    reload: () => setVersion((v) => v + 1),
  };
}
