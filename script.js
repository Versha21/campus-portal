/* ================= STORAGE KEYS ================= */

const STORAGE = {
    theme: "campus_theme",
    notificationsEnabled: "notifications_enabled"
};


/* ================= HELPERS ================= */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getInitials(name) {
    if (!name || typeof name !== "string") return "CC";
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "CC";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getFirstName(name) {
    if (!name || typeof name !== "string") return "User";
    return name.trim().split(/\s+/)[0] || "User";
}

function formatDate(isoOrString) {
    if (!isoOrString) return "";
    const parsed = new Date(isoOrString);
    if (Number.isNaN(parsed.getTime())) return String(isoOrString);
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric"
    });
}


/* ================= APP STATE ================= */

let currentUser = null;

let appData = {
    notices: [],
    events: [],
    resources: [],
    announcements: [],
    notifications: [],
    complaints: [],
    adminComplaints: [],
    loading: false
};

let state = {
    page: "overview",
    noticeFilter: "All",
    noticeSearch: "",
    eventSearch: "",
    eventCategory: "All",
    complaintSearch: "",
    adminTab: "complaints",
    adminEditingId: null
};


/* ============================================================
   AUTH & SESSION UI
   ============================================================ */

function isAuthenticated() {
    return Boolean(getToken() && currentUser);
}

function showDashboard() {
    $("#authScreen").setAttribute("hidden", "");
    $("#dashboardApp").removeAttribute("hidden");
}

function showLoginScreen() {
    $("#dashboardApp").setAttribute("hidden", "");
    $("#authScreen").removeAttribute("hidden");
}

function setAuthMode(mode) {
    const isRegister = mode === "register";
    $("#loginForm").hidden = isRegister;
    $("#registerForm").hidden = !isRegister;

    $("#showLoginTab").classList.toggle("active", !isRegister);
    $("#showRegisterTab").classList.toggle("active", isRegister);

    $("#authCardAvatar").textContent = isRegister ? "🎓" : "👋";
    $("#authCardTitle").textContent = isRegister ? "Create account" : "Welcome back";
    $("#authCardSubtitle").textContent = isRegister
        ? "Sign up to access your campus dashboard."
        : "Login to access your campus dashboard.";

    $("#authSwitchPrompt").textContent = isRegister
        ? "Already have an account?"
        : "New to Campus Connect?";
    $("#authSwitchBtn").textContent = isRegister ? "Login here" : "Register instantly";

    $("#loginMessage").textContent = "";
    $("#registerMessage").textContent = "";
}

function updateUserUI() {
    if (!currentUser) return;

    const initials = getInitials(currentUser.name);
    const roleLabel = currentUser.role === "admin" ? "Admin" : "Student";
    const deptText = currentUser.department ? `${roleLabel} • ${currentUser.department}` : roleLabel;

    $("#sidebarAvatar").textContent = initials;
    $("#sidebarUserName").textContent = currentUser.name;
    $("#sidebarUserRole").textContent = deptText;

    $("#topbarAvatar").textContent = initials;
    $("#topbarUserName").textContent = currentUser.name;
    $("#topbarUserRole").textContent = roleLabel;

    const isAdmin = currentUser.role === "admin";
    const adminNav = $("#adminNavItem");
    if (adminNav) {
        adminNav.hidden = !isAdmin;
    }

    if (state.page === "overview") {
        $("#pageTitle").textContent = `Welcome, ${getFirstName(currentUser.name)} 👋`;
    }
}

function handleSessionExpired(message) {
    currentUser = null;
    appData = {
        notices: [],
        events: [],
        resources: [],
        announcements: [],
        notifications: [],
        complaints: [],
        adminComplaints: [],
        loading: false
    };
    closeDropdowns();
    closeSidebar();
    $$(".modal.open").forEach((m) => m.classList.remove("open"));
    showLoginScreen();
    history.replaceState(
        { page: "login", dashboard: false },
        "",
        window.location.pathname + window.location.search
    );
    if (message) {
        showToast(message, "⚠️");
    }
}


/* ============================================================
   DATA LOADING
   ============================================================ */

async function loadAllDashboardData() {
    appData.loading = true;
    renderLoadingStates();

    try {
        const requests = [
            apiRequest("/notices"),
            apiRequest("/events"),
            apiRequest("/complaints/mine"),
            apiRequest("/resources"),
            apiRequest("/announcements"),
            apiRequest("/notifications")
        ];

        if (currentUser?.role === "admin") {
            requests.push(apiRequest("/complaints"));
        }

        const results = await Promise.all(requests);

        appData.notices = results[0].data || [];
        appData.events = results[1].data || [];
        appData.complaints = results[2].data || [];
        appData.resources = results[3].data || [];
        appData.announcements = results[4].data || [];
        appData.notifications = results[5].data || [];
        appData.adminComplaints = results[6] ? (results[6].data || []) : [];
    } catch (error) {
        if (error.status !== 401) {
            showToast(error.message || "Failed to load campus data", "⚠️");
        }
    } finally {
        appData.loading = false;
        renderAllSections();
    }
}

function renderLoadingStates() {
    const loadingHtml = `<div class="loading-state">Loading...</div>`;
    if ($("#overviewNotices")) $("#overviewNotices").innerHTML = loadingHtml;
    if ($("#overviewEvents")) $("#overviewEvents").innerHTML = loadingHtml;
    if ($("#noticeList")) $("#noticeList").innerHTML = loadingHtml;
    if ($("#eventList")) $("#eventList").innerHTML = loadingHtml;
    if ($("#complaintList")) $("#complaintList").innerHTML = loadingHtml;
    if ($("#resourceGrid")) $("#resourceGrid").innerHTML = loadingHtml;
    if ($("#announcementList")) $("#announcementList").innerHTML = loadingHtml;
}

function renderAllSections() {
    renderNotifications();
    renderOverview();
    renderNotices();
    renderEvents();
    renderComplaints();
    renderResources();
    renderAnnouncements();
    if (currentUser?.role === "admin") {
        renderAdminPanel();
    }
}


/* ============================================================
   THEME
   ============================================================ */

function applyTheme() {
    const theme = localStorage.getItem(STORAGE.theme) || "light";
    document.body.classList.toggle("dark", theme === "dark");
    updateThemeSwitch();
}

function setTheme() {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");
    localStorage.setItem(STORAGE.theme, isDark ? "dark" : "light");
    updateThemeSwitch();
    showToast(
        isDark ? "Dark mode enabled" : "Light mode enabled",
        isDark ? "🌙" : "☀️"
    );
}

function updateThemeSwitch() {
    const isDark = document.body.classList.contains("dark");
    const switchElement = $("#themeSwitch");
    if (switchElement) {
        switchElement.classList.toggle("dark", isDark);
    }
}


/* ============================================================
   TOAST
   ============================================================ */

let toastTimer = null;

function showToast(message, icon = "✓") {
    const toast = $("#toast");
    if (!toast) return;

    $("#toastMessage").textContent = message;
    $("#toastIcon").textContent = icon;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2600);
}


/* ============================================================
   SIDEBAR & DROPDOWNS
   ============================================================ */

function openSidebar() {
    $("#sidebar").classList.add("open");
    $("#sidebarOverlay").classList.add("open");
}

function closeSidebar() {
    $("#sidebar").classList.remove("open");
    $("#sidebarOverlay").classList.remove("open");
}

function closeDropdowns() {
    $("#notificationDropdown")?.classList.remove("open");
    $("#profileDropdown")?.classList.remove("open");
}


/* ============================================================
   PAGE NAVIGATION + BROWSER HISTORY
   ============================================================ */

function getValidPages() {
    const pages = [
        "overview",
        "notices",
        "events",
        "complaints",
        "resources",
        "announcements",
        "help"
    ];
    if (currentUser?.role === "admin") {
        pages.push("admin");
    }
    return pages;
}

function navigate(page, addHistory = true) {
    const validPages = getValidPages();
    if (!validPages.includes(page)) {
        page = "overview";
    }

    state.page = page;

    $$(".page").forEach((section) => {
        section.classList.toggle("active-page", section.id === `page-${page}`);
    });

    $$(".nav-item[data-page]").forEach((button) => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    const firstName = getFirstName(currentUser?.name);
    const titles = {
        overview: `Welcome, ${firstName} 👋`,
        notices: "Notices & updates",
        events: "Events & activities",
        complaints: "Complaints & tracking",
        resources: "Learning resources",
        announcements: "Announcements",
        help: "Help & support",
        admin: "Admin control panel"
    };

    $("#pageTitle").textContent = titles[page] || titles.overview;

    if (addHistory) {
        const currentPage = history.state?.page;
        if (currentPage !== page) {
            history.pushState({ page, dashboard: true }, "", `#${page}`);
        }
    }

    closeDropdowns();
    closeSidebar();

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function initializeHistory() {
    let currentHash = window.location.hash.replace("#", "").trim();
    const validPages = getValidPages();

    if (!validPages.includes(currentHash)) {
        currentHash = "overview";
    }

    history.replaceState({ page: currentHash, dashboard: true }, "", `#${currentHash}`);
    navigate(currentHash, false);
}

function handleBrowserNavigation() {
    if (!isAuthenticated()) {
        showLoginScreen();
        return;
    }

    let page = history.state?.page;
    const validPages = getValidPages();

    if (!validPages.includes(page)) {
        page = window.location.hash.replace("#", "").trim();
    }

    if (!validPages.includes(page)) {
        history.pushState({ page: "overview", dashboard: true }, "", "#overview");
        navigate("overview", false);
        return;
    }

    navigate(page, false);
}


/* ============================================================
   NOTIFICATIONS
   ============================================================ */

function renderNotifications() {
    const enabled = localStorage.getItem(STORAGE.notificationsEnabled) !== "false";
    const list = $("#notificationList");
    const badge = $("#notificationBadge");
    if (!list || !badge) return;

    if (!enabled) {
        list.innerHTML = `
            <div class="notification-item">
                <div class="n-icon">🔕</div>
                <div>
                    <strong>Notifications disabled</strong>
                    <p>Enable notifications from Settings.</p>
                </div>
            </div>
        `;
        badge.style.display = "none";
        return;
    }

    if (appData.notifications.length === 0) {
        list.innerHTML = `
            <div class="notification-item">
                <div class="n-icon">🔔</div>
                <div>
                    <strong>All caught up</strong>
                    <p>No notifications at the moment.</p>
                </div>
            </div>
        `;
        badge.style.display = "none";
        return;
    }

    list.innerHTML = appData.notifications.map((notification) => `
        <div class="notification-item">
            <div class="n-icon">${escapeHtml(notification.icon || "🔔")}</div>
            <div>
                <strong>${escapeHtml(notification.title)}</strong>
                <p>${escapeHtml(notification.text)}</p>
            </div>
        </div>
    `).join("");

    const unreadCount = appData.notifications.filter((n) => !n.isRead).length;
    if (unreadCount > 0) {
        badge.textContent = String(unreadCount);
        badge.style.display = "grid";
    } else {
        badge.style.display = "none";
    }
}


/* ============================================================
   OVERVIEW
   ============================================================ */

function renderOverview() {
    const overviewNotices = $("#overviewNotices");
    if (overviewNotices) {
        if (appData.notices.length === 0) {
            overviewNotices.innerHTML = `<div class="empty-state">No notices available yet.</div>`;
        } else {
            overviewNotices.innerHTML = appData.notices.slice(0, 4).map((notice) => `
                <div class="notice-row" data-notice-id="${escapeHtml(notice._id)}">
                    <div class="notice-icon">${escapeHtml(notice.icon || "📢")}</div>
                    <div class="notice-row-content">
                        <strong>${escapeHtml(notice.title)}</strong>
                        <p>${escapeHtml(notice.category)}</p>
                    </div>
                    <span class="notice-date">${escapeHtml(notice.date || formatDate(notice.createdAt))}</span>
                </div>
            `).join("");
        }
    }

    if ($("#sidebarNoticesCount")) {
        $("#sidebarNoticesCount").textContent = String(appData.notices.length);
    }
    if ($("#statNotices")) {
        $("#statNotices").textContent = String(appData.notices.length);
    }
    if ($("#statEvents")) {
        $("#statEvents").textContent = String(appData.events.length);
    }
    if ($("#statComplaints")) {
        $("#statComplaints").textContent = String(appData.complaints.length);
    }
    if ($("#statComplaintsSub")) {
        const inProgressCount = appData.complaints.filter((c) => c.status === "In Progress").length;
        $("#statComplaintsSub").textContent = `${inProgressCount} in progress`;
    }
    if ($("#statResources")) {
        $("#statResources").textContent = String(appData.resources.length);
    }

    if ($("#overviewEvents")) {
        if (appData.events.length === 0) {
            $("#overviewEvents").innerHTML = `<div class="empty-state">No upcoming events.</div>`;
        } else {
            $("#overviewEvents").innerHTML = appData.events.slice(0, 3).map(eventCard).join("");
        }
    }

    bindDynamicButtons();
}


/* ============================================================
   NOTICES
   ============================================================ */

function renderNotices() {
    const search = state.noticeSearch.toLowerCase();

    const filtered = appData.notices.filter((notice) => {
        const matchesCategory =
            state.noticeFilter === "All" || notice.category === state.noticeFilter;
        const matchesSearch =
            notice.title.toLowerCase().includes(search) ||
            notice.text.toLowerCase().includes(search);
        return matchesCategory && matchesSearch;
    });

    const container = $("#noticeList");
    if (!container) return;

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="panel">
                <div class="empty-state">No notices found.</div>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map((notice) => `
        <article class="notice-card" data-notice-open="${escapeHtml(notice._id)}">
            <div class="notice-icon">${escapeHtml(notice.icon || "📢")}</div>
            <div class="notice-card-content">
                <div class="notice-card-top">
                    <span class="category-badge">${escapeHtml(notice.category)}</span>
                    <span class="notice-date">${escapeHtml(notice.date || formatDate(notice.createdAt))}</span>
                </div>
                <h3>${escapeHtml(notice.title)}</h3>
                <p>${escapeHtml(notice.text)}</p>
            </div>
        </article>
    `).join("");

    bindDynamicButtons();
}


/* ============================================================
   EVENTS
   ============================================================ */

function eventCard(event) {
    const registered = Boolean(event.isRegistered);
    const remainingSeats = typeof event.remainingSeats === "number"
        ? event.remainingSeats
        : Math.max(0, (event.seats || 0) - (event.registeredCount || 0));
    const isFull = remainingSeats <= 0 && !registered;

    return `
        <article class="event-card">
            <div class="event-image">${escapeHtml(event.icon || "📅")}</div>
            <div class="event-body">
                <div class="event-meta">
                    <span>${escapeHtml(event.category)}</span>
                    <span>${escapeHtml(event.date)}</span>
                </div>
                <h3>${escapeHtml(event.title)}</h3>
                <p>${escapeHtml(event.description)}</p>
                <div class="event-footer">
                    <span class="register-count">
                        ${escapeHtml(event.time)} • ${escapeHtml(event.place)} • ${remainingSeats}/${escapeHtml(event.seats)} seats
                    </span>
                    <button
                        class="event-register ${registered ? "registered" : ""}"
                        data-register="${escapeHtml(event._id)}"
                        ${isFull ? "disabled" : ""}
                    >
                        ${registered ? "Registered ✓" : isFull ? "Full" : "Register"}
                    </button>
                </div>
            </div>
        </article>
    `;
}

function renderEvents() {
    const search = state.eventSearch.toLowerCase();

    const filtered = appData.events.filter((event) => {
        const matchesSearch =
            event.title.toLowerCase().includes(search) ||
            event.description.toLowerCase().includes(search);
        const matchesCategory =
            state.eventCategory === "All" || event.category === state.eventCategory;
        return matchesSearch && matchesCategory;
    });

    if ($("#eventList")) {
        if (filtered.length === 0) {
            $("#eventList").innerHTML = `<div class="panel empty-state" style="grid-column:1/-1">No events found.</div>`;
        } else {
            $("#eventList").innerHTML = filtered.map(eventCard).join("");
        }
    }

    if ($("#overviewEvents")) {
        if (appData.events.length === 0) {
            $("#overviewEvents").innerHTML = `<div class="empty-state">No upcoming events.</div>`;
        } else {
            $("#overviewEvents").innerHTML = appData.events.slice(0, 3).map(eventCard).join("");
        }
    }

    if ($("#statEvents")) {
        $("#statEvents").textContent = String(appData.events.length);
    }

    bindDynamicButtons();
}


/* ============================================================
   COMPLAINTS
   ============================================================ */

function renderComplaints() {
    const data = appData.complaints;
    const search = state.complaintSearch.toLowerCase();

    const filtered = data.filter((complaint) => {
        const code = (complaint.complaintCode || complaint._id || "").toLowerCase();
        return (
            complaint.title.toLowerCase().includes(search) ||
            code.includes(search) ||
            complaint.category.toLowerCase().includes(search)
        );
    });

    const container = $("#complaintList");
    if (!container) return;

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state">No complaints found.</div>`;
    } else {
        container.innerHTML = filtered.map((complaint) => {
            const statusClass = complaint.status === "Resolved"
                ? "resolved"
                : complaint.status === "Pending"
                ? "pending"
                : "progress";
            const code = complaint.complaintCode || complaint._id;

            return `
                <div class="complaint-row">
                    <div class="complaint-title">
                        <strong>${escapeHtml(complaint.title)}</strong>
                        <small>${escapeHtml(code)} • ${escapeHtml(complaint.category)}</small>
                    </div>
                    <span class="status ${statusClass}">${escapeHtml(complaint.status)}</span>
                    <span class="complaint-date">${escapeHtml(formatDate(complaint.createdAt))}</span>
                    <button
                        type="button"
                        class="complaint-details-btn"
                        data-complaint-detail="${escapeHtml(complaint._id)}"
                    >
                        View details →
                    </button>
                </div>
            `;
        }).join("");
    }

    const total = data.length;
    const pending = data.filter((c) => c.status === "Pending").length;
    const progress = data.filter((c) => c.status === "In Progress").length;
    const resolved = data.filter((c) => c.status === "Resolved").length;

    if ($("#complaintTotal")) $("#complaintTotal").textContent = String(total);
    if ($("#complaintPending")) $("#complaintPending").textContent = String(pending);
    if ($("#complaintProgress")) $("#complaintProgress").textContent = String(progress);
    if ($("#complaintResolved")) $("#complaintResolved").textContent = String(resolved);
    if ($("#statComplaints")) $("#statComplaints").textContent = String(total);
    if ($("#statComplaintsSub")) $("#statComplaintsSub").textContent = `${progress} in progress`;

    bindDynamicButtons();
}


/* ============================================================
   RESOURCES
   ============================================================ */

function renderResources() {
    const container = $("#resourceGrid");
    if (!container) return;

    if (appData.resources.length === 0) {
        container.innerHTML = `<div class="panel empty-state" style="grid-column:1/-1">No resources available yet.</div>`;
        return;
    }

    container.innerHTML = appData.resources.map((resource) => `
        <article class="resource-card">
            <div class="resource-icon">${escapeHtml(resource.icon || "📘")}</div>
            <h3>${escapeHtml(resource.title)}</h3>
            <p>${escapeHtml(resource.text)}</p>
            <button data-resource-id="${escapeHtml(resource._id)}">
                ${escapeHtml(resource.action)} →
            </button>
        </article>
    `).join("");

    $$("[data-resource-id]").forEach((button) => {
        button.addEventListener("click", () => {
            const resItem = appData.resources.find((r) => r._id === button.dataset.resourceId);
            if (!resItem) return;

            if (/^https?:\/\//i.test(resItem.url || "")) {
                window.open(resItem.url, "_blank", "noopener,noreferrer");
                showToast(`${resItem.title} opened`, "📚");
            } else {
                showToast("Resource link is unavailable", "⚠️");
            }
        });
    });
}


/* ============================================================
   ANNOUNCEMENTS
   ============================================================ */

function renderAnnouncements() {
    const container = $("#announcementList");
    if (!container) return;

    if (appData.announcements.length === 0) {
        container.innerHTML = `<div class="panel empty-state">No announcements yet.</div>`;
        return;
    }

    container.innerHTML = appData.announcements.map((item) => `
        <article class="announcement-item">
            <div class="announcement-icon">${escapeHtml(item.icon || "📢")}</div>
            <div>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.text)}</p>
            </div>
            <time>${escapeHtml(item.date || formatDate(item.createdAt))}</time>
        </article>
    `).join("");
}


/* ============================================================
   MODALS & DETAIL VIEWS
   ============================================================ */

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add("open");
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove("open");
}

function openNotice(id) {
    const notice = appData.notices.find((item) => item._id === id);
    if (!notice) return;

    $("#detailModalIcon").textContent = notice.icon || "📢";
    $("#detailModalCategory").textContent = notice.category;
    $("#detailModalTitle").textContent = notice.title;
    $("#detailModalSubtitle").textContent = `Published: ${notice.date || formatDate(notice.createdAt)}`;

    $("#detailModalBody").innerHTML = `
        <div>
            <small>Category</small>
            <strong>${escapeHtml(notice.category)}</strong>
        </div>
        <div>
            <small>Published</small>
            <strong>${escapeHtml(notice.date || formatDate(notice.createdAt))}</strong>
        </div>
        <div style="grid-column:1/-1">
            <small>Notice Details</small>
            <strong>${escapeHtml(notice.text)}</strong>
        </div>
    `;

    openModal("detailModal");
}

function openComplaintDetail(id) {
    const complaint = appData.complaints.find((item) => item._id === id);
    if (!complaint) return;

    $("#detailModalIcon").textContent = "🛠️";
    $("#detailModalCategory").textContent = complaint.category;
    $("#detailModalTitle").textContent = complaint.title;
    $("#detailModalSubtitle").textContent = `${complaint.complaintCode || complaint._id} • Submitted ${formatDate(complaint.createdAt)}`;

    $("#detailModalBody").innerHTML = `
        <div>
            <small>Status</small>
            <strong>${escapeHtml(complaint.status)}</strong>
        </div>
        <div>
            <small>Category</small>
            <strong>${escapeHtml(complaint.category)}</strong>
        </div>
        <div style="grid-column:1/-1">
            <small>Description</small>
            <strong>${escapeHtml(complaint.description)}</strong>
        </div>
        <div style="grid-column:1/-1">
            <small>Admin Remark</small>
            <strong>${escapeHtml(complaint.adminRemark || "No admin remark yet.")}</strong>
        </div>
    `;

    openModal("detailModal");
}


/* ============================================================
   PROFILE MODAL
   ============================================================ */

function setProfileModalTab(tab) {
    $$("#profileTabs .filter-pill").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.profileTab === tab);
    });

    $("#profileViewPane").hidden = tab !== "view";
    $("#profileEditForm").hidden = tab !== "edit";
    $("#passwordChangeForm").hidden = tab !== "password";

    $("#profileEditMessage").textContent = "";
    $("#passwordChangeMessage").textContent = "";
}

function restoreProfileModal() {
    if (!currentUser) return;

    const initials = getInitials(currentUser.name);
    const roleLabel = currentUser.role === "admin" ? "Admin" : "Student";

    $("#profileModalAvatar").textContent = initials;
    $("#profileModalName").textContent = currentUser.name;
    $("#profileModalSubtitle").textContent = currentUser.department
        ? `${currentUser.department} • ${roleLabel}`
        : roleLabel;

    $("#profileDetailsGrid").innerHTML = `
        <div>
            <small>Email</small>
            <strong>${escapeHtml(currentUser.email)}</strong>
        </div>
        <div>
            <small>Year / Semester</small>
            <strong>${escapeHtml(currentUser.year || "Not set")}</strong>
        </div>
        <div>
            <small>Department</small>
            <strong>${escapeHtml(currentUser.department || "Not set")}</strong>
        </div>
        <div>
            <small>Phone</small>
            <strong>${escapeHtml(currentUser.phone || "Not set")}</strong>
        </div>
    `;

    $("#editProfileName").value = currentUser.name || "";
    $("#editProfileDept").value = currentUser.department || "";
    $("#editProfileYear").value = currentUser.year || "";
    $("#editProfilePhone").value = currentUser.phone || "";

    setProfileModalTab("view");
}


/* ============================================================
   DYNAMIC BUTTONS
   ============================================================ */

function bindDynamicButtons() {
    $$("[data-register]").forEach((button) => {
        button.onclick = async () => {
            const eventId = button.dataset.register;
            const selectedEvent = appData.events.find((e) => e._id === eventId);
            if (!selectedEvent) return;

            button.disabled = true;
            try {
                if (!selectedEvent.isRegistered) {
                    const res = await apiRequest(`/events/${eventId}/register`, {
                        method: "POST"
                    });
                    const updated = res.data?.event;
                    if (updated) {
                        Object.assign(selectedEvent, updated);
                    } else {
                        selectedEvent.isRegistered = true;
                        selectedEvent.registeredCount = (selectedEvent.registeredCount || 0) + 1;
                        selectedEvent.remainingSeats = res.data?.remainingSeats ?? Math.max(0, selectedEvent.seats - selectedEvent.registeredCount);
                    }
                    showToast(`Registered for ${selectedEvent.title}`, "✓");
                } else {
                    const res = await apiRequest(`/events/${eventId}/register`, {
                        method: "DELETE"
                    });
                    const updated = res.data?.event;
                    if (updated) {
                        Object.assign(selectedEvent, updated);
                    } else {
                        selectedEvent.isRegistered = false;
                        selectedEvent.registeredCount = Math.max(0, (selectedEvent.registeredCount || 1) - 1);
                        selectedEvent.remainingSeats = res.data?.remainingSeats ?? Math.max(0, selectedEvent.seats - selectedEvent.registeredCount);
                    }
                    showToast("Registration cancelled", "↩");
                }
                renderEvents();
            } catch {
                button.disabled = false;
            }
        };
    });

    $$("[data-notice-open]").forEach((card) => {
        card.onclick = () => openNotice(card.dataset.noticeOpen);
    });

    $$("[data-notice-id]").forEach((row) => {
        row.onclick = () => openNotice(row.dataset.noticeId);
    });

    $$("[data-complaint-detail]").forEach((btn) => {
        btn.onclick = () => openComplaintDetail(btn.dataset.complaintDetail);
    });
}


/* ============================================================
   ADMIN PANEL (PHASE 4)
   ============================================================ */

function renderAdminPanel() {
    if (currentUser?.role !== "admin") return;

    const tab = state.adminTab;
    $$("#adminTabs .filter-pill").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.adminTab === tab);
    });

    const addBtn = $("#adminAddBtn");
    if (addBtn) {
        const labels = {
            notices: "+ Add Notice",
            events: "+ Add Event",
            announcements: "+ Add Announcement",
            resources: "+ Add Resource"
        };
        if (labels[tab]) {
            addBtn.hidden = false;
            addBtn.textContent = labels[tab];
        } else {
            addBtn.hidden = true;
        }
    }

    const container = $("#adminPanelContent");
    if (!container) return;

    if (tab === "complaints") {
        if (appData.adminComplaints.length === 0) {
            container.innerHTML = `<div class="empty-state">No student complaints submitted yet.</div>`;
            return;
        }
        container.innerHTML = `
            <div class="admin-list">
                ${appData.adminComplaints.map((c) => `
                    <div class="admin-item">
                        <div class="admin-item-info">
                            <strong>${escapeHtml(c.title)} (${escapeHtml(c.complaintCode || c._id)})</strong>
                            <small>
                                By: ${escapeHtml(c.user?.name || "Student")} (${escapeHtml(c.user?.email || "")}) •
                                ${escapeHtml(c.category)} • ${escapeHtml(formatDate(c.createdAt))}
                            </small>
                            <p>${escapeHtml(c.description)}</p>
                            <div class="admin-complaint-controls">
                                <select data-admin-status="${escapeHtml(c._id)}">
                                    <option value="Pending" ${c.status === "Pending" ? "selected" : ""}>Pending</option>
                                    <option value="In Progress" ${c.status === "In Progress" ? "selected" : ""}>In Progress</option>
                                    <option value="Resolved" ${c.status === "Resolved" ? "selected" : ""}>Resolved</option>
                                </select>
                                <input
                                    type="text"
                                    data-admin-remark="${escapeHtml(c._id)}"
                                    value="${escapeHtml(c.adminRemark || "")}"
                                    placeholder="Admin remark..."
                                >
                                <button
                                    type="button"
                                    class="admin-btn"
                                    data-save-complaint="${escapeHtml(c._id)}"
                                >
                                    Update Status
                                </button>
                            </div>
                        </div>
                    </div>
                `).join("")}
            </div>
        `;
        bindAdminActions();
        return;
    }

    if (tab === "notices") {
        if (appData.notices.length === 0) {
            container.innerHTML = `<div class="empty-state">No notices yet.</div>`;
            return;
        }
        container.innerHTML = `
            <div class="admin-list">
                ${appData.notices.map((n) => `
                    <div class="admin-item">
                        <div class="admin-item-info">
                            <strong>${escapeHtml(n.icon || "📢")} ${escapeHtml(n.title)}</strong>
                            <small>${escapeHtml(n.category)} • ${escapeHtml(n.date || formatDate(n.createdAt))}</small>
                            <p>${escapeHtml(n.text)}</p>
                        </div>
                        <div class="admin-item-actions">
                            <button type="button" class="admin-btn" data-admin-edit="notices" data-id="${escapeHtml(n._id)}">Edit</button>
                            <button type="button" class="admin-btn danger" data-admin-delete="notices" data-id="${escapeHtml(n._id)}">Delete</button>
                        </div>
                    </div>
                `).join("")}
            </div>
        `;
        bindAdminActions();
        return;
    }

    if (tab === "events") {
        if (appData.events.length === 0) {
            container.innerHTML = `<div class="empty-state">No events yet.</div>`;
            return;
        }
        container.innerHTML = `
            <div class="admin-list">
                ${appData.events.map((e) => `
                    <div class="admin-item">
                        <div class="admin-item-info">
                            <strong>${escapeHtml(e.icon || "📅")} ${escapeHtml(e.title)} (${escapeHtml(e.eventCode)})</strong>
                            <small>${escapeHtml(e.category)} • ${escapeHtml(e.date)} at ${escapeHtml(e.time)} • ${escapeHtml(e.place)} • Seats: ${escapeHtml(e.registeredCount || 0)}/${escapeHtml(e.seats)}</small>
                            <p>${escapeHtml(e.description)}</p>
                        </div>
                        <div class="admin-item-actions">
                            <button type="button" class="admin-btn" data-admin-edit="events" data-id="${escapeHtml(e._id)}">Edit</button>
                            <button type="button" class="admin-btn danger" data-admin-delete="events" data-id="${escapeHtml(e._id)}">Delete</button>
                        </div>
                    </div>
                `).join("")}
            </div>
        `;
        bindAdminActions();
        return;
    }

    if (tab === "announcements") {
        if (appData.announcements.length === 0) {
            container.innerHTML = `<div class="empty-state">No announcements yet.</div>`;
            return;
        }
        container.innerHTML = `
            <div class="admin-list">
                ${appData.announcements.map((a) => `
                    <div class="admin-item">
                        <div class="admin-item-info">
                            <strong>${escapeHtml(a.icon || "📢")} ${escapeHtml(a.title)}</strong>
                            <small>${escapeHtml(a.date || formatDate(a.createdAt))}</small>
                            <p>${escapeHtml(a.text)}</p>
                        </div>
                        <div class="admin-item-actions">
                            <button type="button" class="admin-btn" data-admin-edit="announcements" data-id="${escapeHtml(a._id)}">Edit</button>
                            <button type="button" class="admin-btn danger" data-admin-delete="announcements" data-id="${escapeHtml(a._id)}">Delete</button>
                        </div>
                    </div>
                `).join("")}
            </div>
        `;
        bindAdminActions();
        return;
    }

    if (tab === "resources") {
        if (appData.resources.length === 0) {
            container.innerHTML = `<div class="empty-state">No resources yet.</div>`;
            return;
        }
        container.innerHTML = `
            <div class="admin-list">
                ${appData.resources.map((r) => `
                    <div class="admin-item">
                        <div class="admin-item-info">
                            <strong>${escapeHtml(r.icon || "📘")} ${escapeHtml(r.title)}</strong>
                            <small>${escapeHtml(r.action)} • ${escapeHtml(r.url)}</small>
                            <p>${escapeHtml(r.text)}</p>
                        </div>
                        <div class="admin-item-actions">
                            <button type="button" class="admin-btn" data-admin-edit="resources" data-id="${escapeHtml(r._id)}">Edit</button>
                            <button type="button" class="admin-btn danger" data-admin-delete="resources" data-id="${escapeHtml(r._id)}">Delete</button>
                        </div>
                    </div>
                `).join("")}
            </div>
        `;
        bindAdminActions();
    }
}

function bindAdminActions() {
    $$("[data-save-complaint]").forEach((btn) => {
        btn.onclick = async () => {
            const id = btn.dataset.saveComplaint;
            const statusEl = $(`[data-admin-status="${id}"]`);
            const remarkEl = $(`[data-admin-remark="${id}"]`);
            if (!statusEl) return;

            btn.disabled = true;
            try {
                await apiRequest(`/complaints/${id}/status`, {
                    method: "PATCH",
                    body: {
                        status: statusEl.value,
                        adminRemark: remarkEl ? remarkEl.value.trim() : ""
                    }
                });
                showToast("Complaint updated", "✓");
                await loadAllDashboardData();
            } finally {
                btn.disabled = false;
            }
        };
    });

    $$("[data-admin-edit]").forEach((btn) => {
        btn.onclick = () => {
            openAdminCrudModal(btn.dataset.adminEdit, btn.dataset.id);
        };
    });

    $$("[data-admin-delete]").forEach((btn) => {
        btn.onclick = async () => {
            const type = btn.dataset.adminDelete;
            const id = btn.dataset.id;
            btn.disabled = true;
            try {
                await apiRequest(`/${type}/${id}`, { method: "DELETE" });
                showToast("Item deleted", "✓");
                await loadAllDashboardData();
            } catch {
                btn.disabled = false;
            }
        };
    });
}

function openAdminCrudModal(type, id = null) {
    state.adminEditingId = id;
    const isEdit = Boolean(id);
    const fieldsEl = $("#adminModalFields");
    $("#adminModalMessage").textContent = "";

    let item = {};
    if (isEdit) {
        item = (appData[type] || []).find((x) => x._id === id) || {};
    }

    if (type === "notices") {
        $("#adminModalTitle").textContent = isEdit ? "Edit Notice" : "Add Notice";
        fieldsEl.innerHTML = `
            <label>Icon (emoji)</label>
            <input name="icon" value="${escapeHtml(item.icon || "📢")}" placeholder="📢">
            <label>Title</label>
            <input name="title" value="${escapeHtml(item.title || "")}" required>
            <label>Category</label>
            <select name="category" required>
                <option value="Academic" ${item.category === "Academic" ? "selected" : ""}>Academic</option>
                <option value="Events" ${item.category === "Events" ? "selected" : ""}>Events</option>
                <option value="Exam" ${item.category === "Exam" ? "selected" : ""}>Exam</option>
                <option value="General" ${item.category === "General" ? "selected" : ""}>General</option>
            </select>
            <label>Text</label>
            <textarea name="text" rows="4" required>${escapeHtml(item.text || "")}</textarea>
        `;
    } else if (type === "events") {
        $("#adminModalTitle").textContent = isEdit ? "Edit Event" : "Add Event";
        fieldsEl.innerHTML = `
            <label>Event Code</label>
            <input name="eventCode" value="${escapeHtml(item.eventCode || "")}" placeholder="EV107" required>
            <label>Icon (emoji)</label>
            <input name="icon" value="${escapeHtml(item.icon || "📅")}" placeholder="📅">
            <label>Title</label>
            <input name="title" value="${escapeHtml(item.title || "")}" required>
            <label>Category</label>
            <select name="category" required>
                <option value="Workshop" ${item.category === "Workshop" ? "selected" : ""}>Workshop</option>
                <option value="Competition" ${item.category === "Competition" ? "selected" : ""}>Competition</option>
                <option value="Cultural" ${item.category === "Cultural" ? "selected" : ""}>Cultural</option>
                <option value="Sports" ${item.category === "Sports" ? "selected" : ""}>Sports</option>
            </select>
            <label>Date</label>
            <input name="date" value="${escapeHtml(item.date || "")}" placeholder="Oct 05" required>
            <label>Time</label>
            <input name="time" value="${escapeHtml(item.time || "")}" placeholder="10:00 AM" required>
            <label>Place</label>
            <input name="place" value="${escapeHtml(item.place || "")}" placeholder="Auditorium" required>
            <label>Total Seats</label>
            <input name="seats" type="number" min="1" value="${escapeHtml(item.seats || 50)}" required>
            <label>Description</label>
            <textarea name="description" rows="3" required>${escapeHtml(item.description || "")}</textarea>
        `;
    } else if (type === "announcements") {
        $("#adminModalTitle").textContent = isEdit ? "Edit Announcement" : "Add Announcement";
        fieldsEl.innerHTML = `
            <label>Icon (emoji)</label>
            <input name="icon" value="${escapeHtml(item.icon || "📢")}" placeholder="📢">
            <label>Title</label>
            <input name="title" value="${escapeHtml(item.title || "")}" required>
            <label>Text</label>
            <textarea name="text" rows="4" required>${escapeHtml(item.text || "")}</textarea>
        `;
    } else if (type === "resources") {
        $("#adminModalTitle").textContent = isEdit ? "Edit Resource" : "Add Resource";
        fieldsEl.innerHTML = `
            <label>Icon (emoji)</label>
            <input name="icon" value="${escapeHtml(item.icon || "📘")}" placeholder="📘">
            <label>Title</label>
            <input name="title" value="${escapeHtml(item.title || "")}" required>
            <label>Description</label>
            <textarea name="text" rows="3" required>${escapeHtml(item.text || "")}</textarea>
            <label>Button Text</label>
            <input name="action" value="${escapeHtml(item.action || "Open Resource")}" required>
            <label>URL (https://...)</label>
            <input name="url" type="url" value="${escapeHtml(item.url || "")}" placeholder="https://example.com" required>
        `;
    }

    $("#adminModalForm").dataset.entityType = type;
    openModal("adminModal");
}


/* ============================================================
   SETUP
   ============================================================ */

async function setup() {
    applyTheme();

    /* ---------------- AUTH VERIFICATION ON LOAD ---------------- */
    const token = getToken();
    if (token) {
        try {
            const meRes = await apiRequest("/auth/me", { handleUnauthorized: false, silent: true });
            currentUser = meRes.data.user;
            setSession(token, currentUser);
            updateUserUI();
            showDashboard();
            initializeHistory();
            await loadAllDashboardData();
        } catch {
            clearSession();
            currentUser = null;
            showLoginScreen();
            history.replaceState(
                { page: "login", dashboard: false },
                "",
                window.location.pathname + window.location.search
            );
        }
    } else {
        showLoginScreen();
        history.replaceState(
            { page: "login", dashboard: false },
            "",
            window.location.pathname + window.location.search
        );
    }

    /* ---------------- AUTH MODE TABS ---------------- */
    $("#showLoginTab").addEventListener("click", () => setAuthMode("login"));
    $("#showRegisterTab").addEventListener("click", () => setAuthMode("register"));
    $("#authSwitchBtn").addEventListener("click", () => {
        const showingLogin = !$("#loginForm").hidden;
        setAuthMode(showingLogin ? "register" : "login");
    });

    /* ---------------- LOGIN ---------------- */
    $("#loginForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = $("#loginEmail").value.trim();
        const password = $("#loginPassword").value;
        const message = $("#loginMessage");

        message.textContent = "";
        try {
            const res = await apiRequest("/auth/login", {
                method: "POST",
                auth: false,
                handleUnauthorized: false,
                silent: true,
                body: { email, password }
            });

            currentUser = res.data.user;
            setSession(res.data.token, currentUser);
            updateUserUI();
            showDashboard();
            history.replaceState({ page: "overview", dashboard: true }, "", "#overview");
            navigate("overview", false);
            showToast(`Welcome back, ${getFirstName(currentUser.name)}!`, "👋");
            await loadAllDashboardData();
        } catch (err) {
            message.className = "form-message error";
            message.textContent = err.message || "Invalid email or password.";
        }
    });

    /* ---------------- REGISTER ---------------- */
    $("#registerForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const name = $("#regName").value.trim();
        const email = $("#regEmail").value.trim();
        const password = $("#regPassword").value;
        const department = $("#regDepartment").value.trim();
        const year = $("#regYear").value.trim();
        const message = $("#registerMessage");

        message.textContent = "";
        try {
            const res = await apiRequest("/auth/register", {
                method: "POST",
                auth: false,
                handleUnauthorized: false,
                silent: true,
                body: { name, email, password, department, year }
            });

            currentUser = res.data.user;
            setSession(res.data.token, currentUser);
            updateUserUI();
            showDashboard();
            history.replaceState({ page: "overview", dashboard: true }, "", "#overview");
            navigate("overview", false);
            $("#registerForm").reset();
            showToast(`Welcome, ${getFirstName(currentUser.name)}!`, "🎓");
            await loadAllDashboardData();
        } catch (err) {
            message.className = "form-message error";
            message.textContent = err.message || "Registration failed.";
        }
    });

    /* ---------------- PASSWORD SHOW / HIDE ---------------- */
    $("#togglePassword").addEventListener("click", () => {
        const input = $("#loginPassword");
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        $("#togglePassword").textContent = isHidden ? "Hide" : "Show";
    });

    $("#toggleRegPassword").addEventListener("click", () => {
        const input = $("#regPassword");
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        $("#toggleRegPassword").textContent = isHidden ? "Hide" : "Show";
    });

    /* ---------------- SIDEBAR NAVIGATION ---------------- */
    $$(".nav-item[data-page]").forEach((button) => {
        button.addEventListener("click", () => navigate(button.dataset.page));
    });

    $("#openSidebar").addEventListener("click", openSidebar);
    $("#closeSidebar").addEventListener("click", closeSidebar);
    $("#sidebarOverlay").addEventListener("click", closeSidebar);

    /* ---------------- QUICK ACTIONS ---------------- */
    $$("[data-action]").forEach((button) => {
        button.addEventListener("click", () => {
            const action = button.dataset.action;
            if (action === "complaint") {
                openModal("complaintModal");
            } else {
                navigate(action);
            }
        });
    });

    /* ---------------- THEME ---------------- */
    $("#themeToggle").addEventListener("click", setTheme);
    $("#settingsThemeToggle").addEventListener("click", setTheme);

    /* ---------------- DROPDOWNS ---------------- */
    $("#notificationButton").addEventListener("click", (event) => {
        event.stopPropagation();
        $("#notificationDropdown").classList.toggle("open");
        $("#profileDropdown").classList.remove("open");
    });

    $("#profileButton").addEventListener("click", (event) => {
        event.stopPropagation();
        $("#profileDropdown").classList.toggle("open");
        $("#notificationDropdown").classList.remove("open");
    });

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".dropdown-wrapper")) {
            closeDropdowns();
        }
    });

    /* ---------------- MARK NOTIFICATIONS READ ---------------- */
    $("#markRead").addEventListener("click", async () => {
        try {
            await apiRequest("/notifications/mark-read", { method: "POST" });
            appData.notifications = appData.notifications.map((n) => ({ ...n, isRead: true }));
            renderNotifications();
            showToast("Notifications marked as read", "✓");
        } catch {
            // handled by apiRequest toast
        }
    });

    /* ---------------- PROFILE & SETTINGS ---------------- */
    $("#sidebarProfileBtn").addEventListener("click", () => {
        restoreProfileModal();
        openModal("profileModal");
    });

    $$("[data-profile='profile']").forEach((button) => {
        button.addEventListener("click", () => {
            closeDropdowns();
            restoreProfileModal();
            openModal("profileModal");
        });
    });

    $$("[data-profile='settings']").forEach((button) => {
        button.addEventListener("click", () => {
            closeDropdowns();
            openModal("settingsModal");
        });
    });

    $$("#profileTabs .filter-pill").forEach((btn) => {
        btn.addEventListener("click", () => setProfileModalTab(btn.dataset.profileTab));
    });

    $("#profileEditForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const message = $("#profileEditMessage");
        message.textContent = "";

        try {
            const res = await apiRequest("/profile", {
                method: "PUT",
                silent: true,
                body: {
                    name: $("#editProfileName").value.trim(),
                    department: $("#editProfileDept").value.trim(),
                    year: $("#editProfileYear").value.trim(),
                    phone: $("#editProfilePhone").value.trim()
                }
            });
            currentUser = res.data.user;
            setSession(getToken(), currentUser);
            updateUserUI();
            restoreProfileModal();
            showToast("Profile updated", "✓");
        } catch (err) {
            message.className = "form-message error";
            message.textContent = err.message || "Unable to update profile";
        }
    });

    $("#passwordChangeForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const currentPassword = $("#currentPasswordInput").value;
        const newPassword = $("#newPasswordInput").value;
        const confirmPassword = $("#confirmPasswordInput").value;
        const message = $("#passwordChangeMessage");

        if (newPassword !== confirmPassword) {
            message.className = "form-message error";
            message.textContent = "New passwords do not match";
            return;
        }

        message.textContent = "";
        try {
            await apiRequest("/profile/password", {
                method: "PUT",
                handleUnauthorized: false,
                silent: true,
                body: { currentPassword, newPassword }
            });
            $("#passwordChangeForm").reset();
            message.className = "form-message success";
            message.textContent = "Password updated successfully.";
            showToast("Password updated", "🔒");
        } catch (err) {
            message.className = "form-message error";
            message.textContent = err.message || "Unable to update password";
        }
    });

    /* ---------------- LOGOUT ---------------- */
    $("#logoutBtn").addEventListener("click", () => {
        clearSession();
        currentUser = null;
        appData = {
            notices: [],
            events: [],
            resources: [],
            announcements: [],
            notifications: [],
            complaints: [],
            adminComplaints: [],
            loading: false
        };
        closeDropdowns();
        closeSidebar();
        $("#adminNavItem").hidden = true;
        showLoginScreen();
        setAuthMode("login");
        history.replaceState(
            { page: "login", dashboard: false },
            "",
            window.location.pathname + window.location.search
        );
        $("#loginForm").reset();
        showToast("Logged out successfully", "↪");
    });

    /* ---------------- MODAL CLOSE ---------------- */
    $$("[data-close]").forEach((button) => {
        button.addEventListener("click", () => closeModal(button.dataset.close));
    });

    $$(".modal").forEach((modal) => {
        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                modal.classList.remove("open");
            }
        });
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeDropdowns();
            $$(".modal.open").forEach((modal) => modal.classList.remove("open"));
            closeSidebar();
        }
    });

    /* ---------------- FILTERS & SEARCH ---------------- */
    $("#noticeSearch").addEventListener("input", (event) => {
        state.noticeSearch = event.target.value;
        renderNotices();
    });

    $$("#noticeFilters .filter-pill").forEach((button) => {
        button.addEventListener("click", () => {
            $$("#noticeFilters .filter-pill").forEach((item) => item.classList.remove("active"));
            button.classList.add("active");
            state.noticeFilter = button.dataset.filter;
            renderNotices();
        });
    });

    $("#eventSearch").addEventListener("input", (event) => {
        state.eventSearch = event.target.value;
        renderEvents();
    });

    $("#eventCategory").addEventListener("change", (event) => {
        state.eventCategory = event.target.value;
        renderEvents();
    });

    $("#complaintSearch").addEventListener("input", (event) => {
        state.complaintSearch = event.target.value;
        renderComplaints();
    });

    /* ---------------- COMPLAINT SUBMIT ---------------- */
    $("#newComplaint").addEventListener("click", () => openModal("complaintModal"));

    $("#complaintForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const title = $("#complaintTitle").value.trim();
        const category = $("#complaintCategory").value;
        const description = $("#complaintDescription").value.trim();
        const msgEl = $("#complaintMessage");

        if (!title || !category || !description) return;
        msgEl.textContent = "";

        try {
            const res = await apiRequest("/complaints", {
                method: "POST",
                silent: true,
                body: { title, category, description }
            });

            const created = res.data;
            appData.complaints.unshift(created);
            if (currentUser?.role === "admin") {
                await loadAllDashboardData();
            } else {
                renderComplaints();
                renderOverview();
            }

            const code = created.complaintCode || created._id;
            msgEl.className = "form-message success";
            msgEl.textContent = `Complaint ${code} submitted successfully.`;
            showToast(`Complaint ${code} submitted`, "✓");

            setTimeout(() => {
                closeModal("complaintModal");
                $("#complaintForm").reset();
                msgEl.textContent = "";
            }, 700);
        } catch (err) {
            msgEl.className = "form-message error";
            msgEl.textContent = err.message || "Failed to submit complaint.";
        }
    });

    /* ---------------- HELP PAGE ---------------- */
    $("#copySupport").addEventListener("click", async () => {
        const email = "campus-support@campus.edu";
        try {
            await navigator.clipboard.writeText(email);
            showToast("Support email copied", "📋");
        } catch {
            showToast(email, "✉️");
        }
    });

    $("#toggleFaqBtn")?.addEventListener("click", () => {
        const faq = $("#faqSection");
        if (!faq) return;
        faq.scrollIntoView({ behavior: "smooth" });
        faq.querySelectorAll("details").forEach((d) => {
            d.open = true;
        });
    });

    /* ---------------- NOTIFICATION SETTINGS ---------------- */
    $("#settingsNotifyToggle").addEventListener("click", () => {
        const enabled = localStorage.getItem(STORAGE.notificationsEnabled) !== "false";
        const newValue = !enabled;
        localStorage.setItem(STORAGE.notificationsEnabled, String(newValue));

        $("#settingsNotifyToggle").textContent = newValue ? "On" : "Off";
        $("#settingsNotifyToggle").classList.toggle("active", newValue);
        renderNotifications();
        showToast(
            newValue ? "Notifications enabled" : "Notifications disabled",
            newValue ? "🔔" : "🔕"
        );
    });

    const notifyEnabled = localStorage.getItem(STORAGE.notificationsEnabled) !== "false";
    $("#settingsNotifyToggle").textContent = notifyEnabled ? "On" : "Off";
    $("#settingsNotifyToggle").classList.toggle("active", notifyEnabled);

    /* ---------------- ADMIN PANEL EVENTS ---------------- */
    $$("#adminTabs .filter-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.adminTab = btn.dataset.adminTab;
            renderAdminPanel();
        });
    });

    $("#adminAddBtn")?.addEventListener("click", () => {
        openAdminCrudModal(state.adminTab, null);
    });

    $("#adminModalForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const type = $("#adminModalForm").dataset.entityType;
        const msgEl = $("#adminModalMessage");
        msgEl.textContent = "";

        const formData = new FormData($("#adminModalForm"));
        const body = {};
        for (const [k, v] of formData.entries()) {
            body[k] = k === "seats" ? Number(v) : String(v).trim();
        }

        try {
            if (state.adminEditingId) {
                await apiRequest(`/${type}/${state.adminEditingId}`, {
                    method: "PUT",
                    silent: true,
                    body
                });
                showToast("Updated successfully", "✓");
            } else {
                await apiRequest(`/${type}`, {
                    method: "POST",
                    silent: true,
                    body
                });
                showToast("Created successfully", "✓");
            }
            closeModal("adminModal");
            await loadAllDashboardData();
        } catch (err) {
            msgEl.className = "form-message error";
            msgEl.textContent = err.message || "Operation failed";
        }
    });

    /* ---------------- BROWSER BACK / FORWARD ---------------- */
    window.addEventListener("popstate", handleBrowserNavigation);
}

document.addEventListener("DOMContentLoaded", setup);
