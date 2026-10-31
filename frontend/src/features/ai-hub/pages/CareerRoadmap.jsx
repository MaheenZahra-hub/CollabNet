import React from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';

/**
 * AI Career Roadmap Page (Placeholder)
 * Visual scaffold for generating personalized career and learning paths.
 */
export default function CareerRoadmap() {
  return (
    <>
      <Navbar />
      <main className="section-container" style={{ padding: '80px 0', minHeight: '60vh' }}>
        <div className="section-heading">
          <span className="section-label">AI HUB</span>
          <h2>Career <span>Roadmap</span></h2>
          <p>Explore suggested learning milestones and skill roadmaps powered by Gemini.</p>
        </div>
        <div style={{ textAlign: 'center', color: 'var(--gray)', fontSize: '14px' }}>
          Module interface is being constructed.
        </div>
      </main>
      <Footer />
    </>
  );
}