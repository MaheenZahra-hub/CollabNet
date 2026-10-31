import React from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';

/**
 * Student Dashboard View (Placeholder Scaffold)
 * Landing workspace for authenticated students to track active projects and teammates.
 */
export default function StudentDashboard() {
  return (
    <>
      <Navbar />
      <main className="section-container" style={{ padding: '80px 0', minHeight: '60vh' }}>
        <div className="section-heading">
          <span className="section-label">STUDENT PORTAL</span>
          <h2>Your <span>Dashboard</span></h2>
          <p>Track your projects, pending team invitations, and collaboration workspace.</p>
        </div>
        <div style={{ textAlign: 'center', color: 'var(--gray)', fontSize: '14px' }}>
          Student dashboard views are being populated.
        </div>
      </main>
      <Footer />
    </>
  );
}