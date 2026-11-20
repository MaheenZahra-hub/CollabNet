import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Sidebar from '../../../components/layout/Sidebar';
import Footer from '../../../components/layout/Footer';
import Spinner from '../../../components/ui/Spinner';
import Badge from '../../../components/ui/Badge';
import { useAuth } from '../../../context/authContext';
import { getStudentProfile, getStudentFirestoreDoc } from '../../../services/studentService';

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
        const [apiResult, firestoreDoc] = await Promise.allSettled([
          getStudentProfile(currentUser.uid),
          getStudentFirestoreDoc(currentUser.uid),
        ]);
        const mergedProfile = {
          ...(apiResult.status === 'fulfilled' && apiResult.value?.success ? apiResult.value.data : {}),
          ...(firestoreDoc.status === 'fulfilled' && firestoreDoc.value ? firestoreDoc.value : {}),
        };
        if (isSubscribed && Object.keys(mergedProfile).length > 0) {
          setProfile(mergedProfile);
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

  const calculateCompletion = () => {
    if (!profile) return 30;
    const fields = ['fullName', 'university', 'degree', 'graduationYear', 'bio', 'skills'];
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#F8FAFC', color: '#0F172A' }}>
      <Navbar />

      <div style={{ flex: 1, display: 'flex', width: '100%' }}>
        <Sidebar />

        <main style={{ flex: 1, maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '32px 20px', display: 'flex', flexDirection: 'column', gap: '24px', boxSizing: 'border-box' }}>
          {loading ? (
            <div style={{ padding: '96px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <Spinner size="large" />
              <p style={{ marginTop: '14px', fontSize: '14px', color: '#64748B', fontWeight: 500 }}>Loading your student workspace...</p>
            </div>
          ) : (
            <>
              {/* Error Message */}
              {error && (
                <div style={{ padding: '16px 20px', borderRadius: '16px', backgroundColor: '#FFF1F2', border: '1px solid #FECDD3', color: '#9F1239', fontSize: '14px', fontWeight: 500, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{error}</span>
                  <button
                    onClick={() => window.location.reload()}
                    style={{ fontSize: '12px', backgroundColor: '#FFE4E6', padding: '6px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 600, color: '#9F1239' }}
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Incomplete Profile Alert */}
              {isProfileIncomplete && (
                <div style={{ backgroundColor: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: '20px', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span style={{ fontSize: '24px' }}>⚡</span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#78350F' }}>
                        Your profile is {completionPercent}% complete!
                      </h4>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#92400E' }}>
                        Add your skills and bio so the AI matching engine can pair you with team projects.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/student-onboarding"
                    style={{ textDecoration: 'none', padding: '9px 18px', backgroundColor: '#D97706', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, borderRadius: '12px', whiteSpace: 'nowrap' }}
                  >
                    Complete Profile →
                  </Link>
                </div>
              )}

              {/* Welcome Banner Card */}
              <section style={{ backgroundColor: '#FFFFFF', borderRadius: '24px', padding: '28px 32px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
                    Welcome back, {profile?.fullName || currentUser?.displayName || 'Student'} 👋
                  </h1>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', fontSize: '14px', color: '#64748B', flexWrap: 'wrap' }}>
                    <span style={{ backgroundColor: '#F1F5F9', color: '#334155', padding: '4px 12px', borderRadius: '999px', fontWeight: 600, fontSize: '12px' }}>
                      🎓 {profile?.university || 'University Student'}
                    </span>
                    <span>•</span>
                    <span>{profile?.degree || 'Computer Science'}</span>
                    <span>•</span>
                    <span style={{ color: '#94A3B8' }}>Class of {profile?.graduationYear || profile?.gradYear || '2027'}</span>
                  </div>
                </div>

                <Link
                  to="/student/discovery"
                  style={{ textDecoration: 'none', padding: '10px 22px', backgroundColor: '#4F46E5', color: '#FFFFFF', fontSize: '14px', fontWeight: 600, borderRadius: '14px', boxShadow: '0 1px 2px rgba(79, 70, 229, 0.2)' }}
                >
                  Find Teammates
                </Link>
              </section>

              {/* Layout Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 340px) 1fr', gap: '24px', alignItems: 'start' }}>
                
                {/* Left Column: Quick Profile Card */}
                <aside style={{ backgroundColor: '#FFFFFF', borderRadius: '24px', padding: '24px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', backgroundColor: '#4F46E5', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '18px' }}>
                      {getInitials(profile?.fullName || currentUser?.displayName)}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h3 style={{ margin: 0, fontWeight: 700, color: '#0F172A', fontSize: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {profile?.fullName || 'Student'}
                      </h3>
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#94A3B8', wordBreak: 'break-all' }}>{currentUser?.email}</p>
                    </div>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bio</h4>
                    <p style={{ margin: 0, fontSize: '14px', color: '#475569', lineHeight: 1.6 }}>
                      {profile?.bio || 'No bio provided yet. Add a short bio to introduce your tech interests.'}
                    </p>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Skills & Tech Stack</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {profile?.skills && profile.skills.length > 0 ? (
                        profile.skills.map((skill, idx) => (
                          <span key={idx} style={{ display: 'inline-block', padding: '4px 10px', backgroundColor: '#EEF2FF', color: '#4338CA', borderRadius: '999px', fontSize: '12px', fontWeight: 600, border: '1px solid #E0E7FF' }}>
                            {skill}
                          </span>
                        ))
                      ) : (
                        <p style={{ margin: 0, fontSize: '12px', color: '#94A3B8', fontStyle: 'italic' }}>No skills listed yet.</p>
                      )}
                    </div>
                  </div>

                  <div style={{ paddingTop: '14px', borderTop: '1px solid #F1F5F9' }}>
                    <Link
                      to="/student-onboarding"
                      style={{ display: 'block', textAlign: 'center', textDecoration: 'none', padding: '10px 16px', backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', color: '#334155', fontSize: '12px', fontWeight: 700, borderRadius: '12px' }}
                    >
                      Edit Profile
                    </Link>
                  </div>
                </aside>

                {/* Right Column: AI Hub & Workspace */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  
                  {/* AI Feature Cards */}
                  <section>
                    <h2 style={{ margin: '0 0 14px 0', fontSize: '16px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>✨</span> AI Collaboration Engines
                    </h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
                      
                      {/* Teammate Discovery */}
                      <Link to="/student/discovery" style={{ textDecoration: 'none', padding: '20px', backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '160px' }}>
                        <div>
                          <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'rgba(79, 70, 229, 0.1)', color: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', marginBottom: '12px' }}>🎯</div>
                          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>AI Matchmaking</h3>
                          <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#64748B', lineHeight: 1.4 }}>Find students with complementary skills for projects.</p>
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#4F46E5', marginTop: '16px' }}>Launch Engine →</span>
                      </Link>

                      {/* Career Roadmap */}
                      <Link to="/ai-hub/career-roadmap" style={{ textDecoration: 'none', padding: '20px', backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '160px' }}>
                        <div>
                          <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'rgba(13, 148, 136, 0.1)', color: '#0D9488', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', marginBottom: '12px' }}>🗺️</div>
                          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>Career Roadmap</h3>
                          <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#64748B', lineHeight: 1.4 }}>Generate step-by-step milestones for your target tech roles.</p>
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#0D9488', marginTop: '16px' }}>View Roadmap →</span>
                      </Link>

                      {/* Portfolio Builder */}
                      <Link to="/ai-hub/portfolio-builder" style={{ textDecoration: 'none', padding: '20px', backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '160px' }}>
                        <div>
                          <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'rgba(124, 58, 237, 0.1)', color: '#7C3AED', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', marginBottom: '12px' }}>📄</div>
                          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>Portfolio Builder</h3>
                          <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#64748B', lineHeight: 1.4 }}>Turn your achievements into a polished tech portfolio.</p>
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#7C3AED', marginTop: '16px' }}>Build Portfolio →</span>
                      </Link>

                    </div>
                  </section>

                  {/* Workspace Tabs */}
                  <section style={{ backgroundColor: '#FFFFFF', borderRadius: '24px', padding: '24px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', borderBottom: '1px solid #F1F5F9', marginBottom: '24px', gap: '24px' }}>
                      {[
                        { id: 'projects', label: 'My Projects' },
                        { id: 'requests', label: 'Incoming Requests' },
                        { id: 'saved', label: 'Saved Opportunities' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          style={{
                            paddingBottom: '12px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: activeTab === tab.id ? '#4F46E5' : '#94A3B8',
                            borderBottom: activeTab === tab.id ? '2px solid #4F46E5' : '2px solid transparent',
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div style={{ textAlign: 'center', padding: '40px 16px', borderRadius: '16px', backgroundColor: '#F8FAFC', border: '1px dashed #CBD5E1' }}>
                      <div style={{ width: '48px', height: '48px', backgroundColor: '#FFFFFF', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px auto', fontSize: '20px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        📂
                      </div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1E293B' }}>No active records found</h4>
                      <p style={{ margin: '6px auto 20px auto', fontSize: '12px', color: '#64748B', maxWidth: '380px' }}>
                        {activeTab === 'projects' && "You haven't joined any project teams yet."}
                        {activeTab === 'requests' && 'No pending project team invites or requests.'}
                        {activeTab === 'saved' && 'You have not saved any opportunities or hackathons.'}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px' }}>
                        <Link to="/student/opportunities" style={{ textDecoration: 'none', padding: '8px 16px', backgroundColor: '#4F46E5', color: '#FFFFFF', fontSize: '12px', fontWeight: 600, borderRadius: '12px' }}>
                          Explore Opportunities
                        </Link>
                        <Link to="/student/projects" style={{ textDecoration: 'none', padding: '8px 16px', backgroundColor: '#FFFFFF', border: '1px solid #CBD5E1', color: '#334155', fontSize: '12px', fontWeight: 600, borderRadius: '12px' }}>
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
      </div>

      <Footer />
    </div>
  );
}