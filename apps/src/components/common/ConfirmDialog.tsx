"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, X, LucideIcon } from "lucide-react";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
  loading?: boolean;
  icon?: LucideIcon;
  confirmationPhrase?: string;
  confirmationPlaceholder?: string;
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
  loading = false,
  icon: Icon,
  confirmationPhrase,
  confirmationPlaceholder = "Type the phrase to confirm",
}: ConfirmDialogProps) {
  const [inputValue, setInputValue] = useState("");

  // Reset input when opening/closing
  useEffect(() => {
    if (!isOpen) {
      setInputValue("");
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isConfirmDisabled = loading || (confirmationPhrase ? inputValue !== confirmationPhrase : false);

  const variantStyles = {
    danger: {
      headerIcon: "text-red-500",
      button: "bg-red-500 hover:bg-red-600",
    },
    warning: {
      headerIcon: "text-amber-500",
      button: "bg-amber-500 hover:bg-amber-600",
    },
    info: {
      headerIcon: "text-[#0059CF]",
      button: "bg-[#0059CF] hover:bg-[#004ab3]",
    },
  };

  const styles = variantStyles[variant];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-white rounded-2xl border border-gray-100 overflow-hidden animate-in zoom-in-95 duration-150">

        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            {Icon ? <Icon size={20} className={styles.headerIcon} /> : <AlertTriangle size={20} className={styles.headerIcon} />}
            {title}
          </h3>
          {/* Close button */}
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition p-1 hover:bg-gray-100 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Message */}
          <p className="text-gray-600 text-sm leading-relaxed">
            {message}
          </p>

          {/* Confirmation Phrase Input */}
          {confirmationPhrase && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">
                Type <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-900 font-bold border border-gray-200">{confirmationPhrase}</span> to confirm:
              </label>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder:text-gray-300 bg-gray-50/50"
                placeholder={confirmationPlaceholder}
                autoFocus
              />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-5 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition disabled:opacity-50 text-sm"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isConfirmDisabled}
            className={`px-6 py-2.5 text-white font-semibold rounded-xl transition disabled:opacity-40 disabled:scale-100 active:scale-95 text-sm flex items-center gap-2 ${styles.button}`}
          >
            {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {loading ? "Processing..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
