
// ================================================
// LearnHub Frontend JavaScript
// ================================================
"use strict";

// Keep STATIC_MODE true while the website is hosted without a live backend.
// Change it to false only after the production API is deployed and configured.
const STATIC_MODE = false;
const CONTACT_EMAIL = "mahlatsemakgati72@gmail.com";

// ================================================
// Shared helpers
// ================================================
async function api(path, method = "GET", body = null) {
    try {
        const response = await fetch(path, {
            method,
            headers: body ? { "Content-Type": "application/json" } : {},
            body: body ? JSON.stringify(body) : undefined,
            credentials: "same-origin"
        });

        let data = {};
        try {
            data = await response.json();
        } catch (_) {
            // The server did not return JSON.
        }

        return { ok: response.ok, status: response.status, data };
    } catch (error) {
        console.error("API connection error:", error);
        return {
            ok: false,
            status: 0,
            data: { detail: "Could not reach the server. Please try again later." }
        };
    }
}

function showMessage(element, message, success = false) {
    if (!element) return;
    element.textContent = message;
    element.className = "msg " + (success ? "ok" : "error");
}

function valueOf(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : "";
}

const FIELD_NAMES = {
    first_name: "first name",
    last_name: "last name",
    email: "email",
    username: "username",
    contact_number: "contact number",
    role: "role",
    password: "password",
    consent: "consent",
    name: "name",
    message: "message"
};

function readableError(result) {
    let message = result.data && typeof result.data.detail === "string"
        ? result.data.detail
        : "Something went wrong. Please try again.";

    if (result.status === 422 && Array.isArray(result.data.fields) && result.data.fields.length) {
        message += " Check: " + result.data.fields
            .map(field => FIELD_NAMES[field] || field)
            .join(", ") + ".";
    }

    return message;
}

function handleForm(form, submitAction) {
    if (!form) return;

    const message = form.querySelector(".msg");
    const button = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if (message) message.textContent = "";
        if (button) button.disabled = true;

        try {
            await submitAction(message);
        } finally {
            if (button) button.disabled = false;
        }
    });
}

// ================================================
// Static mode: keep account forms closed until API is live
// ================================================
function closeAccountForm(form) {
    if (!form) return;

    form.querySelectorAll("input, select, button").forEach(element => {
        element.disabled = true;
    });

    const notice = document.createElement("p");
    notice.className = "msg ok";
    notice.textContent = "LearnHub accounts are opening soon. Please use the contact form for enquiries.";
    form.prepend(notice);
}

function sendContactByEmail(form) {
    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        // Basic honeypot field: ignore submissions that fill this hidden field.
        if (valueOf("c-website")) return;

        const name = valueOf("c-name");
        const email = valueOf("c-email");
        const message = valueOf("c-message");

        const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
        const subject = encodeURIComponent("LearnHub enquiry from " + name);
        const mailBody = encodeURIComponent(body);

        window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${mailBody}`;

        showMessage(
            form.querySelector(".msg"),
            "Your email app should open with your enquiry. Please press Send to submit it.",
            true
        );
    });
}

// ================================================
// Mobile menu, smooth scrolling and navigation
// ================================================
function toggleMobileMenu() {
    const menu = document.getElementById("mobile-menu");
    if (menu) menu.classList.toggle("hidden");
}

document.querySelectorAll("#mobile-menu a").forEach(link => {
    link.addEventListener("click", () => {
        const menu = document.getElementById("mobile-menu");
        if (menu) menu.classList.add("hidden");
    });
});

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function (event) {
        const selector = this.getAttribute("href");
        if (!selector || selector === "#") return;

        const target = document.querySelector(selector);
        if (!target) return;

        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
});

window.addEventListener("scroll", () => {
    const nav = document.querySelector("nav");
    if (nav) nav.classList.toggle("shadow-md", window.scrollY > 50);
});

// ================================================
// Login and registration
// ================================================
const loginForm = document.getElementById("login-form");

if (loginForm && STATIC_MODE) {
    closeAccountForm(loginForm);
} else if (loginForm) {
    handleForm(loginForm, async message => {
        const result = await api("/api/login", "POST", {
            email: valueOf("email"),
            password: valueOf("password")
        });

        if (!result.ok) {
            showMessage(message, readableError(result), false);
            return;
        }

        window.location.href = result.data.redirect || "/student";
    });
}

const registerForm = document.getElementById("register-form");

if (registerForm && STATIC_MODE) {
    closeAccountForm(registerForm);
} else if (registerForm) {
    handleForm(registerForm, async message => {
        if (valueOf("password") !== valueOf("confirm")) {
            showMessage(message, "Passwords do not match.", false);
            return;
        }

        const password = valueOf("password");
        if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
            showMessage(message, "Password must contain letters and numbers.", false);
            return;
        }

        const result = await api("/api/register", "POST", {
            first_name: valueOf("first_name"),
            last_name: valueOf("last_name"),
            email: valueOf("email"),
            username: valueOf("username"),
            contact_number: valueOf("contact_number"),
            role: valueOf("role"),
            password,
            consent: Boolean(document.getElementById("consent")?.checked)
        });

        if (!result.ok) {
            showMessage(message, readableError(result), false);
            return;
        }

        showMessage(message, "Account created successfully. Redirecting to login...", true);
        setTimeout(() => {
            window.location.href = "/login";
        }, 1200);
    });
}

// ================================================
// Contact form
// ================================================
const contactForm = document.getElementById("contact-form");

if (contactForm && STATIC_MODE) {
    sendContactByEmail(contactForm);
} else if (contactForm) {
    handleForm(contactForm, async message => {
        const result = await api("/api/contact", "POST", {
            name: valueOf("c-name"),
            email: valueOf("c-email"),
            message: valueOf("c-message"),
            website: valueOf("c-website")
        });

        if (!result.ok) {
            showMessage(message, readableError(result), false);
            return;
        }

        showMessage(message, result.data.message || "Your message has been sent.", true);
        contactForm.reset();
    });
}

// ================================================
// Dashboards
// ================================================
const currentPage = document.body.dataset.page;

const logoutButton = document.getElementById("logout");

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        await api("/api/logout", "POST");
        window.location.href = "/login";
    });
}

function addCell(row, text) {
    const cell = document.createElement("td");
    cell.textContent = text == null ? "" : String(text);
    row.appendChild(cell);
    return cell;
}

function addStatusCell(row, text, className) {
    const cell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "pill " + className;
    badge.textContent = text;
    cell.appendChild(badge);
    row.appendChild(cell);
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = String(value);
}

function formatDate(isoDate) {
    return new Date(isoDate).toLocaleString("en-ZA", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

async function loadAdminDashboard() {
    const message = document.getElementById("admin-msg");
    const usersBody = document.getElementById("users-body");
    const messagesBody = document.getElementById("messages-body");

    if (!usersBody || !messagesBody) return;

    const [usersResult, messagesResult] = await Promise.all([
        api("/api/admin/users"),
        api("/api/admin/messages")
    ]);

    if (usersResult.status === 401 || usersResult.status === 403) {
        window.location.href = "/login";
        return;
    }

    if (!usersResult.ok) {
        showMessage(message, readableError(usersResult), false);
        return;
    }

    const users = usersResult.data;
    const messages = messagesResult.ok ? messagesResult.data : [];

    setText("tile-total", users.length);
    setText("tile-students", users.filter(user => user.role === "Student").length);
    setText("tile-tutors", users.filter(user => user.role === "Tutor").length);
    setText("tile-messages", messages.length);

    usersBody.replaceChildren();

    users.forEach(user => {
        const row = document.createElement("tr");

        addCell(row, `${user.first_name} ${user.last_name}`);
        addCell(row, user.email);
        addCell(row, user.contact_number);
        addStatusCell(row, user.role, String(user.role).toLowerCase());

        addStatusCell(
            row,
            user.is_active ? "Active" : "Deactivated",
            user.is_active ? "on" : "off"
        );

        addCell(row, formatDate(user.created_at));

        const actionCell = document.createElement("td");
        const button = document.createElement("button");

        button.type = "button";
        button.className = "btn small secondary";
        button.textContent = user.is_active ? "Deactivate" : "Reactivate";

        button.addEventListener("click", async () => {
            const result = await api(
                `/api/admin/users/${user.id}/toggle-active`,
                "POST"
            );

            if (!result.ok) {
                showMessage(message, readableError(result), false);
                return;
            }

            loadAdminDashboard();
        });

        actionCell.appendChild(button);
        row.appendChild(actionCell);
        usersBody.appendChild(row);
    });

    messagesBody.replaceChildren();

    if (messages.length === 0) {
        const row = document.createElement("tr");
        const cell = addCell(row, "No messages yet.");
        cell.colSpan = 4;
        messagesBody.appendChild(row);
    } else {
        messages.forEach(item => {
            const row = document.createElement("tr");

            addCell(row, formatDate(item.created_at));
            addCell(row, item.name);
            addCell(row, item.email);
            addCell(row, item.message);

            messagesBody.appendChild(row);
        });
    }
}

async function loadDashboard() {
    const result = await api("/api/me");

    if (!result.ok) {
        window.location.href = "/login";
        return;
    }

    const welcome = document.getElementById("welcome");

    if (welcome) {
        welcome.textContent = "Welcome, " + result.data.first_name;
    }

    if (currentPage === "admin") {
        loadAdminDashboard();
    }
}

if (!STATIC_MODE && ["student", "tutor", "admin"].includes(currentPage)) {
    loadDashboard();
}

// ================================================
// Tutoring cost estimator
// Works independently of STATIC_MODE.
// ================================================
const PRICING = {
    "Grade 8 - Grade 9": {
        base: 200,
        extraStudent: 50,
        extraSubject: 20
    },
    "Grade 10 - Grade 12": {
        base: 250,
        extraStudent: 50,
        extraSubject: 20
    },
    "Undergraduate": {
        base: 300,
        extraStudent: 100,
        extraSubject: 50
    }
};

const estimateButton = document.getElementById("estimate-btn");
const estimateOutput = document.getElementById("estimate-cost");

const studentsInput = document.getElementById("nostudents");
const subjectsInput = document.getElementById("nosubjects");
const sessionsInput = document.getElementById("nosession");
const gradeInput = document.getElementById("grade");

if (
    estimateButton &&
    estimateOutput &&
    studentsInput &&
    subjectsInput &&
    sessionsInput &&
    gradeInput
) {
    function enforceEstimateRules() {
        const students = parseInt(studentsInput.value, 10) || 0;
        const subjects = parseInt(subjectsInput.value, 10) || 0;

        if (students > 1) {
            subjectsInput.value = "1";
            subjectsInput.disabled = true;
            subjectsInput.title = "Multiple students can only take 1 subject.";
        } else {
            subjectsInput.disabled = false;
            subjectsInput.title = "";
        }

        if (subjects > 1) {
            studentsInput.value = "1";
            studentsInput.disabled = true;
            studentsInput.title = "Multiple subjects are only available for 1 student.";
        } else {
            studentsInput.disabled = false;
            studentsInput.title = "";
        }
    }

    studentsInput.addEventListener("input", enforceEstimateRules);
    subjectsInput.addEventListener("input", enforceEstimateRules);

    estimateButton.addEventListener("click", () => {
        const students = parseInt(studentsInput.value, 10);
        const subjects = parseInt(subjectsInput.value, 10);
        const sessions = parseInt(sessionsInput.value, 10);
        const grade = gradeInput.value;

        if (
            !Number.isInteger(students) || students < 1 ||
            !Number.isInteger(subjects) || subjects < 1 ||
            !Number.isInteger(sessions) || sessions < 1 ||
            !PRICING[grade]
        ) {
            estimateOutput.textContent =
                "Please fill in all fields with valid numbers.";
            return;
        }

        if (students > 1 && subjects > 1) {
            estimateOutput.textContent =
                "You can have more than 1 student or more than 1 subject, but not both.";
            return;
        }

        const { base, extraStudent, extraSubject } = PRICING[grade];

        let costPerSession = 0;

        if (students > 1) {
            for (let student = 1; student <= students; student++) {
                costPerSession += base - (student > 1 ? extraStudent : 0);
            }
        } else {
            for (let subject = 1; subject <= subjects; subject++) {
                costPerSession += base - (subject > 1 ? extraSubject : 0);
            }
        }

        const total = costPerSession * sessions;

        estimateOutput.textContent = "R" + total.toLocaleString("en-ZA");
    });
}
