'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface MockMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  isMe: boolean;
}

const initialDirectMessages: MockMessage[] = [
  { id: '1', sender: 'Ada Lovelace', text: 'Hey there! Did you get a chance to inspect the new socket server?', time: '10:24 AM', isMe: false },
  { id: '2', sender: 'You', text: 'Yes! I just verified the connection and response schemas.', time: '10:25 AM', isMe: true },
  { id: '3', sender: 'Ada Lovelace', text: 'Awesome! The real-time updates should be working instantly now.', time: '10:25 AM', isMe: false },
];

const initialGroupMessages: MockMessage[] = [
  { id: '1', sender: 'Grace Hopper', text: 'Team, I just pushed the final API documentation in the root path.', time: '09:15 AM', isMe: false },
  { id: '2', sender: 'Ada Lovelace', text: 'Looks perfect Grace! I verified it matches the production endpoints.', time: '09:17 AM', isMe: false },
  { id: '3', sender: 'You', text: 'Amazing work! I am testing the group chat synchronization right now.', time: '09:20 AM', isMe: true },
];

const LandingPage: React.FC = () => {
  // Chat Simulator State
  const [simulatorMode, setSimulatorMode] = useState<'direct' | 'group'>('direct');
  const [mockMessages, setMockMessages] = useState<MockMessage[]>([]);
  const [isSimTyping, setIsSimTyping] = useState(false);
  const [simInputVal, setSimInputVal] = useState('');

  // Set up mock messages on mode change
  useEffect(() => {
    Promise.resolve().then(() => {
      if (simulatorMode === 'direct') {
        setMockMessages(initialDirectMessages);
      } else {
        setMockMessages(initialGroupMessages);
      }
      setSimInputVal('');
      setIsSimTyping(false);
    });
  }, [simulatorMode]);

  // Run a typing simulation
  const runSimulation = () => {
    if (isSimTyping) return;
    setIsSimTyping(true);
    
    const messageToType = simulatorMode === 'direct' 
      ? 'Wow, it auto-scrolls beautifully when we send!'
      : 'Let us promote Ada to group admin to rename the channel.';
      
    let currentIndex = 0;
    
    const typingInterval = setInterval(() => {
      if (currentIndex <= messageToType.length) {
        setSimInputVal(messageToType.slice(0, currentIndex));
        currentIndex++;
      } else {
        clearInterval(typingInterval);
        
        // Simulate clicking send
        setTimeout(() => {
          const newMsg: MockMessage = {
            id: Date.now().toString(),
            sender: 'You',
            text: messageToType,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isMe: true
          };
          setMockMessages(prev => [...prev, newMsg]);
          setSimInputVal('');
          
          // Simulate receiving a reply after 1.2s
          setTimeout(() => {
            setIsSimTyping(true); // Ada starts typing
            
            setTimeout(() => {
              const replyText = simulatorMode === 'direct'
                ? 'Exactly! And it does not force-scroll if you scroll up to read this.'
                : 'Done! Ada has been promoted to Admin by John.';
                
              const replyMsg: MockMessage = {
                id: (Date.now() + 1).toString(),
                sender: simulatorMode === 'direct' ? 'Ada Lovelace' : 'Ada Lovelace (Admin)',
                text: replyText,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                isMe: false
              };
              setMockMessages(prev => [...prev, replyMsg]);
              setIsSimTyping(false);
            }, 1500);
            
          }, 800);
          
        }, 300);
      }
    }, 45);
  };

  return (
    <div className="landing-layout">
      {/* Background glowing effects */}
      <div className="glow-orb orb-1"></div>
      <div className="glow-orb orb-2"></div>
      <div className="glow-orb orb-3"></div>

      {/* Navigation */}
      <header className="landing-header glass">
        <div className="logo-section">
          <div className="logo-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <span className="logo-title">Synapse Chat</span>
        </div>
        <nav className="nav-links">
          <a href="#features">Features</a>
          <a href="#tech-stack">Tech Stack</a>
          <Link href="/chat" className="btn-nav btn-primary">Launch App</Link>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="landing-main">
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-badge">Next.js & Socket.io Powered</div>
            <h1 className="hero-title">
              Real-Time Messaging <br />
              <span className="text-glow">Reimagined.</span>
            </h1>
            <p className="hero-subtitle">
              A high-performance chat client featuring instant login, one-to-one threads, dynamic group chats, and persistent drafts. Built with vanilla styles for extreme responsive fluidity.
            </p>
            <div className="hero-actions">
              <Link href="/chat" className="btn-primary hero-btn">
                Launch Application
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </Link>
              <Link href="/login" className="btn-secondary hero-btn">
                Log In
              </Link>
            </div>
          </div>

          {/* Interactive Chat Simulator */}
          <div className="hero-showcase">
            <div className="showcase-card glass">
              <div className="showcase-header">
                <div className="showcase-chat-info">
                  <div className="avatar">
                    {simulatorMode === 'direct' ? 'AL' : 'PT'}
                  </div>
                  <div>
                    <div className="showcase-name">
                      {simulatorMode === 'direct' ? 'Ada Lovelace' : 'Project Apollo'}
                    </div>
                    <div className="showcase-status">
                      {isSimTyping ? 'typing...' : simulatorMode === 'direct' ? 'Active Now' : '3 participants'}
                    </div>
                  </div>
                </div>

                <div className="showcase-toggle">
                  <button 
                    className={`toggle-btn ${simulatorMode === 'direct' ? 'active' : ''}`}
                    onClick={() => setSimulatorMode('direct')}
                  >
                    Direct Chat
                  </button>
                  <button 
                    className={`toggle-btn ${simulatorMode === 'group' ? 'active' : ''}`}
                    onClick={() => setSimulatorMode('group')}
                  >
                    Group Chat
                  </button>
                </div>
              </div>

              {/* Message flow viewport */}
              <div className="showcase-viewport scrollbar">
                {mockMessages.map((msg) => (
                  <div key={msg.id} className={`showcase-msg-row ${msg.isMe ? 'sent' : 'received'}`}>
                    {!msg.isMe && simulatorMode === 'group' && (
                      <span className="showcase-sender-name">{msg.sender}</span>
                    )}
                    <div className="showcase-bubble">
                      <div>{msg.text}</div>
                      <div className="showcase-time">{msg.time}</div>
                    </div>
                  </div>
                ))}
                {isSimTyping && (
                  <div className="showcase-msg-row received">
                    <div className="showcase-bubble typing-bubble">
                      <div className="typing-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input simulator */}
              <div className="showcase-footer">
                <input 
                  type="text" 
                  className="showcase-input" 
                  placeholder="Type a message..." 
                  value={simInputVal}
                  readOnly 
                />
                <button 
                  className="showcase-send btn-primary"
                  onClick={runSimulation}
                  disabled={isSimTyping}
                >
                  {isSimTyping ? (
                    <>
                      <span className="btn-text-desktop">Simulating...</span>
                      <span className="btn-text-mobile">Wait...</span>
                    </>
                  ) : (
                    <>
                      <span className="btn-text-desktop">Try Live Send</span>
                      <span className="btn-text-mobile">Try Live Send</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Features grid */}
        <section id="features" className="features-section">
          <h2 className="section-title-center">Engineered for Seamless Collaboration</h2>
          <div className="features-grid">
            <div className="feature-card glass">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <h3>Socket.io Engine</h3>
              <p>Real-time delivery. Instantly injects incoming message payloads into the conversation flow without poll delays.</p>
            </div>

            <div className="feature-card glass">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              </div>
              <h3>Smart Scroll Sync</h3>
              <p>Autoscrolls when you send or receive new chats, but stays put if you scroll up to inspect conversation history.</p>
            </div>

            <div className="feature-card glass">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </div>
              <h3>Draft Preservation</h3>
              <p>Input text drafts cache automatically in memory per contact, letting you switch chats freely without losing text.</p>
            </div>

            <div className="feature-card glass">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3>Group Administration</h3>
              <p>Full group capabilities: add users, kick participants, promote members to admin, or edit group names dynamically.</p>
            </div>
          </div>
        </section>

        {/* Tech Stack details */}
        <section id="tech-stack" className="tech-section">
          <h2 className="section-title-center">Modern Stack. Zero Bloat.</h2>
          <p className="tech-subtitle">Crafted with lightweight, industry-standard technologies to ensure modular maintainability.</p>
          <div className="tech-container">
            <div className="tech-item glass">
              <span className="tech-name">Next.js 15</span>
              <span className="tech-desc">Client Routing & App Layout Architecture</span>
            </div>
            <div className="tech-item glass">
              <span className="tech-name">TypeScript</span>
              <span className="tech-desc">Strict compilation types for REST & Socket schemas</span>
            </div>
            <div className="tech-item glass">
              <span className="tech-name">Socket.io</span>
              <span className="tech-desc">Persistent full-duplex TCP sync layer</span>
            </div>
            <div className="tech-item glass">
              <span className="tech-name">Vanilla CSS</span>
              <span className="tech-desc">Curated design tokens & micro-transitions</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <p>&copy; {new Date().getFullYear()} Synapse Chat. Senior take-home task submission.</p>
      </footer>

      <style jsx>{`
        .landing-layout {
          min-height: 100vh;
          width: 100vw;
          overflow-y: auto;
          overflow-x: hidden;
          position: relative;
          background: var(--bg-darker);
          display: flex;
          flex-direction: column;
        }

        /* Glowing Orbs */
        .glow-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(120px);
          z-index: 0;
          opacity: 0.15;
          pointer-events: none;
        }

        .orb-1 {
          top: -10%;
          left: -10%;
          width: 50vw;
          height: 50vh;
          background: var(--primary);
        }

        .orb-2 {
          top: 30%;
          right: -10%;
          width: 45vw;
          height: 45vh;
          background: var(--accent);
        }

        .orb-3 {
          bottom: -10%;
          left: 20%;
          width: 50vw;
          height: 50vh;
          background: #8b5cf6;
        }

        /* Header */
        .landing-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem 3rem;
          position: sticky;
          top: 0;
          z-index: 100;
          border-radius: 0;
          border-left: none;
          border-right: none;
          border-top: none;
          background: rgba(10, 14, 23, 0.7);
        }

        .logo-section {
          display: flex;
          align-items: center;
          gap: 0.65rem;
        }

        .logo-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: var(--primary-gradient);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 15px var(--primary-glow);
        }

        .logo-title {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 1.15rem;
          color: var(--text-primary);
          letter-spacing: -0.01em;
        }

        .nav-links {
          display: flex;
          align-items: center;
          gap: 2rem;
        }

        .nav-links a {
          font-size: 0.9rem;
          color: var(--text-secondary);
          transition: var(--transition-fast);
        }

        .nav-links a:hover {
          color: var(--text-primary);
        }

        .btn-nav {
          padding: 0.5rem 1.25rem !important;
          border-radius: 8px !important;
          font-size: 0.85rem !important;
        }

        /* Main structure */
        .landing-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          z-index: 10;
        }

        .hero-section {
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 4rem;
          padding: 6rem 3rem;
          align-items: center;
          max-width: 1200px;
          margin: 0 auto;
          width: 100%;
        }

        .hero-content {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 1.5rem;
        }

        .hero-badge {
          background: rgba(99, 102, 241, 0.1);
          border: 1px solid rgba(99, 102, 241, 0.25);
          color: #818cf8;
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 0.35rem 0.75rem;
          border-radius: 99px;
        }

        .hero-title {
          font-size: 3.25rem;
          line-height: 1.15;
          color: var(--text-primary);
          font-weight: 800;
        }

        .text-glow {
          background: linear-gradient(135deg, #00ffd1 0%, #3b82f6 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .hero-subtitle {
          font-size: 1.1rem;
          line-height: 1.6;
          color: var(--text-secondary);
        }

        .hero-actions {
          display: flex;
          gap: 1rem;
          margin-top: 0.5rem;
        }

        .hero-btn {
          padding: 0.85rem 1.75rem !important;
        }

        /* Showcase Card */
        .hero-showcase {
          display: flex;
          justify-content: center;
        }

        .showcase-card {
          width: 100%;
          max-width: 440px;
          height: 480px;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 20px 40px rgba(0,0,0,0.4);
          background: rgba(10, 14, 23, 0.65);
        }

        .avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--primary-gradient);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.85rem;
          box-shadow: 0 4px 10px rgba(99, 102, 241, 0.2);
          flex-shrink: 0;
        }

        .btn-text-mobile {
          display: none;
        }

        .btn-text-desktop {
          display: inline;
        }

        .showcase-header {
          padding: 1rem 1.25rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--border-light);
          background: rgba(10, 14, 23, 0.4);
        }

        .showcase-chat-info {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .showcase-name {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .showcase-status {
          font-size: 0.72rem;
          color: var(--accent);
        }

        .showcase-toggle {
          display: flex;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-light);
          padding: 2px;
          border-radius: 8px;
        }

        .toggle-btn {
          font-size: 0.7rem;
          font-weight: 600;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
          color: var(--text-secondary);
          transition: var(--transition-fast);
        }

        .toggle-btn.active {
          background: rgba(255, 255, 255, 0.08);
          color: var(--text-primary);
          border: 1px solid var(--border-light);
        }

        .showcase-viewport {
          flex: 1;
          overflow-y: auto;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          background: rgba(5, 7, 12, 0.2);
        }

        .showcase-msg-row {
          display: flex;
          flex-direction: column;
          max-width: 80%;
        }

        .showcase-sender-name {
          font-size: 0.68rem;
          font-weight: 600;
          color: var(--accent);
          margin-bottom: 2px;
          margin-left: 6px;
        }

        .showcase-bubble {
          padding: 0.55rem 0.75rem;
          border-radius: 12px;
          font-size: 0.85rem;
          line-height: 1.4;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .showcase-msg-row.sent {
          align-self: flex-end;
        }

        .showcase-msg-row.sent .showcase-bubble {
          background: var(--primary-gradient);
          color: white;
          border-bottom-right-radius: 2px;
        }

        .showcase-msg-row.received {
          align-self: flex-start;
        }

        .showcase-msg-row.received .showcase-bubble {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--border-light);
          color: var(--text-primary);
          border-bottom-left-radius: 2px;
        }

        .showcase-time {
          font-size: 0.6rem;
          opacity: 0.6;
          align-self: flex-end;
        }

        .showcase-footer {
          padding: 0.75rem 1rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          border-top: 1px solid var(--border-light);
          background: rgba(10, 14, 23, 0.4);
        }

        .showcase-input {
          flex: 1;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-light);
          border-radius: 10px;
          padding: 0.5rem 0.75rem;
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .showcase-send {
          padding: 0.5rem 1rem !important;
          font-size: 0.78rem !important;
          border-radius: 10px !important;
          box-shadow: none !important;
        }

        /* Typing Dots */
        .typing-bubble {
          padding: 0.5rem 0.75rem !important;
        }

        .typing-dots {
          display: flex;
          gap: 4px;
          align-items: center;
          height: 12px;
        }

        .typing-dots span {
          width: 6px;
          height: 6px;
          background: var(--text-muted);
          border-radius: 50%;
          animation: typeBounce 1.2s infinite;
        }

        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }

        @keyframes typeBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        /* Features Section */
        .features-section {
          padding: 6rem 3rem;
          background: rgba(5, 7, 12, 0.4);
          border-top: 1px solid var(--border-light);
          border-bottom: 1px solid var(--border-light);
        }

        .section-title-center {
          font-size: 2.2rem;
          text-align: center;
          margin-bottom: 3.5rem;
          color: var(--text-primary);
        }

        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 2rem;
          max-width: 1200px;
          margin: 0 auto;
          width: 100%;
        }

        .feature-card {
          padding: 2.5rem 2rem;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          transition: var(--transition-normal);
        }

        .feature-card:hover {
          transform: translateY(-5px);
          background: rgba(255, 255, 255, 0.02);
          border-color: var(--border-medium);
        }

        .feature-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: rgba(99, 102, 241, 0.1);
          color: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .feature-card h3 {
          font-size: 1.15rem;
          color: var(--text-primary);
        }

        .feature-card p {
          font-size: 0.88rem;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        /* Tech Section */
        .tech-section {
          padding: 6rem 3rem;
          max-width: 1200px;
          margin: 0 auto;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .tech-subtitle {
          font-size: 1rem;
          color: var(--text-secondary);
          margin-top: 0.5rem;
          margin-bottom: 3rem;
          text-align: center;
        }

        .tech-container {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1.5rem;
          width: 100%;
        }

        .tech-item {
          padding: 1.5rem;
          border-radius: 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.5rem;
        }

        .tech-name {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 1.1rem;
          color: var(--text-primary);
        }

        .tech-desc {
          font-size: 0.78rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }

        /* Footer */
        .landing-footer {
          padding: 2.5rem 3rem;
          border-top: 1px solid var(--border-light);
          text-align: center;
          font-size: 0.8rem;
          color: var(--text-muted);
          z-index: 10;
        }

        /* Responsive Layouts */
        @media (max-width: 992px) {
          .hero-section {
            grid-template-columns: 1fr;
            text-align: center;
            gap: 3rem;
            padding: 4rem 1.5rem;
          }

          .hero-content {
            align-items: center;
          }

          .hero-title {
            font-size: 2.75rem;
          }

          .hero-actions {
            justify-content: center;
            width: 100%;
          }

          .tech-container {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 768px) {
          .landing-header {
            padding: 1rem 1.5rem;
          }

          .nav-links a:not(.btn-nav) {
            display: none;
          }

          .features-section, .tech-section {
            padding: 4rem 1.5rem;
          }

          .section-title-center {
            font-size: 1.8rem;
            margin-bottom: 2rem;
          }
        }

        @media (max-width: 480px) {
          .hero-title {
            font-size: 2.2rem;
          }
          
          .hero-actions {
            flex-direction: column;
            gap: 0.75rem;
          }
          
          .hero-btn {
            width: 100%;
          }

          .tech-container {
            grid-template-columns: 1fr;
          }

          .showcase-card {
            height: 400px;
            border-radius: 16px;
          }
          
          .showcase-header {
            padding: 0.75rem 1rem;
            flex-direction: column;
            align-items: stretch;
            gap: 0.75rem;
          }
          
          .showcase-chat-info {
            justify-content: center;
          }
          
          .showcase-toggle {
            justify-content: center;
            width: 100%;
          }
          
          .toggle-btn {
            flex: 1;
            text-align: center;
            padding: 0.35rem 0.5rem;
          }

          .showcase-viewport {
            padding: 0.85rem;
            gap: 0.6rem;
          }

          .showcase-footer {
            padding: 0.6rem 0.75rem;
          }

          .showcase-input {
            padding: 0.45rem 0.6rem;
            font-size: 0.75rem;
          }

          .showcase-send {
            padding: 0.45rem 0.75rem !important;
            font-size: 0.75rem !important;
          }

          .btn-text-desktop {
            display: none;
          }

          .btn-text-mobile {
            display: inline;
          }
        }
      `}</style>
    </div>
  );
};

export default LandingPage;
