const baseUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:5000").replace(/\/$/, "");

export const session = {
  read() {
    try {
      return JSON.parse(localStorage.getItem("lamps91_session")) || null;
    } catch {
      return null;
    }
  },
  save(value) {
    localStorage.setItem("lamps91_session", JSON.stringify(value));
  },
  clear() {
    localStorage.removeItem("lamps91_session");
  },
};

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    const message = typeof data === "object" && data
      ? data.error || data.message || data.msg
      : null;
    throw Object.assign(new Error(message || "Request failed (" + response.status + ")"), {
      status: response.status,
    });
  }
  return data;
}

export async function api(path, { method = "GET", body, auth = true, retry = true, responseType = "json" } = {}) {
  const stored = session.read();
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && stored?.access_token) headers.Authorization = "Bearer " + stored.access_token;
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401 && auth && retry && stored?.refresh_token) {
    const refreshed = await fetch(baseUrl + "/refresh", {
      method: "POST",
      headers: { Authorization: "Bearer " + stored.refresh_token },
    });
    if (refreshed.ok) {
      const data = await refreshed.json();
      session.save({ ...stored, access_token: data.access_token });
      return api(path, { method, body, auth, retry: false, responseType });
    }
  }
  if (response.status === 401 && auth) {
    session.clear();
    window.dispatchEvent(new Event("lamps91:session-expired"));
  }
  if (response.ok && responseType === "blob") return response.blob();
  return readResponse(response);
}
