import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import Spinner from '../../../components/ui/Spinner';
import Badge from '../../../components/ui/Badge';
import { useAuth } from '../../../context/AuthContext';
import { getStudentProfile } from '../../../services/studentService';

export default function StudentDashboard() {
  const { currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('projects'); // 'projects' | 'requests' | 'saved'

  useEffect(() => {
    let isSubscribed = true;

    async function loadData() {
      if (!currentUser?.uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const result = await getStudentProfile(currentUser.uid);
        if (isSubscribed && result.success) {
          setProfile(result.data);
        }
      } catch (err) {
        if (isSubscribed) {
          console.error('Failed to load student profile:', err);
          setError('Could not retrieve profile data. Please refresh.');
        }
      } finally {
        if (isSubscribed) setLoading(false);
      }
    }

    loadData();

    return () => {
      isSubscribed = false;
    };
  }, [currentUser]);

  // Profile completion calculation
  const calculateCompletion = () => {
    if (!profile) return 30; // default baseline for newly registered auth accounts
    const fields = ['fullName', 'university', 'degree', 'gradYear', 'bio', 'skills'];
    const completed = fields.filter((f) => {
      if (Array.isArray(profile[f])) return profile[f].length > 0;
      return Boolean(profile[f]);
    });
    return Math.round((completed.length / fields.length) * 100);
  };

  const completionPercent = calculateCompletion();
  const isProfileIncomplete = completionPercent < 75;

  const getInitials = (name) => {
    if (!name) return 'CN';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Loading Spinner */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center">
            <Spinner size="large" />
            <p className="mt-3 text-sm font-medium text-slate-500">Loading your student workspace...</p>
          </div>
        ) : (
          <>
            {/* Error Message Notice */}
            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex justify-between items-center">
                <span>{error}</span>
                <button
                  onClick={() => window.location.reload()}
                  className="text-xs bg-rose-100 hover:bg-rose-200 px-3 py-1.5 rounded-lg font-semibold transition"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Incomplete Profile Banner */}
            {isProfileIncomplete && (
              <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3.5">
                  <span className="text-2xl">⚡</span>
                  <div>
                    <h4 className="text-sm font-bold text-amber-950">
                      Your profile is {completionPercent}% complete!
                    </h4>
                    <p className="text-xs sm:text-sm text-amber-800/80 mt-0.5">
                      Add your skills and bio so the AI matching engine can pair you with team projects.
                    </p>
                  </div>
                </div>
                <Link
                  to="/student/portfolio"
                  className="whitespace-nowrap px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl shadow-xs transition"
                >
                  Complete Profile →
                </Link>
              </div>
            )}

            {/* Welcome Banner Card */}
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Welcome back, {profile?.fullName || currentUser?.displayName || 'Student'} 👋
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs sm:text-sm text-slate-500 font-medium">
                  <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 px-3 py-1 rounded-full font-semibold">
                    🎓 {profile?.university || 'University Student'}
                  </span>
                  <span>•</span>
                  <span>{profile?.degree || 'Computer Science'}</span>
                  <span>•</span>
                  <span className="text-slate-400">Class of {profile?.gradYear || '2027'}</span>
                </div>
              </div>

              <Link
                to="/student/discovery"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-2xl shadow-sm transition"
              >
                Find Teammates
              </Link>
            </section>

            {/* Main Content Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Quick Profile Card */}
              <aside className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                    {getInitials(profile?.fullName || currentUser?.displayName)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base leading-snug">
                      {profile?.fullName || 'Student'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 break-all">{currentUser?.email}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Bio
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {profile?.bio || 'No bio provided yet. Add a short bio to introduce your tech interests.'}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                    Skills & Tech Stack
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile?.skills && profile.skills.length > 0 ? (
                      profile.skills.map((skill, idx) => (
                        <Badge key={idx} variant="primary">
                          {skill}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic">No skills listed yet.</p>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <Link
                    to="/student/portfolio"
                    className="w-full inline-flex justify-center items-center py-2.5 px-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                  >
                    Edit Profile
                  </Link>
                </div>
              </aside>

              {/* Right Column: AI Hub & Workspace */}
              <div className="lg:col-span-8 space-y-6">
                {/* AI Feature Cards */}
                <section>
                  <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <span>✨</span> AI Collaboration Engines
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Teammate Matcher */}
                    <Link
                      to="/student/discovery"
                      className="group p-5 bg-gradient-to-br from-indigo-50/40 to-white rounded-3xl border border-indigo-100/70 hover:border-indigo-300 transition duration-150 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center text-xl mb-3">
                          🎯
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 transition">
                          AI Matchmaking
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          Find students with complementary skills for projects.
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-indigo-600 mt-4 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Launch Engine →
                      </span>
                    </Link>

                    {/* AI Career Roadmap */}
                    <Link
                      to="/ai-hub/career-roadmap"
                      className="group p-5 bg-gradient-to-br from-teal-50/40 to-white rounded-3xl border border-teal-100/70 hover:border-teal-300 transition duration-150 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="w-10 h-10 rounded-2xl bg-teal-600/10 text-teal-600 flex items-center justify-center text-xl mb-3">
                          🗺️
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-600 transition">
                          Career Roadmap
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          Generate step-by-step milestones for your target tech roles.
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-teal-600 mt-4 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        View Roadmap →
                      </span>
                    </Link>

                    {/* AI Portfolio Builder */}
                    <Link
                      to="/ai-hub/portfolio-builder"
                      className="group p-5 bg-gradient-to-br from-violet-50/40 to-white rounded-3xl border border-violet-100/70 hover:border-violet-300 transition duration-150 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="w-10 h-10 rounded-2xl bg-violet-600/10 text-violet-600 flex items-center justify-center text-xl mb-3">
                          📄
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm group-hover:text-violet-600 transition">
                          Portfolio Builder
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          Turn your achievements into a polished tech portfolio.
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-violet-600 mt-4 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Build Portfolio →
                      </span>
                    </Link>
                  </div>
                </section>

                {/* Active Workspace / Tabs */}
                <section className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                  <div className="flex border-b border-slate-100 mb-6 gap-6">
                    {[
                      { id: 'projects', label: 'My Projects' },
                      { id: 'requests', label: 'Incoming Requests' },
                      { id: 'saved', label: 'Saved Opportunities' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`pb-3 text-xs sm:text-sm font-semibold transition-colors relative ${
                          activeTab === tab.id
                            ? 'text-indigo-600'
                            : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {tab.label}
                        {activeTab === tab.id && (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Tab Empty State */}
                  <div className="text-center py-10 px-4 rounded-2xl bg-slate-50/70 border border-dashed border-slate-200">
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-xs mx-auto mb-3 text-xl">
                      📂
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">No active records found</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
                      {activeTab === 'projects' &&
                        "You haven't joined any project teams yet."}
                      {activeTab === 'requests' &&
                        'No pending project team invites or requests.'}
                      {activeTab === 'saved' &&
                        'You have not saved any opportunities or hackathons.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <Link
                        to="/student/opportunities"
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition"
                      >
                        Explore Opportunities
                      </Link>
                      <Link
                        to="/student/projects"
                        className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition"
                      >
                        Create a Project Post
                      </Link>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}