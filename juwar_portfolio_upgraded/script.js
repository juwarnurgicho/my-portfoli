"use strict";

const body = document.body;
const menuBtn = document.getElementById("menuBtn");
const navbar = document.getElementById("navbar");
const themeToggle = document.getElementById("themeToggle");
const scrollProgress = document.getElementById("scrollProgress");
const backToTop = document.getElementById("backToTop");
const toast = document.getElementById("toast");
const typingElement = document.getElementById("typing");

// Keep the theme button, body class and saved preference in sync.
function setTheme(theme) {
    const isLight = theme === "light";
    body.classList.toggle("light", isLight);
    themeToggle.innerHTML = isLight
        ? '<i class="fas fa-moon" aria-hidden="true"></i>'
        : '<i class="fas fa-sun" aria-hidden="true"></i>';
    themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isLight ? "#f4f7fb" : "#080e16");
}

let savedTheme = null;
try {
    savedTheme = localStorage.getItem("portfolio-theme");
} catch (error) {
    // Storage may be unavailable in private browsing; the page still works.
}

const preferredTheme = window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
setTheme(savedTheme === "light" || savedTheme === "dark" ? savedTheme : preferredTheme);

themeToggle.addEventListener("click", () => {
    const nextTheme = body.classList.contains("light") ? "dark" : "light";
    setTheme(nextTheme);
    try {
        localStorage.setItem("portfolio-theme", nextTheme);
    } catch (error) {
        showToast("Theme changed for this visit.");
    }
});

// Accessible mobile navigation.
function closeMenu() {
    navbar.classList.remove("show");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open navigation menu");
    menuBtn.innerHTML = '<i class="fas fa-bars" aria-hidden="true"></i>';
}

menuBtn.addEventListener("click", () => {
    const isOpen = navbar.classList.toggle("show");
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    menuBtn.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
    menuBtn.innerHTML = isOpen
        ? '<i class="fas fa-xmark" aria-hidden="true"></i>'
        : '<i class="fas fa-bars" aria-hidden="true"></i>';
});

document.querySelectorAll(".navbar a").forEach((link) => {
    link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
});

document.addEventListener("click", (event) => {
    if (navbar.classList.contains("show") && !navbar.contains(event.target) && !menuBtn.contains(event.target)) {
        closeMenu();
    }
});

// Update the page progress indicator and back-to-top control efficiently.
let scrollTicking = false;
function updateScrollUI() {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;
    scrollProgress.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    backToTop.classList.toggle("visible", window.scrollY > 500);
    scrollTicking = false;
}

window.addEventListener("scroll", () => {
    if (!scrollTicking) {
        window.requestAnimationFrame(updateScrollUI);
        scrollTicking = true;
    }
}, { passive: true });

backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
});

// Keep the current navigation item in sync with the visible section.
const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".navbar a");

if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((link) => {
                const isActive = link.getAttribute("href") === `#${entry.target.id}`;
                link.classList.toggle("active", isActive);
                if (isActive) link.setAttribute("aria-current", "location");
                else link.removeAttribute("aria-current");
            });
        });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

    sections.forEach((section) => sectionObserver.observe(section));
}

// Reveal content as it enters the viewport; show everything when reduced motion is preferred.
const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const revealElements = document.querySelectorAll(".reveal");

if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
} else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });
    revealElements.forEach((element) => revealObserver.observe(element));
}

// Typing animation. The static fallback text remains readable without JavaScript.
const roles = ["web experiences", "responsive websites", "useful applications", "digital solutions"];
let roleIndex = 0;
let charIndex = 0;
let deleting = false;
let typingTimeout;

function typeEffect() {
    typingTimeout = null;
    if (!typingElement || prefersReducedMotion || document.hidden) return;
    const currentRole = roles[roleIndex];
    charIndex += deleting ? -1 : 1;
    typingElement.textContent = currentRole.substring(0, charIndex);

    let delay = deleting ? 42 : 78;
    if (!deleting && charIndex === currentRole.length) {
        deleting = true;
        delay = 1450;
    } else if (deleting && charIndex === 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        delay = 320;
    }
    typingTimeout = window.setTimeout(typeEffect, delay);
}

if (typingElement && !prefersReducedMotion) {
    typingElement.textContent = "";
    typingTimeout = window.setTimeout(typeEffect, 450);
}

// Small, accessible feedback message for form and project actions.
let toastTimeout;
function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove("show"), 3200);
}

// Project links carry their title into the contact form.
document.querySelectorAll("[data-project]").forEach((link) => {
    link.addEventListener("click", () => {
        const messageField = document.getElementById("message");
        messageField.value = `Hello, I'd like to discuss the ${link.dataset.project}.`;
    });
});

// Contact form uses mailto because this static project has no server-side endpoint.
// Set data-recipient on #contactForm to the email address that should receive messages.
const contactForm = document.getElementById("contactForm");
contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const nameField = document.getElementById("name");
    const emailField = document.getElementById("email");
    const messageField = document.getElementById("message");
    const name = nameField.value.trim();
    const email = emailField.value.trim();
    const message = messageField.value.trim();
    const recipient = (contactForm.dataset.recipient || "").trim();

    [nameField, emailField, messageField].forEach((field) => {
        field.toggleAttribute("aria-invalid", !field.value.trim());
    });

    if (!name || !email || !message) {
        showToast("Please complete all fields before sending.");
        return;
    }

    if (!recipient || recipient === "your@email.com" || !recipient.includes("@")) {
        showToast("Add your email address to the contact form's data-recipient setting first.");
        document.getElementById("formNote").textContent =
            "Setup needed: replace your@email.com in the form's data-recipient attribute with your real email.";
        return;
    }

    const subject = encodeURIComponent(`Portfolio contact from ${name}`);
    const bodyText = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`);
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${bodyText}`;
    showToast("Your email app should open with the message ready to send.");
});

// Current year in the footer.
document.getElementById("year").textContent = new Date().getFullYear();

// Clean up any scheduled typing work if the page is being hidden.
document.addEventListener("visibilitychange", () => {
    if (document.hidden && typingTimeout) {
        window.clearTimeout(typingTimeout);
        typingTimeout = null;
    } else if (!document.hidden && typingElement && !prefersReducedMotion && !typingTimeout) {
        typingTimeout = window.setTimeout(typeEffect, 250);
    }
});
