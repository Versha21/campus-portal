/* ================= API CLIENT ================= */

const API_BASE = "/api";
const TOKEN_KEY = "campus_token";
const USER_KEY = "campus_user";

function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
}

function setSession(token, user) {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    }
    if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
}

function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem("campus_auth");
}

function getStoredUser() {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

async function apiRequest(endpoint, options = {}) {
    const {
        method = "GET",
        body = null,
        auth = true,
        handleUnauthorized = true,
        silent = false
    } = options;

    const headers = {
        "Content-Type": "application/json"
    };

    const token = getToken();
    if (auth && token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const config = { method, headers };
    if (body !== null) {
        config.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(`${API_BASE}${endpoint}`, config);
    } catch {
        const netErr = new Error("Unable to reach server. Please check your connection.");
        if (!silent && typeof showToast === "function") {
            showToast(netErr.message, "⚠️");
        }
        throw netErr;
    }

    let payload = {};
    try {
        payload = await response.json();
    } catch {
        payload = { success: false, message: "Invalid server response", data: null };
    }

    if (response.status === 401 && handleUnauthorized) {
        clearSession();
        if (typeof handleSessionExpired === "function") {
            handleSessionExpired(payload.message || "Session expired. Please log in again.");
        }
        const authErr = new Error(payload.message || "Unauthorized");
        authErr.status = 401;
        throw authErr;
    }

    if (!response.ok || payload.success === false) {
        const err = new Error(payload.message || `Request failed (${response.status})`);
        err.status = response.status;
        if (!silent && typeof showToast === "function") {
            showToast(err.message, "⚠️");
        }
        throw err;
    }

    return payload;
}
