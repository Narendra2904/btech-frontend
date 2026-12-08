/**
 * Unified Feedback Sender (/api/send-email)
 * Dispatches student feedback via the Node.js / Vercel email endpoint.
 */
(function () {
  "use strict";

  async function sendFeedback() {
    const nameInput = document.getElementById("feedbackName");
    const msgInput = document.getElementById("feedbackMessage");
    const btn = document.getElementById("feedbackBtn");
    const status = document.getElementById("feedbackStatus");
    const rollElement =
      document.getElementById("resRoll") ||
      document.getElementById("c_Roll") ||
      document.getElementById("liveRoll");

    const name = nameInput?.value.trim() || "Anonymous";
    const feedback = msgInput?.value.trim();
    const roll =
      rollElement && rollElement.innerText !== "---" && rollElement.innerText.trim()
        ? rollElement.innerText.trim()
        : "Student Visitor";
    const pageTitle = document.title.split("|")[0].trim() || "Backbenchers Portal";

    if (!feedback) {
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
        body: JSON.stringify({ feedback, page: pageTitle, roll, name })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        if (status) {
          status.innerText = "✅ Feedback Sent";
          status.classList.remove("hidden", "text-red-500", "text-yellow-500");
          status.classList.add("text-green-500");
        }
        if (nameInput) nameInput.value = "";
        if (msgInput) msgInput.value = "";
        if (typeof window.trackEvent === "function") {
          window.trackEvent("feedback_sent", { page: pageTitle, method: "email" });
        }
      } else {
        throw new Error(data.error || "Failed to send feedback");
      }
    } catch (err) {
      console.error("Feedback dispatch error:", err);
      if (status) {
        status.innerText = "❌ Failed to send";
        status.classList.remove("hidden", "text-green-500", "text-yellow-500");
        status.classList.add("text-red-500");
      }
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
