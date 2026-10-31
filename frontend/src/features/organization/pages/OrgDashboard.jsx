import React from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';

/**
 * Organization Dashboard View (Placeholder Scaffold)
 * Workspace for campus organizations, clubs, and societies to post opportunities.
 */
export default function OrgDashboard() {
  return (
    <>
      <Navbar />
      <main className="section-container" style={{ padding: '80px 0', minHeight: '60vh' }}>
        <div className="section-heading">
          <span className="section-label">ORGANIZATION PORTAL</span>
          <h2>Campus <span>Management</span></h2>
          <p>Manage posted opportunities, verify applicants, and interact with students.</p>
        </div>
        <div style={{ textAlign: 'center', color: 'var(--gray)', fontSize: '14px' }}>
          Organization management portal is being populated.
        </div>
      </main>
      <Footer />
    </>
  );
}