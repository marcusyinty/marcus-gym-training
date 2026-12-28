import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ToastProps {
  text: string | null;
  closeLabel: string;
  onClose: () => void;
}

const SHOWN_MS = 12_000;

// A short notice at the top that leaves by itself
export const Toast: React.FC<ToastProps> = ({ text, closeLabel, onClose }) => {
  useEffect(() => {
    if (!text) return;
    const timer = window.setTimeout(onClose, SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [text]);
  return (
    // Always in the page, so screen readers notice when it gets a text
    <div role="status">
      {text && (
        <div className="toast" data-toast>
          <p>{text}</p>
          <button type="button" onClick={onClose} aria-label={closeLabel}>
            <X />
          </button>
        </div>
      )}
    </div>
  );
};
