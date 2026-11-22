import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import { useAuth } from '../../../context/authContext';

/**
 * Landing Page Component
 * Serves as the public home view and embedded platform overview inside StudentLayout
 * so signed-in students can browse platform sections without losing their sidebar.
 */
export default function LandingPage() {
  const { user, userRole } = useAuth();

  const primaryCtaTo =
    user && userRole === 'student'
      ? '/student-dashboard'
      : user && userRole === 'organization'
      ? '/org-dashboard'
      : '/register-student';
  const primaryCtaLabel = user ? 'Go to Dashboard' : 'Join CollabNet';
  const bottomCtaLabel = user ? 'Back to Your Workspace' : 'Get Started with CollabNet';

  return (
    <>
      <Navbar />
      <main>
        {/* 1. HERO SECTION: Main headline and introductory teaser panel */}
        <section className="hero" id="home">
          <div className="hero-container">
            <div className="hero-content">
              <span className="hero-label">A VERIFIED STUDENT COLLABORATION PLATFORM</span>
              <h1>
                Build together.<br />
                <span>Achieve more.</span>
              </h1>
              <p className="hero-description">
                CollabNet connects verified university students with the right
                people, projects, opportunities, and communities — all in one place.
              </p>
              <div className="hero-buttons">
                <Link to={primaryCtaTo} className="btn btn-primary btn-large">
                  {primaryCtaLabel}
                </Link>
                <a href="#about" className="btn btn-secondary btn-large">
                  Learn More
                </a>
              </div>
              <div className="hero-note">
                <span className="hero-note-dot"></span>
                Built for students, teams, and organizations.
              </div>
            </div>

            {/* Visual Panel: Connect, Collaborate, Create card */}
            <div className="hero-visual">
              <div className="collab-panel">
                <div className="collab-top">
                  <span className="collab-small-label">THE IDEA</span>
                  <h3>Your university, <span>connected.</span></h3>
                </div>
                <p className="collab-statement">
                  Find students who share your goals. Discover opportunities.
                  Build meaningful projects together.
                </p>
                <div className="collab-principles">
                  <div className="collab-principle">
                    <span className="collab-principle-number">01</span>
                    <h4>Connect</h4>
                    <p>Find the right people.</p>
                  </div>
                  <div className="collab-principle">
                    <span className="collab-principle-number">02</span>
                    <h4>Collaborate</h4>
                    <p>Build better teams.</p>
                  </div>
                  <div className="collab-principle">
                    <span className="collab-principle-number">03</span>
                    <h4>Create</h4>
                    <p>Turn ideas into results.</p>
                  </div>
                </div>
                <div className="collab-bottom">
                  <span>COLLABNET</span>
                  <strong>STUDENT COLLABORATION</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ABOUT SECTION: Problem statement and core value pillars */}
        <section className="section about-section" id="about">
          <div className="section-container">
            <div className="section-heading">
              <span className="section-label">ABOUT COLLABNET</span>
              <h2>Collaboration should be <span>simple.</span></h2>
              <p>
                University students often have the skills, ideas, and ambition to
                create something meaningful, but finding the right people and
                opportunities can be difficult.
              </p>
            </div>
            <div className="about-content">
              <div className="about-text">
                <p>
                  CollabNet is designed to create a trusted digital environment
                  where university students can discover one another, form teams,
                  share knowledge, and work on projects together.
                </p>
                <p>
                  Instead of relying on scattered group chats, social media posts,
                  and informal networks, CollabNet brings student collaboration
                  into one organized platform.
                </p>
              </div>
              <div className="about-points">
                <div className="about-point">
                  <span className="point-number">01</span>
                  <div>
                    <h3>Verified Student Community</h3>
                    <p>University-based verification helps create a more trustworthy environment for collaboration.</p>
                  </div>
                </div>
                <div className="about-point">
                  <span className="point-number">02</span>
                  <div>
                    <h3>Find the Right Team</h3>
                    <p>Students can discover potential teammates based on skills, interests, and project requirements.</p>
                  </div>
                </div>
                <div className="about-point">
                  <span className="point-number">03</span>
                  <div>
                    <h3>Discover Opportunities</h3>
                    <p>Projects, events, competitions, and student opportunities can be organized in one accessible space.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. FEATURES SECTION: Grid detailing primary user features */}
        <section className="section features-section" id="features">
          <div className="section-container">
            <div className="section-heading">
              <span className="section-label">PLATFORM FEATURES</span>
              <h2>Everything students need to <span>collaborate.</span></h2>
              <p>CollabNet brings the essential tools for student collaboration into one platform.</p>
            </div>
            <div className="features-grid">
              <article className="feature">
                <span className="feature-number">01</span>
                <h3>Verified Profiles</h3>
                <p>Create university-linked profiles that showcase skills, interests, experience, and areas of expertise.</p>
              </article>
              <article className="feature">
                <span className="feature-number">02</span>
                <h3>Team Finder</h3>
                <p>Discover potential teammates based on project requirements, skills, interests, and collaboration needs.</p>
              </article>
              <article className="feature">
                <span className="feature-number">03</span>
                <h3>Project Workspace</h3>
                <p>Organize project information, members, responsibilities, milestones, and collaboration details.</p>
              </article>
              <article className="feature">
                <span className="feature-number">04</span>
                <h3>Opportunity Discovery</h3>
                <p>Find competitions, events, projects, internships, and other opportunities relevant to students.</p>
              </article>
              <article className="feature feature-wide">
                <span className="feature-number">05</span>
                <div>
                  <h3>Organization Tools</h3>
                  <p>Universities, societies, clubs, and event organizers can publish opportunities, manage participants, and connect directly with verified students.</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 4. WORKFLOW SECTION: 4-step onboarding/usage path */}
        <section className="section how-section" id="how-it-works">
          <div className="section-container">
            <div className="section-heading">
              <span className="section-label">HOW IT WORKS</span>
              <h2>From idea to <span>execution.</span></h2>
              <p>A simple workflow designed around the way students actually collaborate.</p>
            </div>
            <div className="process">
              <div className="process-step">
                <span>01</span>
                <h3>Create Your Profile</h3>
                <p>Sign up using your university credentials and build a profile around your skills, interests, and goals.</p>
              </div>
              <div className="process-step">
                <span>02</span>
                <h3>Discover</h3>
                <p>Explore students, projects, opportunities, events, and communities relevant to you.</p>
              </div>
              <div className="process-step">
                <span>03</span>
                <h3>Connect</h3>
                <p>Find potential teammates and connect with people who complement your skills.</p>
              </div>
              <div className="process-step">
                <span>04</span>
                <h3>Build</h3>
                <p>Form teams, organize responsibilities, and turn your ideas into real projects.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. ORGANIZATIONS SECTION: Features tailored for societies and faculty */}
        <section className="section organization-section" id="organizations">
          <div className="section-container">
            <div className="organization-content">
              <div>
                <span className="section-label">FOR ORGANIZATIONS</span>
                <h2>Give students better <span>opportunities.</span></h2>
              </div>
              <div className="organization-description">
                <p>CollabNet is not only for students. Organizations can use the platform to reach verified university communities and build stronger engagement.</p>
                <ul>
                  <li>Publish events and opportunities</li>
                  <li>Discover relevant student talent</li>
                  <li>Manage participants</li>
                  <li>Connect with university communities</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 6. AI CAPABILITIES SECTION: Highlights features driven by the backend Gemini models */}
        <section className="section ai-section">
          <div className="section-container">
            <div className="ai-content">
              <span className="section-label">INTELLIGENT COLLABORATION</span>
              <h2>Collaboration, <span>with intelligence.</span></h2>
              <p>AI can help students make better decisions by understanding project requirements, skills, interests, and available opportunities.</p>
              <div className="ai-list">
                <div className="ai-item">
                  <span>01</span>
                  <div>
                    <h3>Team Matching</h3>
                    <p>Recommend potential teammates whose skills and interests align with a project's requirements.</p>
                  </div>
                </div>
                <div className="ai-item">
                  <span>02</span>
                  <div>
                    <h3>Opportunity Matching</h3>
                    <p>Surface relevant competitions, projects, events, and opportunities based on a student's profile.</p>
                  </div>
                </div>
                <div className="ai-item">
                  <span>03</span>
                  <div>
                    <h3>Project Scope Analysis</h3>
                    <p>Help teams evaluate project ideas, identify potential challenges, and understand required skills.</p>
                  </div>
                </div>
                <div className="ai-item">
                  <span>04</span>
                  <div>
                    <h3>Career Roadmap</h3>
                    <p>Suggest possible learning paths and project opportunities based on a student's interests and goals.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. CALL TO ACTION SECTION: Direct link to user registration */}
        <section className="cta-section">
          <div className="cta-container">
            <h2>Your next great project <span>starts with a team.</span></h2>
            <p>Connect with students, discover opportunities, and turn ideas into something real.</p>
            <Link to={primaryCtaTo} className="btn btn-primary btn-large">
              {bottomCtaLabel}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}