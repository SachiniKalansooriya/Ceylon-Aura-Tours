"use client";

import { useEffect, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { FiX, FiSend, FiCheckCircle } from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import { buildSimpleWhatsAppUrl } from "@/lib/whatsapp";
import { siteName } from "@/lib/seo";

const inputClass =
  "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/60 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-500/50 focus:ring-2 focus:ring-green-500/15 focus:bg-white outline-none transition-all duration-200";

const emptyForm = { name: "", email: "", phone: "", message: "" };

const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
// At least 7 digits, allowing +, spaces, dashes and brackets (international numbers).
const isValidPhone = (v: string) => /^[+()\d\s-]+$/.test(v.trim()) && v.replace(/\D/g, "").length >= 7;

/**
 * Floating WhatsApp widget shown on every public page.
 * A greeting bubble invites visitors to chat; the button opens a short form, and
 * "Send Message" opens WhatsApp with the details filled in, addressed to our number
 * (NEXT_PUBLIC_WHATSAPP_NUMBER). The visitor taps Send in WhatsApp to deliver it.
 */
export default function WhatsAppButton() {
  const [open, setOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const [greetingDismissed, setGreetingDismissed] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [sent, setSent] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // Show the greeting bubble shortly after the page loads.
  useEffect(() => {
    const t = setTimeout(() => setShowGreeting(true), 1500);
    return () => clearTimeout(t);
  }, []);

  // Focus the first field when the popup opens; close it with Escape.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => firstFieldRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePopup();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const closePopup = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const togglePopup = () => {
    setGreetingDismissed(true);
    if (open) closePopup();
    else {
      setSent(false);
      setOpen(true);
    }
  };

  const update =
    (field: keyof typeof emptyForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const canSend =
    form.name.trim().length > 1 &&
    isValidEmail(form.email) &&
    isValidPhone(form.phone) &&
    form.message.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;

    const text = [
      "Hi! I have a question.",
      "",
      `Name: ${form.name.trim()}`,
      `Email: ${form.email.trim()}`,
      `Phone: ${form.phone.trim()}`,
      "",
      form.message.trim(),
    ].join("\n");

    const url = buildSimpleWhatsAppUrl(text);
    // Open WhatsApp in a new tab; fall back to the same tab if pop-ups are blocked.
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = url;

    setSent(true);
    setForm(emptyForm);
  };

  const greetingVisible = showGreeting && !greetingDismissed && !open;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3">
      {/* ───── Popup form ───── */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="whatsapp-chat-popup"
            role="dialog"
            aria-labelledby="whatsapp-chat-title"
            className="w-[calc(100vw-2rem)] max-w-sm bg-white rounded-3xl shadow-2xl shadow-black/20 border border-gray-100 overflow-hidden origin-bottom-right"
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ duration: 0.25, ease: [0.25, 0.4, 0.25, 1] }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-5 py-4 flex items-center gap-3">
              <div className="relative w-11 h-11 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <FaWhatsapp className="w-6 h-6 text-white" />
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-lime-300 border-2 border-emerald-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p id="whatsapp-chat-title" className="font-semibold text-white truncate">
                  {siteName}
                </p>
                <p className="text-xs text-white/85">We&apos;re online · Typically replies within hours</p>
              </div>
              <button
                type="button"
                onClick={closePopup}
                aria-label="Close chat"
                className="p-1.5 rounded-full text-white/90 hover:bg-white/20 transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 max-h-[70vh] overflow-y-auto">
              {sent ? (
                <div className="text-center py-6">
                  <FiCheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                  <p className="font-semibold text-gray-900 mb-1">WhatsApp is ready!</p>
                  <p className="text-sm text-gray-500 leading-relaxed mb-5">
                    Your message is filled in. Tap <strong>Send</strong> in WhatsApp and we&apos;ll reply shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="text-sm font-semibold text-green-600 hover:text-green-700"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                  <div className="bg-gray-100 text-gray-700 text-sm rounded-2xl rounded-tl-sm px-4 py-2.5 mb-4 w-fit max-w-[90%]">
                    Hi there 👋 How can we help you today?
                  </div>

                  <label className="block">
                    <span className="sr-only">Your name</span>
                    <input
                      ref={firstFieldRef}
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Your name *"
                      value={form.name}
                      onChange={update("name")}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="sr-only">Email address</span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="Email address *"
                      value={form.email}
                      onChange={update("email")}
                      aria-invalid={form.email !== "" && !isValidEmail(form.email)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="sr-only">Phone number</span>
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="Phone number (with country code) *"
                      value={form.phone}
                      onChange={update("phone")}
                      aria-invalid={form.phone !== "" && !isValidPhone(form.phone)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="sr-only">Your message</span>
                    <textarea
                      required
                      rows={3}
                      placeholder="Your message *"
                      value={form.message}
                      onChange={update("message")}
                      className={`${inputClass} resize-none`}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={!canSend}
                    className="w-full inline-flex items-center justify-center gap-2 bg-green-500 text-white font-semibold py-3 rounded-xl transition-all duration-200 hover:bg-green-600 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
                  >
                    <FiSend className="w-4 h-4" />
                    Send Message
                  </button>
                  <p className="text-[11px] text-gray-400 text-center">
                    {canSend ? "Opens WhatsApp with your message ready to send." : "Please fill in all fields to send."}
                  </p>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ───── Greeting bubble + round button ───── */}
      <div className="flex items-center gap-3">
        <AnimatePresence>
          {greetingVisible && (
            <motion.div
              className="relative bg-white text-gray-800 text-sm rounded-2xl shadow-xl shadow-black/10 border border-gray-100 pl-4 pr-8 py-2.5 max-w-[220px] sm:max-w-none"
              initial={{ opacity: 0, x: 16, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 16, scale: 0.95 }}
              transition={{ duration: 0.3 }}
            >
              <button type="button" onClick={togglePopup} className="text-left">
                <span className="flex items-center gap-1.5 font-semibold text-green-600">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  We&apos;re online!
                </span>
                <span className="block">How can we help you today?</span>
              </button>
              <button
                type="button"
                onClick={() => setGreetingDismissed(true)}
                aria-label="Dismiss message"
                className="absolute top-1.5 right-1.5 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          ref={buttonRef}
          type="button"
          onClick={togglePopup}
          aria-label={open ? "Close WhatsApp chat" : "Chat with us on WhatsApp"}
          aria-expanded={open}
          aria-controls="whatsapp-chat-popup"
          className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-4 rounded-full shadow-lg shadow-green-500/40 flex-shrink-0"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1, type: "spring", stiffness: 200, damping: 15 }}
          whileHover={{ scale: 1.1, boxShadow: "0 10px 40px rgba(34,197,94,0.5)" }}
          whileTap={{ scale: 0.9 }}
        >
          {open ? (
            <FiX className="w-7 h-7" />
          ) : (
            <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}>
              <FaWhatsapp className="w-7 h-7" />
            </motion.div>
          )}
        </motion.button>
      </div>
    </div>
  );
}
