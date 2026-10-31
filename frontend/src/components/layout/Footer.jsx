import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Global Footer Component
 * Contains platform branding summary, categorized site navigation links, and copyright metadata.
 */
export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Brand identity column */}
        <div className="footer-brand">
          <Link to="/" className="logo">
            <div className="logo-mark">C</div>
            <div className="logo-name">Collab<span>Net</span></div>
          </Link>
          <p>
            A verified student collaboration platform built to help university
            communities connect, collaborate, and create.
          </p>
        </div>

        {/* Navigation column: Platform anchor links */}
        <div className="footer-column">
          <h4>PLATFORM</h4>
          <a href="/#about">About</a>
          <a href="/#features">Features</a>
          <a href="/#how-it-works">How It Works</a>
        </div>

        {/* Navigation column: Community links */}
        <div className="footer-column">
          <h4>COMMUNITY</h4>
          <Link to="/login">Students</Link>
          <a href="/#organizations">Organizations</a>
          <a href="/#features">Opportunities</a>
        </div>

        {/* Navigation column: Legal & Contact */}
        <div className="footer-column">
          <h4>INFORMATION</h4>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Contact</a>
        </div>
      </div>

      {/* Copyright row */}
      <div className="footer-bottom">
        <p>© 2026 CollabNet. All rights reserved.</p>
        <div>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
        </div>
      </div>
    </footer>
  );
}