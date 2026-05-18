import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getPortfolio } from '../api';
import { 
  Code, 
  Camera, 
  Briefcase, 
  Mail, 
  FileText, 
  ExternalLink, 
  Award, 
  Cpu, 
  Send, 
  Eye, 
  Download, 
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import Lenis from 'lenis';

// ==========================================
// 1. DYNAMIC CANVAS PARTICLE BACKGROUND
// ==========================================
const AmbientCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Resize Handler
    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Track mouse coordinates
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = e.clientX;
      mouseRef.current.targetY = e.clientY;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Particle Blueprint
    class Particle {
      x: number = 0;
      y: number = 0;
      baseX: number = 0;
      baseY: number = 0;
      size: number = 0;
      speedX: number = 0;
      speedY: number = 0;
      color: string = '';
      opacity: number = 0;
      angle: number = 0;

      constructor() {
        this.reset();
      }

      reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.baseX = this.x;
        this.baseY = this.y;
        this.size = Math.random() * 1.5 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.15;
        this.speedY = (Math.random() - 0.5) * 0.15;
        this.opacity = Math.random() * 0.5 + 0.2;
        this.angle = Math.random() * Math.PI * 2;
        const colors = [
          'rgba(0, 242, 254, 0.4)', // cyan
          'rgba(192, 132, 252, 0.4)', // purple
          'rgba(255, 255, 255, 0.2)'  // white
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
      }

      update(mx: number, my: number) {
        // Natural Drifting
        this.x += this.speedX;
        this.y += this.speedY;

        // Wrap around boundaries
        if (this.x < 0) this.x = width;
        if (this.x > width) this.x = 0;
        if (this.y < 0) this.y = height;
        if (this.y > height) this.y = 0;

        // Apply interactive force vector
        const dx = this.x - mx;
        const dy = this.y - my;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const maxForceDist = 180;

        if (distance < maxForceDist) {
          const force = (maxForceDist - distance) / maxForceDist;
          const angle = Math.atan2(dy, dx);
          // Push particles gently away from the mouse cursor
          this.x += Math.cos(angle) * force * 1.5;
          this.y += Math.sin(angle) * force * 1.5;
        }
      }

      draw(c: CanvasRenderingContext2D) {
        c.beginPath();
        c.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.fill();
      }
    }

    // Generate particle list
    const particleCount = Math.min(80, Math.floor((width * height) / 18000));
    const particles: Particle[] = [];
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    // Render loop
    const animate = () => {
      ctx.fillStyle = 'rgba(3, 3, 3, 0.15)'; // trails
      ctx.fillRect(0, 0, width, height);

      // Lerp mouse coordinate values for organic response
      const m = mouseRef.current;
      m.x += (m.targetX - m.x) * 0.08;
      m.y += (m.targetY - m.y) * 0.08;

      particles.forEach((particle) => {
        particle.update(m.x, m.y);
        particle.draw(ctx);
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed-canvas" />;
};

// ==========================================
// 2. COUNTER CARD HELPER (ANIMATES VALUES)
// ==========================================
const CounterCard: React.FC<{ label: string; limit: number; suffix?: string }> = ({ label, limit, suffix = '' }) => {
  const [count, setCount] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let observer: IntersectionObserver;
    let start = 0;
    const duration = 2000;
    const stepTime = 30;
    const steps = Math.ceil(duration / stepTime);
    const increment = limit / steps;

    const handleAnimate = () => {
      let currentStep = 0;
      const timer = setInterval(() => {
        currentStep++;
        start += increment;
        if (currentStep >= steps) {
          setCount(limit);
          clearInterval(timer);
        } else {
          setCount(Math.floor(start));
        }
      }, stepTime);
    };

    if (cardRef.current) {
      observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          handleAnimate();
          observer.disconnect();
        }
      }, { threshold: 0.1 });
      observer.observe(cardRef.current);
    }

    return () => {
      if (observer) observer.disconnect();
    };
  }, [limit]);

  return (
    <div ref={cardRef} className="counter-card">
      <div className="counter-num">{count}{suffix}</div>
      <div className="counter-label">{label}</div>
    </div>
  );
};

// ==========================================
// MAIN COMPONENT
// ==========================================
const Home: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [clickCount, setClickCount] = useState(0);
  const [activeTab, setActiveTab] = useState<'frontend' | 'backend' | 'databases' | 'tools'>('frontend');
  const [activeFilter, setActiveFilter] = useState<string>('All');
  
  // Cinematic Intro state
  const [showIntro, setShowIntro] = useState(true);
  const [introProgress, setIntroProgress] = useState(0);
  const [introBootMsg, setIntroBootMsg] = useState('Initializing quantum core...');
  const [isBooted, setIsBooted] = useState(false);
  const [, setIntroWarp] = useState(false);

  // PDF/Image Modal state
  const [activeDoc, setActiveDoc] = useState<{ name: string; url: string; type: string } | null>(null);

  // Form submission feedback state
  const [formStatus, setFormStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [toast, setToast] = useState<{ show: boolean; msg: string; success: boolean }>({ show: false, msg: '', success: true });

  const navigate = useNavigate();

  // 1. Fetch data from CMS backend
  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await getPortfolio();
        setData(result);
      } catch (error) {
        console.error('Failed to load portfolio', error);
      }
    };
    fetchData();
  }, []);

  // 2. Lenis Smooth scroll initialization
  useEffect(() => {
    if (showIntro) return;
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true
    });

    const raf = (time: number) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, [showIntro]);

  // 3. Cinematic Intro loading timeline simulation
  useEffect(() => {
    const bootMessages = [
      'Establishing neural bridge...',
      'Defragmenting spatial layers...',
      'Configuring glassmorphic canvas matrix...',
      'Compiling cinematic UI shaders...',
      'Encrypting data portals...',
      'System fully operational.'
    ];

    if (showIntro) {
      const startTime = Date.now();
      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const rawProgress = Math.min(100, (elapsed / 4000) * 100);
        
        setIntroProgress(rawProgress);

        // Switch messaging based on completion percentages
        const messageIndex = Math.min(
          bootMessages.length - 1,
          Math.floor((rawProgress / 100) * bootMessages.length)
        );
        setIntroBootMsg(bootMessages[messageIndex]);

        if (rawProgress >= 100) {
          clearInterval(interval);
          setIsBooted(true);
        }
      }, 50);

      return () => clearInterval(interval);
    }
  }, [showIntro]);

  // 4. Removed custom cursor tracking - Native mouse active

  // 5. Typing Roles Loop
  const roles = ["Full Stack Developer", "UI/UX Designer", "AI with Cyber Security", "Creative Programmer"];
  const [roleIndex, setRoleIndex] = useState(0);
  const [currentTypedText, setCurrentTypedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (showIntro || !data) return;
    let timer: any;
    const activeRole = roles[roleIndex];

    if (isDeleting) {
      timer = setTimeout(() => {
        setCurrentTypedText((prev) => prev.slice(0, -1));
      }, 40);
    } else {
      timer = setTimeout(() => {
        setCurrentTypedText((prev) => activeRole.slice(0, prev.length + 1));
      }, 90);
    }

    if (!isDeleting && currentTypedText === activeRole) {
      timer = setTimeout(() => setIsDeleting(true), 2000);
    } else if (isDeleting && currentTypedText === '') {
      setIsDeleting(false);
      setRoleIndex((prev) => (prev + 1) % roles.length);
    }

    return () => clearTimeout(timer);
  }, [currentTypedText, isDeleting, roleIndex, showIntro, data]);

  // Handle secret 5 clicks on name -> redirect
  const handleNameClick = () => {
    const nextCount = clickCount + 1;
    setClickCount(nextCount);
    
    // Toast notification showing count remaining
    if (nextCount < 5) {
      showToastNotification(`Decryption sequence triggered: ${5 - nextCount} keystrokes remain.`, true);
    }

    if (nextCount >= 5) {
      setClickCount(0);
      showToastNotification(`System decrypted. Entering administration terminal...`, true);
      setTimeout(() => navigate('/admin'), 1000);
    }
  };

  const showToastNotification = (msg: string, success: boolean) => {
    setToast({ show: true, msg, success });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 4000);
  };

  // Simulate Contact Submission
  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormStatus('sending');

    setTimeout(() => {
      setFormStatus('success');
      showToastNotification('Secure connection established! Your message has been sent successfully.', true);
      // Reset form
      const form = e.target as HTMLFormElement;
      form.reset();
    }, 1800);
  };

  // Skip / Enter Intro Sequence
  const handleEnterSystem = () => {
    setIntroWarp(true);
    setTimeout(() => {
      setShowIntro(false);
    }, 800);
  };

  if (!data) {
    return (
      <div className="loader-container">
        <div className="cinematic-loader">
          <div className="loader-glow-circle" />
          <div className="loader-text">Booting core matrix</div>
        </div>
      </div>
    );
  }

  // Filter projects by category capsule
  const filteredProjects = activeFilter === 'All'
    ? data.projects
    : data.projects?.filter((p: any) => p.category === activeFilter) || [];

  return (
    <>
      {/* NATIVE SYSTEM CURSOR RESTORED */}
      
      {/* 2. NEON SCANNERS & NOISE OVERLAY */}
      <div className="grid-background" />
      <div className="glow-overlay" />
      <div className="noise-overlay" />
      <div className="scanlines" />

      {/* 3. AUDIO-ACTIVE DRIFT CANVAS */}
      <AmbientCanvas />

      {/* ==========================================
          CINEMATIC BOOT INTRO SEQUENCE
          ========================================== */}
      <AnimatePresence>
        {showIntro && (
          <motion.div 
            className="intro-container"
            exit={{ opacity: 0, filter: 'blur(30px) brightness(1.5)', scale: 1.1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="intro-content">
              {/* Floating glow ring behind text */}
              <div 
                className="avatar-glow-ring" 
                style={{ width: '400px', height: '400px', top: '-100px', left: '-100px' }} 
              />
              
              <div className="intro-title-wrapper">
                <motion.h1 
                  initial={{ opacity: 0, scale: 0.8, filter: 'blur(15px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                  className="intro-title"
                >
                  {data.name}
                </motion.h1>
              </div>

              <motion.p 
                animate={{ opacity: isBooted ? 1 : 0, filter: isBooted ? 'blur(0px)' : 'blur(5px)' }}
                transition={{ duration: 1 }}
                className="intro-tagline"
              >
                {data.tagline}
              </motion.p>

              {!isBooted ? (
                <div className="intro-loading-wrapper">
                  <div className="intro-progress-bar-container">
                    <div 
                      className="intro-progress-bar" 
                      style={{ width: `${introProgress}%` }} 
                    />
                  </div>
                  <div className="intro-boot-status">{introBootMsg}</div>
                </div>
              ) : (
                <motion.button 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  onClick={handleEnterSystem}
                  className="intro-enter-btn"
                >
                  Enter Experience
                </motion.button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==========================================
          MAIN PORTFOLIO INTERFACE
          ========================================== */}
      {!showIntro && (
        <div className="home-container">
          
          {/* A. NAVIGATOR HUB */}
          <nav className="navbar">
            <div className="nav-logo">{data.name.split(' ').map((n: string) => n[0]).join('')} // PORTFOLIO</div>
            <div className="nav-links">
              <a href="#about" className="nav-item">About</a>
              <a href="#skills" className="nav-item">Skills</a>
              <a href="#projects" className="nav-item">Projects</a>
              <a href="#vault" className="nav-item">Vault</a>
              <a href="#contact" className="nav-item">Contact</a>
            </div>
          </nav>

          <main className="content">
            
            {/* B. HERO CORE LANDING */}
            <section id="hero" className="hero">
              <div className="hero-text-side">
                <span className="hero-pretitle">System Boot Successful</span>
                <h1 className="hero-name" onClick={handleNameClick} title="Decrypt admin console...">
                  {data.name}
                </h1>
                
                <div className="hero-role-wrapper">
                  <span className="hero-role-label">Specialize in:</span>
                  <span className="hero-role">{currentTypedText}</span>
                  <span className="cursor-blink">|</span>
                </div>

                <p className="hero-bio">{data.bio}</p>

                <div className="hero-buttons">
                  <a href="#projects" className="btn btn-primary">
                    Explore Node Files <ArrowRight size={16} />
                  </a>
                  {data.resumeUrl ? (
                    <button 
                      onClick={() => setActiveDoc({ name: 'Curriculum Vitae', url: data.resumeUrl, type: 'pdf' })}
                      className="btn btn-secondary"
                    >
                      Retrieve Resume <Download size={16} />
                    </button>
                  ) : (
                    <a href="#contact" className="btn btn-secondary">Contact Operator</a>
                  )}
                </div>

                <div className="social-links">
                  {data.socialLinks?.github && (
                    <a href={data.socialLinks.github} target="_blank" rel="noreferrer" className="social-icon">
                      <Code size={20} />
                    </a>
                  )}
                  {data.socialLinks?.linkedin && (
                    <a href={data.socialLinks.linkedin} target="_blank" rel="noreferrer" className="social-icon">
                      <Briefcase size={20} />
                    </a>
                  )}
                  {data.socialLinks?.instagram && (
                    <a href={data.socialLinks.instagram} target="_blank" rel="noreferrer" className="social-icon">
                      <Camera size={20} />
                    </a>
                  )}
                  {data.socialLinks?.email && (
                    <a href={`mailto:${data.socialLinks.email}`} className="social-icon">
                      <Mail size={20} />
                    </a>
                  )}
                </div>
              </div>

              <div className="scroll-indicator">
                <span>Sweep Downward</span>
                <div className="mouse-icon">
                  <div className="mouse-wheel" />
                </div>
              </div>
            </section>

            {/* C. ABOUT & TIMELINE MATRIX */}
            <section id="about" className="about-section">
              <div className="section-header">
                <span className="section-tag">Identity Database</span>
                <h2 className="section-title">Creative Algorithm</h2>
              </div>

              <div className="about-grid">
                <div className="about-left">
                  <p className="about-text">{data.aboutText || data.bio}</p>
                  
                  {/* Stats Counter Array */}
                  <div className="counters-grid">
                    <CounterCard label="Projects Completed" limit={data.projects?.length || 5} suffix="+" />
                    <CounterCard label="Certificates Vault" limit={data.certificates?.length || 3} />
                    <CounterCard label="Skills Retained" limit={data.skills?.length || 10} suffix="+" />
                  </div>
                </div>

                {/* Cybernetic Timeline */}
                <div className="timeline-container">
                  <div className="timeline-line" />
                  {data.timeline?.map((item: any, idx: number) => (
                    <div key={idx} className="timeline-item">
                      <div className="timeline-node" />
                      <div className="timeline-card">
                        <span className="timeline-year">{item.year}</span>
                        <h3 className="timeline-role">{item.role}</h3>
                        <span className="timeline-company">{item.company}</span>
                        {item.description && <p className="timeline-desc">{item.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* D. SKILLS RADIAL MATRIX */}
            <section id="skills" className="skills-section">
              <div className="section-header">
                <span className="section-tag">Capabilities Spectrum</span>
                <h2 className="section-title">Technology Arsenal</h2>
              </div>

              {/* Skills Tab Navigation */}
              <div className="skills-tabs">
                <button 
                  className={`skills-tab-btn ${activeTab === 'frontend' ? 'active' : ''}`}
                  onClick={() => setActiveTab('frontend')}
                >
                  Frontend Core
                </button>
                <button 
                  className={`skills-tab-btn ${activeTab === 'backend' ? 'active' : ''}`}
                  onClick={() => setActiveTab('backend')}
                >
                  Backend Systems
                </button>
                <button 
                  className={`skills-tab-btn ${activeTab === 'databases' ? 'active' : ''}`}
                  onClick={() => setActiveTab('databases')}
                >
                  Databases
                </button>
                <button 
                  className={`skills-tab-btn ${activeTab === 'tools' ? 'active' : ''}`}
                  onClick={() => setActiveTab('tools')}
                >
                  DevOps & Tools
                </button>
              </div>

              {/* Skills Dynamic Panel */}
              <div className="skills-pane">
                {data.skillsByCategory?.[activeTab]?.map((skill: string, index: number) => {
                  // Simulate progress percentage based on skill index
                  const percentages: { [key: string]: number } = {
                    'React': 95, 'Next.js': 90, 'TypeScript': 90, 'Tailwind CSS': 95, 'Framer Motion': 85, 'GSAP': 80, 'HTML5/CSS3': 95,
                    'Node.js': 90, 'Express': 90, 'Python': 80, 'Go': 70,
                    'MongoDB': 88, 'PostgreSQL': 85, 'Redis': 75,
                    'Docker': 80, 'Git & GitHub': 95, 'AWS': 75, 'Vercel': 90
                  };
                  const pct = percentages[skill] || Math.max(70, 95 - (index * 6));
                  const strokeOffset = 226 - (226 * pct) / 100;

                  return (
                    <div key={index} className="skill-visual-card">
                      <div className="skill-progress-ring">
                        <svg className="skill-ring-svg">
                          <circle className="skill-ring-circle-bg" cx="40" cy="40" r="36" />
                          <circle 
                            className="skill-ring-circle-fg" 
                            cx="40" 
                            cy="40" 
                            r="36" 
                            style={{ strokeDashoffset: strokeOffset }}
                          />
                        </svg>
                        <div className="skill-percentage">{pct}%</div>
                      </div>
                      <span className="skill-name">{skill}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* E. PROJECTS MATRIX FILTERED */}
            <section id="projects" className="projects-section">
              <div className="section-header">
                <span className="section-tag">Interactive Catalog</span>
                <h2 className="section-title">Immersive Projects</h2>
              </div>

              {/* Projects Category Filter Capsules */}
              <div className="projects-filter-bar">
                {['All', 'Web Applications', 'AI Projects', 'UI/UX Designs', 'Mobile Apps'].map((filter) => (
                  <button
                    key={filter}
                    className={`filter-btn ${activeFilter === filter ? 'active' : ''}`}
                    onClick={() => setActiveFilter(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {/* Projects Matrix */}
              <div className="projects-grid">
                {filteredProjects.map((project: any, index: number) => {
                  // Render coordinates for abstract card canvas glow
                  const cx = 30 + (index * 25) % 40;
                  const cy = 20 + (index * 30) % 50;

                  return (
                    <div key={index} className="project-card">
                      <div className="project-visual-wrapper">
                        {/* Interactive abstract gradients in cards */}
                        <div 
                          className="project-abstract-bg" 
                          style={{ '--c-x': `${cx}%`, '--c-y': `${cy}%` } as React.CSSProperties} 
                        />
                        {project.imageUrl ? (
                          <img src={project.imageUrl} alt={project.title} className="project-img" />
                        ) : (
                          // Fallback to high tech digital glyph when no image
                          <div style={{ color: 'rgba(255,255,255,0.08)', zIndex: 2 }}>
                            <Cpu size={80} style={{ filter: 'drop-shadow(0 0 15px rgba(0,242,254,0.15))' }} />
                          </div>
                        )}
                        <span className="project-card-badge">{project.category}</span>
                      </div>

                      <div className="project-body">
                        <div className="project-tags">
                          {project.tags?.map((t: string, i: number) => (
                            <span key={i} className="project-tag">{t}</span>
                          )) || <span className="project-tag">Module</span>}
                        </div>

                        <h3 className="project-card-title">{project.title}</h3>
                        <p className="project-card-desc">{project.description}</p>

                        <div className="project-links">
                          {project.link && (
                            <a href={project.link} target="_blank" rel="noreferrer" className="project-action-link">
                              View Project <ExternalLink size={14} />
                            </a>
                          )}
                          {project.github && (
                            <a href={project.github} target="_blank" rel="noreferrer" className="project-action-link">
                              GitHub Repo <Code size={14} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* F. DIGITAL CERTIFICATION & DOCUMENT VAULT */}
            <section id="vault" className="vault-section">
              <div className="section-header">
                <span className="section-tag">Security Clearances</span>
                <h2 className="section-title">Credentials Vault</h2>
              </div>

              <div className="vault-cards">
                {/* PDF Resume Vault Card */}
                {data.resumeUrl && (
                  <motion.div 
                    className="vault-card"
                    initial={{ opacity: 0.8, y: 20 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1.05, borderColor: 'var(--accent-cyan)', boxShadow: '0 0 25px rgba(0, 242, 254, 0.4)' }}
                    viewport={{ once: false, amount: 0.5 }}
                    transition={{ duration: 0.4 }}
                  >
                    <div className="vault-icon-frame">
                      <FileText size={24} />
                    </div>
                    <h3 className="vault-title">Curriculum Vitae</h3>
                    <span className="vault-issuer">Interactive Resume Dossier</span>
                    <button 
                      onClick={() => setActiveDoc({ name: 'Curriculum Vitae', url: data.resumeUrl, type: 'pdf' })}
                      className="vault-action-btn"
                    >
                      Decrypt File <Eye size={14} />
                    </button>
                  </motion.div>
                )}

                {/* Certificates Array */}
                {data.certificates?.map((cert: any, index: number) => {
                  const isPdf = cert.url?.toLowerCase().endsWith('.pdf');
                  return (
                    <motion.div 
                      key={index} 
                      className="vault-card"
                      initial={{ opacity: 0.8, y: 20 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1.05, borderColor: 'var(--accent-cyan)', boxShadow: '0 0 25px rgba(0, 242, 254, 0.4)' }}
                      viewport={{ once: false, amount: 0.5 }}
                      transition={{ duration: 0.4, delay: index * 0.1 }}
                    >
                      <div className="vault-icon-frame">
                        <Award size={24} />
                      </div>
                      <h3 className="vault-title">{cert.title}</h3>
                      <span className="vault-issuer">{cert.issuer || 'Verification Agency'}</span>
                      {cert.url ? (
                        <button 
                          onClick={() => setActiveDoc({ name: cert.title, url: cert.url, type: isPdf ? 'pdf' : 'image' })}
                          className="vault-action-btn"
                        >
                          Verify Credential <Eye size={14} />
                        </button>
                      ) : (
                        <span className="vault-action-btn" style={{ color: 'var(--text-dim)' }}>
                          Verified Node
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </section>

            {/* G. CINEMATIC CONTACT FORM */}
            <section id="contact" className="contact-section">
              <div className="section-header">
                <span className="section-tag">Direct Transmission</span>
                <h2 className="section-title">Connect Link</h2>
              </div>

              <div className="contact-grid">
                <div className="contact-info-side">
                  <p className="contact-intro-text">
                    Initiate direct quantum synchronization. I am always open to discuss premium frontend architectures, cinematic UI contracts, high-level engineering roles, or startup investment pipelines.
                  </p>
                  
                  <div className="contact-channels">
                    {data.socialLinks?.email && (
                      <div className="contact-channel-item">
                        <div className="channel-icon-box">
                          <Mail size={22} />
                        </div>
                        <div className="channel-details">
                          <span className="channel-label">Neural Mailbox</span>
                          <a href={`mailto:${data.socialLinks.email}`} className="channel-val">
                            {data.socialLinks.email}
                          </a>
                        </div>
                      </div>
                    )}
                    
                    {data.socialLinks?.linkedin && (
                      <div className="contact-channel-item">
                        <div className="channel-icon-box">
                          <Briefcase size={22} />
                        </div>
                        <div className="channel-details">
                          <span className="channel-label">Professional Node</span>
                          <a href={data.socialLinks.linkedin} target="_blank" rel="noreferrer" className="channel-val">
                            LinkedIn Profile
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="contact-card">
                  <form onSubmit={handleContactSubmit} className="contact-form">
                    <div className="form-group">
                      <label className="form-label">Identifier (Name)</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="John Doe" 
                        className="form-input" 
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Return Address (Email)</label>
                      <input 
                        type="email" 
                        required 
                        placeholder="john@example.com" 
                        className="form-input" 
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Encrypted Payload (Message)</label>
                      <textarea 
                        required 
                        placeholder="Transmission details..." 
                        className="form-textarea" 
                      />
                    </div>

                    <button 
                      type="submit" 
                      disabled={formStatus === 'sending'} 
                      className="btn btn-primary btn-block"
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      {formStatus === 'sending' ? 'Transmitting...' : 'Emit Stream'} 
                      <Send size={16} />
                    </button>
                  </form>
                </div>
              </div>
            </section>

          </main>

          {/* H. COGNITIVE FOOTER */}
          <footer className="footer">
            <div className="footer-logo">{data.name}</div>
            <p className="footer-copy">
              © {new Date().getFullYear()} // Deep Space Creative Interface. All rights reserved.
            </p>
            <div className="social-links" style={{ justifyContent: 'center' }}>
              <span className="footer-copy">PORTFOLIO V2.0 // SYSTEM SECURE</span>
            </div>
          </footer>

          {/* ==========================================
              INTERACTIVE GLASS PDF/IMAGE PREVIEW MODAL
              ========================================== */}
          <AnimatePresence>
            {activeDoc && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="modal-overlay"
                onClick={() => setActiveDoc(null)}
              >
                <motion.div 
                  initial={{ scale: 0.95, y: 30, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.95, y: 30, opacity: 0 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                  className="modal-content"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="modal-header">
                    <span className="modal-title">{activeDoc.name}</span>
                    <button className="modal-close-btn" onClick={() => setActiveDoc(null)}>
                      Close Viewer
                    </button>
                  </div>
                  
                  <div className="modal-body">
                    {activeDoc.type === 'pdf' ? (
                      activeDoc.url.startsWith('data:') ? (
                        // Embedded base64 pdf previewer
                        <iframe 
                          src={activeDoc.url} 
                          title={activeDoc.name} 
                          className="pdf-iframe"
                        />
                      ) : (
                        // Embedded standard URL PDF
                        <iframe 
                          src={activeDoc.url} 
                          title={activeDoc.name} 
                          className="pdf-iframe"
                        />
                      )
                    ) : (
                      <img src={activeDoc.url} alt={activeDoc.name} className="img-preview" />
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ==========================================
              GLOW TOAST SYSTEM POPUPS
              ========================================== */}
          <AnimatePresence>
            {toast.show && (
              <motion.div 
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                className="toast-container"
              >
                <div className={`toast ${toast.success ? 'success' : 'error'}`}>
                  {toast.success ? <Cpu size={16} style={{ color: 'var(--accent-cyan)' }} /> : <ShieldAlert size={16} />}
                  <span>{toast.msg}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      )}
    </>
  );
};

export default Home;
