import React from 'react';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';

export default function TeammateDiscovery() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm text-center">
          <h1 className="text-2xl font-bold text-slate-900">🎯 Teammate Discovery</h1>
          <p className="text-slate-500 text-sm mt-2">Discover student collaborators with complementary skills.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}