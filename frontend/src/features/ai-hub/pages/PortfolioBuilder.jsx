import React from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';

/**
 * @file PortfolioBuilder.jsx
 * @description AI-powered portfolio generator view for students.
 */
export default function PortfolioBuilder() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm text-center">
          <div className="w-16 h-16 bg-violet-50 text-violet-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
            📄
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">AI Portfolio Builder</h1>
          <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
            Transform your academic milestones, repositories, and certifications into a polished tech portfolio.
          </p>
          <div className="mt-6 inline-block px-4 py-2 bg-slate-100 text-slate-600 text-xs font-semibold rounded-xl">
            Feature in development
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}