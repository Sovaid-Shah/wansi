"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/* Renders overlays on <body> so no page-level stacking context can trap them under the header. */
export function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}
