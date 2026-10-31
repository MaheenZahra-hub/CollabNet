import React, { useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * Global Top Navigation Bar
 * Handles brand logo, in-page anchor navigation links, action buttons, and mobile menu toggle.
 */
export default function Navbar() {
  // Tracks whether the mobile hamburger dropdown is open or closed
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="nav-container">
        {/* Brand Logo - Returns to top/home */}
        <Link to="/" className="logo">
          <div className="logo-mark">C</div>
          <div className="logo-name">Collab<span>Net</span></div>
        </Link>

        {/* Desktop & Mobile Navigation Links */}
        <nav className={`nav-links ${mobileOpen ? 'open' : ''}`}>
          {/* Close menu when any section link is clicked on mobile */}
          <a href="/#home" className="active" onClick={() => setMobileOpen(false)}>Home</a>
          <a href="/#about" onClick={() => setMobileOpen(false)}>About</a>
          <a href="/#features" onClick={() => setMobileOpen(false)}>Features</a>
          <a href="/#how-it-works" onClick={() => setMobileOpen(false)}>How It Works</a>
          <a href="/#organizations" onClick={() => setMobileOpen(false)}>Organizations</a>
        </nav>

        {/* Authentication Quick Action Buttons */}
        <div className="nav-actions">
          <Link to="/login" className="btn btn-outline">Log In</Link>
          <Link to="/register-student" className="btn btn-primary">Get Started</Link>
        </div>

        {/* Mobile Hamburger Toggle Button */}
        <button 
          className="mobile-menu-btn" 
          aria-label="Open navigation menu"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          ☰
        </button>
      </div>
    </header>
  );
}