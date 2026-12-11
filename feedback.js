/**
 * Unified Feedback Sender (/api/send-email)
 * Dispatches student feedback via the Node.js / Vercel email endpoint.
 */
(function () {
  "use strict";

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function showStatus(statusEl, text, isError) {
    if (!statusEl) return;
    statusEl.innerText = text;
    statusEl.classList.remove("hidden", "text-green-500", "text-red-500", "text-yellow-500");
    statusEl.classList.add(isError ? "text-red-500" : "text-green-500");
  }

  async function sendFeedback() {
    const nameInput = document.getElementById("feedbackName");
    const emailInput = document.getElementById("feedbackEmail");
    const msgInput = document.getElementById("feedbackMessage");
    const btn = document.getElementById("feedbackBtn");
    const status = document.getElementById("feedbackStatus");
    const rollElement =
      document.getElementById("resRoll") ||
      document.getElementById("c_Roll") ||
      document.getElementById("liveRoll");

    const name = nameInput?.value.trim() || "Anonymous";
    const email = emailInput?.value.trim() || "";
    const feedback = msgInput?.value.trim();
    const roll =
      rollElement && rollElement.innerText !== "---" && rollElement.innerText.trim()
        ? rollElement.innerText.trim()
        : "Student Visitor";
    const pageTitle = document.title.split("|")[0].trim() || "Backbenchers Portal";

    if (!email) {
      showStatus(status, "⚠️ Email is required", true);
      alert("Please enter your email address!");
      emailInput?.focus();
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      showStatus(status, "⚠️ Enter a valid email", true);
      alert("Please enter a valid email address!");
      emailInput?.focus();
      return;
    }

    if (!feedback) {
      showStatus(status, "⚠️ Message is required", true);
      alert("Please enter a feedback message!");
      msgInput?.focus();
      return;
    }

    const origBtnText = btn ? btn.innerHTML : "SEND";
    if (btn) {
      btn.innerText = "SENDING...";
      btn.disabled = true;
    }
    if (status) {
      status.classList.add("hidden");
    }

    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback, page: pageTitle, roll, name, email })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        showStatus(status, "✅ Feedback Sent", false);
        if (nameInput) nameInput.value = "";
        if (emailInput) emailInput.value = "";
        if (msgInput) msgInput.value = "";
        if (typeof window.trackEvent === "function") {
          window.trackEvent("feedback_sent", { page: pageTitle, method: "email" });
        }
      } else {
        throw new Error(data.error || "Failed to send feedback");
      }
    } catch (err) {
      console.error("Feedback dispatch error:", err);
      showStatus(status, err.message ? `❌ ${err.message}` : "❌ Failed to send", true);
    } finally {
      if (btn) {
        btn.innerHTML = origBtnText;
        btn.disabled = false;
      }
      setTimeout(() => {
        if (status) status.classList.add("hidden");
      }, 4000);
    }
  }

  window.sendFeedback = sendFeedback;
})();
