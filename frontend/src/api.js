
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export async function fetchMessages() {
  try {
    const res = await fetch(`${API_BASE}/api/messages`);
    return await res.json();
  } catch (e) {
    console.warn('fetchMessages error', e);
    return [];
  }
}

export async function postMessage(payload) {
  try {
    const res = await fetch(`${API_BASE}/api/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (e) {
    console.warn('postMessage error', e);
    throw e;
  }
}

export async function getCollegeInfo() {
  try {
    const res = await fetch(`${API_BASE}/api/info`);
    if (!res.ok) throw new Error('failed to fetch info');
    return await res.json();
  } catch (e) {
    console.warn('getCollegeInfo error', e);
    return null;
  }
}

export async function updateCollegeInfo(payload) {
  try {
    const res = await fetch(`${API_BASE}/api/info`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (e) {
    console.warn('updateCollegeInfo error', e);
    throw e;
  }
}
