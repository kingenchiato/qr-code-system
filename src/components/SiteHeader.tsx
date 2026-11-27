"use client";

import type { ReactNode } from "react";

export function SiteHeader({ active, children }: { active?: "home" | "partner" | "admin"; children?: ReactNode }) {
  return (
    <header className="site-header">
      <a className="skip" href="#main">
        本文へスキップ
      </a>
      <div className="wrap header-inner">
        <a className="brand" href="/">
          <span className="logo-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16">
              <rect x="2" y="2" width="8" height="8" rx="1.6" fill="currentColor" />
              <rect x="14" y="2" width="8" height="8" rx="1.6" fill="currentColor" />
              <rect x="2" y="14" width="8" height="8" rx="1.6" fill="currentColor" />
              <rect x="14" y="14" width="3.2" height="3.2" fill="currentColor" />
              <rect x="18.6" y="18.6" width="3.2" height="3.2" fill="currentColor" />
            </svg>
          </span>
          <span>
            <span className="brand-name">結映</span>
            <small>YUIBAE</small>
          </span>
        </a>
        <div className="header-actions">
          <nav className="nav" aria-label="主要なページ">
            <a className={active === "home" ? "navlink on" : "navlink"} href="/#demo">
              読み取り体験
            </a>
            <a className={active === "partner" ? "navlink on" : "navlink"} href="/partner">
              取引先
            </a>
            <a className={active === "admin" ? "navlink on" : "navlink"} href="/admin">
              運営
            </a>
          </nav>
          {children}
        </div>
      </div>
    </header>
  );
}
