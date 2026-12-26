import { useState } from "react";
import { Send } from "lucide-react";
import { buttonPrimary } from "./classes";
export default function MessageForm() {
  const [status, set] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { name, email, message } = Object.fromEntries(new FormData(form));
    if (!name.trim() || !message.trim())
      return set("Please enter your name and message.");
    set("Sending…");
    try {
      const params = new URLSearchParams({
        email: "lam.bahae7@gmail.com",
        subject: "Portfolio · " + name,
        text: [name, email, message].join("\n"),
      });
      const response = await fetch(
        "https://pahae-utils.vercel.app/api/mail?" + params,
        { signal: AbortSignal.timeout(15000) },
      );
      const data = await response.json();
      if (!response.ok || data.error || data.success === false)
        throw new Error();
      set("Message sent.");
      form.reset();
    } catch {
      set(
        "Message could not be sent. You can email me directly using the link above.",
      );
    }
  }
  return (
    <form onSubmit={submit} className="messageForm">
      <a
        href="mailto:lam.bahae7@gmail.com"
        className="text-violet-400 dark:text-violet-500"
      >
        lam.bahae7@gmail.com
      </a>
      <label>
        Name
        <input required name="name" autoComplete="name" maxLength={80} />
      </label>
      <label>
        Email
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          maxLength={150}
        />
      </label>
      <label>
        Message
        <textarea rows={4} name="message" required maxLength={1000} />
      </label>
      <button className={buttonPrimary} disabled={status === "Sending…"}>
        <Send size={16} />
        Send message
      </button>
      <p role="status">{status}</p>
    </form>
  );
}
