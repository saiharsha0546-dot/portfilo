import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  getPortfolio, 
  updatePortfolio, 
  loginAdmin, 
  getFiles, 
  uploadFile, 
  deleteFile 
} from '../api';
import { 
  Save, 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Lock, 
  Cpu,
  FileText,
  Briefcase,
  Award,
  UploadCloud,
  Search,
  Grid,
  List,
  Eye,
  Sparkles,
  ChevronRight,
  Compass
} from 'lucide-react';

const Admin: React.FC = () => {
  // Navigation & Base States
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'skills' | 'projects' | 'certificates' | 'vault'>('general');
  const navigate = useNavigate();

  // Authentication States
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptProgress, setDecryptProgress] = useState(0);
  const [decryptLogs, setDecryptLogs] = useState<string[]>([]);

  // Cloud Vault File Manager States
  const [files, setFiles] = useState<any[]>([]);
  const [uploadCategory, setUploadCategory] = useState<'resume' | 'certificate' | 'other'>('other');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [activePreviewUrl, setActivePreviewUrl] = useState<{ name: string; url: string; type: string } | null>(null);

  useEffect(() => {
    // Session persistent check
    const token = localStorage.getItem('session_active_token_cinematic_portfolio_harsha');
    if (token) {
      setIsAuthenticated(true);
      fetchData();
      fetchFilesList();
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      const result = await getPortfolio();
      setData(result);
    } catch (error) {
      console.error('Failed to load portfolio details', error);
    }
  };

  const fetchFilesList = async () => {
    try {
      const list = await getFiles();
      setFiles(list);
    } catch (error) {
      console.error('Failed to retrieve file inventory', error);
    }
  };

  // --------------------------------------------------
  // A. FUTURISTIC PASSWORD SECURITY VERIFICATION
  // --------------------------------------------------
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    
    try {
      const res = await loginAdmin(password);
      if (res.success) {
        localStorage.setItem('session_active_token_cinematic_portfolio_harsha', res.token);
        
        // Cinematic Boot Sequence
        setIsDecrypting(true);
        const logs = [
          'Connecting to admin mainframe...',
          'Bypassing system proxy...',
          'Loading Notion content structures...',
          'Establishing MongoDB SSL link...',
          'Data block decryption complete.'
        ];

        let idx = 0;
        const logTimer = setInterval(() => {
          if (idx < logs.length) {
            setDecryptLogs((prev) => [...prev, `[system@harsha-os]: ${logs[idx]}`]);
            setDecryptProgress((prev) => prev + 20);
            idx++;
          } else {
            clearInterval(logTimer);
            setTimeout(() => {
              setIsAuthenticated(true);
              setIsDecrypting(false);
              fetchData();
              fetchFilesList();
            }, 500);
          }
        }, 300);
      }
    } catch (error) {
      setAuthError('DECRYPTION FAILURE: Access credential invalid.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('session_active_token_cinematic_portfolio_harsha');
    setIsAuthenticated(false);
    setPassword('');
    setDecryptProgress(0);
    setDecryptLogs([]);
  };

  // --------------------------------------------------
  // B. PORTFOLIO SAVE API TRIGGER
  // --------------------------------------------------
  const handleSavePortfolio = async () => {
    setLoading(true);
    try {
      const res = await updatePortfolio(data);
      if (res) {
        alert('Database sync successful! Portfolio updated.');
      }
    } catch (error) {
      alert('Sync failure: Failed to update portfolio databases.');
    }
    setLoading(false);
  };

  // --------------------------------------------------
  // C. VAULT FILE UPLOADER ENGINE (DRAG-DROP & INPUT)
  // --------------------------------------------------
  const processFileUpload = async (file: File) => {
    if (!file) return;
    
    // Check file size limit (let's keep base64 uploads within 15MB for convenience)
    if (file.size > 15 * 1024 * 1024) {
      alert('Payload overflow: Files must be smaller than 15MB.');
      return;
    }

    setUploadLoading(true);
    const reader = new FileReader();

    reader.onloadend = async () => {
      const base64Data = reader.result as string;
      const filePayload = {
        name: file.name,
        type: file.type,
        size: file.size,
        data: base64Data,
        category: uploadCategory
      };

      try {
        const res = await uploadFile(filePayload);
        if (res.success) {
          fetchFilesList();
          alert(`Vault transmission successful: ${file.name} cataloged.`);
        }
      } catch (error) {
        alert('Vault upload failure: Failed to catalog file.');
      }
      setUploadLoading(false);
    };

    reader.readAsDataURL(file);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFileUpload(e.target.files[0]);
    }
  };

  const handleDeleteFileItem = async (id: string, name: string) => {
    if (window.confirm(`Purge doc: Are you sure you want to delete ${name}?`)) {
      try {
        const res = await deleteFile(id);
        if (res.success) {
          fetchFilesList();
        }
      } catch (error) {
        alert('Purge failure: Failed to delete document node.');
      }
    }
  };

  // --------------------------------------------------
  // D. VAULT HOTKEYS: USE UPLOADED FILES IN FIELDS
  // --------------------------------------------------
  const handleUseFileAsResume = async (fileId: string) => {
    try {
      setLoading(true);
      // Fetch file data (with high weight base64 contents)
      const fullFile = await getFiles().then(() => {
        // We need the full base64 data for the specific file
        return fetch(`http://localhost:5000/api/files/${fileId}`).then((r) => r.json());
      });

      if (fullFile && fullFile.data) {
        setData((prev: any) => ({ ...prev, resumeUrl: fullFile.data }));
        alert('Vault link complete: File bound as portfolio Resume.');
        setActiveTab('general');
      }
    } catch (err) {
      alert('Vault binding failure: Could not link resume file.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFileAsCertificate = async (fileId: string, fileName: string) => {
    try {
      setLoading(true);
      const fullFile = await fetch(`http://localhost:5000/api/files/${fileId}`).then((r) => r.json());

      if (fullFile && fullFile.data) {
        const titleWithoutExtension = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
        
        const newCertificate = {
          title: titleWithoutExtension,
          url: fullFile.data,
          issuer: 'Vault Certification Authority',
          date: new Date().getFullYear().toString()
        };

        setData((prev: any) => ({
          ...prev,
          certificates: [...(prev.certificates || []), newCertificate]
        }));
        
        alert(`Vault link complete: Created new certificate '${titleWithoutExtension}'.`);
        setActiveTab('certificates');
      }
    } catch (err) {
      alert('Vault binding failure: Could not link certificate.');
    } finally {
      setLoading(false);
    }
  };

  // Filter local document vault items
  const filteredFiles = files.filter((f) => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // --------------------------------------------------
  // RENDER INTERFACES
  // --------------------------------------------------

  // 1. UNAUTHORIZED SECURITY LOCKSCREEN LOCK
  if (!isAuthenticated) {
    return (
      <div className="lockscreen-container">
        
        <div className="noise-overlay" />
        <div className="scanlines" />

        <div className="lockscreen-panel">
          <div className="lockscreen-avatar-frame">
            <Lock />
          </div>

          <h2 className="lockscreen-title">Administrative Terminal</h2>
          <span className="lockscreen-subtitle">Secure Gateway // Port 5000</span>

          {!isDecrypting ? (
            <form onSubmit={handleLoginSubmit} className="lockscreen-form">
              <div className="lockscreen-input-wrapper">
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••••"
                  className="lockscreen-input"
                />
              </div>

              <button type="submit" className="lockscreen-btn">
                Authorize Console <ChevronRight size={16} style={{ display: 'inline', marginLeft: '5px' }} />
              </button>

              <button 
                type="button" 
                onClick={() => navigate('/')} 
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Abort & Return
              </button>

              {authError && <div className="lockscreen-error">{authError}</div>}
            </form>
          ) : (
            <div className="lockscreen-form" style={{ width: '100%' }}>
              <div className="intro-progress-bar-container" style={{ width: '100%' }}>
                <div className="intro-progress-bar" style={{ width: `${decryptProgress}%` }} />
              </div>
              <div className="lockscreen-subtitle" style={{ marginTop: '10px', textAlign: 'center' }}>
                Decrypting secure node logs...
              </div>
              <div style={{ 
                background: '#000', 
                border: '1px solid #111', 
                padding: '1rem', 
                borderRadius: '8px', 
                fontFamily: 'monospace', 
                fontSize: '9px', 
                color: '#33ff33', 
                maxHeight: '120px', 
                overflowY: 'auto',
                textAlign: 'left'
              }}>
                {decryptLogs.map((log, i) => (
                  <div key={i}>{log}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Loading Shield State
  if (!data) {
    return (
      <div className="loader-container">
        <div className="cinematic-loader">
          <div className="loader-glow-circle" />
          <div className="loader-text">Cataloging Database Nodes</div>
        </div>
      </div>
    );
  }

  // 2. AUTHORIZED NOTION-STYLE PORTFOLIO MANAGEMENT CONSOLE
  return (
    <div className="admin-workspace">
      
      <div className="noise-overlay" />
      <div className="scanlines" />

      {/* A. WORKSPACE HEAD BANNER */}
      <header className="admin-navbar">
        <div className="admin-nav-left">
          <button className="back-btn" onClick={() => navigate('/')} style={{ border: 'none', background: 'transparent' }}>
            <ArrowLeft size={18} />
          </button>
          <span className="admin-logo-badge">OS V2.0</span>
          <h1 className="admin-nav-title">Portfolio Console</h1>
        </div>

        <div className="admin-nav-actions">
          <button className="back-btn" onClick={handleLogout}>
            Close Session
          </button>
          <button className="save-btn" onClick={handleSavePortfolio} disabled={loading}>
            <Save size={16} /> {loading ? 'Syncing...' : 'Sync Database'}
          </button>
        </div>
      </header>

      {/* B. TAB HUB NAVIGATION */}
      <div className="admin-tab-nav">
        <button 
          className={`admin-tab-btn ${activeTab === 'general' ? 'active' : ''}`}
          onClick={() => setActiveTab('general')}
        >
          <Cpu size={14} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} />
          General settings
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'skills' ? 'active' : ''}`}
          onClick={() => setActiveTab('skills')}
        >
          <Sparkles size={14} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} />
          Skills Matrix
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => setActiveTab('projects')}
        >
          <Briefcase size={14} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} />
          Projects list
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'certificates' ? 'active' : ''}`}
          onClick={() => setActiveTab('certificates')}
        >
          <Award size={14} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} />
          Certificates
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'vault' ? 'active' : ''}`}
          onClick={() => setActiveTab('vault')}
        >
          <UploadCloud size={14} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} />
          Upload PDFs & Documents
        </button>
      </div>

      {/* C. VIEWPORT CONSOLE SCREEN */}
      <main className="admin-main-viewport">

        {/* ==================================================
            TAB 1: GENERAL CONFIGS
            ================================================== */}
        {activeTab === 'general' && (
          <div className="admin-settings-grid">
            
            {/* Identity Settings */}
            <div className="admin-card-glass">
              <h2 className="admin-card-title">
                <Cpu size={18} /> Owner Identity Parameters
              </h2>
              
              <div className="admin-input-group">
                <label className="admin-input-label">Developer Fullname</label>
                <input 
                  type="text" 
                  value={data.name || ''} 
                  onChange={(e) => setData({ ...data, name: e.target.value })}
                  className="admin-text-input"
                />
              </div>

              <div className="admin-input-group">
                <label className="admin-input-label">Cyber Tagline / Slogan</label>
                <input 
                  type="text" 
                  value={data.tagline || ''} 
                  onChange={(e) => setData({ ...data, tagline: e.target.value })}
                  className="admin-text-input"
                />
              </div>

              <div className="admin-input-group">
                <label className="admin-input-label">Profile Avatar Image Path</label>
                <input 
                  type="text" 
                  placeholder="/avatar.png"
                  value={data.avatarUrl || ''} 
                  onChange={(e) => setData({ ...data, avatarUrl: e.target.value })}
                  className="admin-text-input"
                />
                <span className="timeline-desc" style={{ fontSize: '10px' }}>
                  Tip: Leave blank to use our generated cinematic portrait, or bind an uploaded file from the Vault tab!
                </span>
              </div>

              <div className="admin-input-group">
                <label className="admin-input-label">Resume Dossier URL (Base64 or Link)</label>
                <textarea 
                  value={data.resumeUrl || ''} 
                  onChange={(e) => setData({ ...data, resumeUrl: e.target.value })}
                  className="admin-textarea-input"
                  style={{ minHeight: '80px', fontFamily: 'monospace', fontSize: '10px' }}
                />
                <span className="timeline-desc" style={{ fontSize: '10px' }}>
                  Tip: Drag-and-drop a PDF into the Vault tab and click 'Set as Resume' to automatically bind it here!
                </span>
              </div>
            </div>

            {/* Bios & Social Channels */}
            <div className="admin-card-glass">
              <h2 className="admin-card-title">
                <Compass size={18} /> Narratives & Social links
              </h2>

              <div className="admin-input-group">
                <label className="admin-input-label">Brief Biography (Hero)</label>
                <textarea 
                  value={data.bio || ''} 
                  onChange={(e) => setData({ ...data, bio: e.target.value })}
                  className="admin-textarea-input"
                />
              </div>

              <div className="admin-input-group">
                <label className="admin-input-label">Detailed Narrative (About)</label>
                <textarea 
                  value={data.aboutText || ''} 
                  onChange={(e) => setData({ ...data, aboutText: e.target.value })}
                  className="admin-textarea-input"
                  style={{ minHeight: '130px' }}
                />
              </div>

              <div className="admin-settings-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem', padding: 0 }}>
                <div className="admin-input-group">
                  <label className="admin-input-label">GitHub URL</label>
                  <input 
                    type="text" 
                    value={data.socialLinks?.github || ''} 
                    onChange={(e) => setData({ 
                      ...data, 
                      socialLinks: { ...data.socialLinks, github: e.target.value } 
                    })}
                    className="admin-text-input"
                  />
                </div>

                <div className="admin-input-group">
                  <label className="admin-input-label">LinkedIn URL</label>
                  <input 
                    type="text" 
                    value={data.socialLinks?.linkedin || ''} 
                    onChange={(e) => setData({ 
                      ...data, 
                      socialLinks: { ...data.socialLinks, linkedin: e.target.value } 
                    })}
                    className="admin-text-input"
                  />
                </div>

                <div className="admin-input-group">
                  <label className="admin-input-label">Instagram URL</label>
                  <input 
                    type="text" 
                    value={data.socialLinks?.instagram || ''} 
                    onChange={(e) => setData({ 
                      ...data, 
                      socialLinks: { ...data.socialLinks, instagram: e.target.value } 
                    })}
                    className="admin-text-input"
                  />
                </div>

                <div className="admin-input-group">
                  <label className="admin-input-label">E-Mail Address</label>
                  <input 
                    type="email" 
                    value={data.socialLinks?.email || ''} 
                    onChange={(e) => setData({ 
                      ...data, 
                      socialLinks: { ...data.socialLinks, email: e.target.value } 
                    })}
                    className="admin-text-input"
                  />
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ==================================================
            TAB 2: SKILLS MATRIX CMS
            ================================================== */}
        {activeTab === 'skills' && (
          <div className="admin-settings-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            
            {['frontend', 'backend'].map((category) => (
              <div key={category} className="admin-card-glass">
                <h2 className="admin-card-title">
                  <Sparkles size={18} /> {category === 'frontend' ? 'Frontend Technologies' : 'Backend Engines'}
                </h2>
                
                <div className="skills-cms-list">
                  {data.skillsByCategory?.[category]?.map((skill: string, index: number) => (
                    <div key={index} className="skill-cms-item">
                      <input 
                        type="text" 
                        value={skill} 
                        onChange={(e) => {
                          const list = [...data.skillsByCategory[category]];
                          list[index] = e.target.value;
                          setData({
                            ...data,
                            skillsByCategory: { ...data.skillsByCategory, [category]: list }
                          });
                        }}
                      />
                      <button 
                        className="icon-btn" 
                        onClick={() => {
                          const list = data.skillsByCategory[category].filter((_: any, i: number) => i !== index);
                          setData({
                            ...data,
                            skillsByCategory: { ...data.skillsByCategory, [category]: list }
                          });
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <button 
                  className="add-btn" 
                  onClick={() => {
                    const list = [...(data.skillsByCategory?.[category] || []), ''];
                    setData({
                      ...data,
                      skillsByCategory: { ...data.skillsByCategory, [category]: list }
                    });
                  }}
                >
                  <Plus size={16} /> Add Skill Item
                </button>
              </div>
            ))}

            {['databases', 'tools'].map((category) => (
              <div key={category} className="admin-card-glass" style={{ marginTop: '2rem' }}>
                <h2 className="admin-card-title">
                  <Sparkles size={18} /> {category === 'databases' ? 'Databases' : 'Tools & Infrastructure'}
                </h2>
                
                <div className="skills-cms-list">
                  {data.skillsByCategory?.[category]?.map((skill: string, index: number) => (
                    <div key={index} className="skill-cms-item">
                      <input 
                        type="text" 
                        value={skill} 
                        onChange={(e) => {
                          const list = [...data.skillsByCategory[category]];
                          list[index] = e.target.value;
                          setData({
                            ...data,
                            skillsByCategory: { ...data.skillsByCategory, [category]: list }
                          });
                        }}
                      />
                      <button 
                        className="icon-btn" 
                        onClick={() => {
                          const list = data.skillsByCategory[category].filter((_: any, i: number) => i !== index);
                          setData({
                            ...data,
                            skillsByCategory: { ...data.skillsByCategory, [category]: list }
                          });
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <button 
                  className="add-btn" 
                  onClick={() => {
                    const list = [...(data.skillsByCategory?.[category] || []), ''];
                    setData({
                      ...data,
                      skillsByCategory: { ...data.skillsByCategory, [category]: list }
                    });
                  }}
                >
                  <Plus size={16} /> Add Skill Item
                </button>
              </div>
            ))}

          </div>
        )}

        {/* ==================================================
            TAB 3: PROJECTS CORE LIST CMS
            ================================================== */}
        {activeTab === 'projects' && (
          <div className="vault-cms-workspace">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="section-title" style={{ fontSize: '24px' }}>Projects Index</h2>
              <button 
                className="save-btn" 
                onClick={() => {
                  const newProj = {
                    title: 'New Creative Module',
                    description: 'Configure details inside panel...',
                    link: '',
                    github: '',
                    category: 'Web Applications',
                    tags: ['React', 'TypeScript'],
                    imageUrl: ''
                  };
                  setData({ ...data, projects: [...(data.projects || []), newProj] });
                }}
              >
                <Plus size={16} /> Deploy New Project Node
              </button>
            </div>

            <div className="projects-cms-grid">
              {data.projects?.map((project: any, index: number) => (
                <div key={index} className="project-cms-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="project-cms-badge">{project.category}</span>
                    <button 
                      className="icon-btn" 
                      onClick={() => {
                        const list = data.projects.filter((_: any, i: number) => i !== index);
                        setData({ ...data, projects: list });
                      }}
                      style={{ color: '#ef4444' }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="admin-input-group">
                    <label className="admin-input-label">Project Title</label>
                    <input 
                      type="text" 
                      value={project.title} 
                      onChange={(e) => {
                        const list = [...data.projects];
                        list[index].title = e.target.value;
                        setData({ ...data, projects: list });
                      }}
                      className="admin-text-input"
                    />
                  </div>

                  <div className="admin-input-group">
                    <label className="admin-input-label">Category Segment</label>
                    <select 
                      value={project.category || 'Web Applications'} 
                      onChange={(e) => {
                        const list = [...data.projects];
                        list[index].category = e.target.value;
                        setData({ ...data, projects: list });
                      }}
                      className="uploader-category-select"
                      style={{ width: '100%', marginTop: 0 }}
                    >
                      <option value="Web Applications">Web Applications</option>
                      <option value="AI Projects">AI Projects</option>
                      <option value="UI/UX Designs">UI/UX Designs</option>
                      <option value="Mobile Apps">Mobile Apps</option>
                    </select>
                  </div>

                  <div className="admin-input-group">
                    <label className="admin-input-label">Tech Tags (Comma separated)</label>
                    <input 
                      type="text" 
                      value={project.tags?.join(', ') || ''} 
                      placeholder="React, Next.js, Framer Motion"
                      onChange={(e) => {
                        const list = [...data.projects];
                        list[index].tags = e.target.value.split(',').map((t) => t.trim());
                        setData({ ...data, projects: list });
                      }}
                      className="admin-text-input"
                    />
                  </div>

                  <div className="admin-input-group">
                    <label className="admin-input-label">Abstract Description</label>
                    <textarea 
                      value={project.description || ''} 
                      onChange={(e) => {
                        const list = [...data.projects];
                        list[index].description = e.target.value;
                        setData({ ...data, projects: list });
                      }}
                      className="admin-textarea-input"
                    />
                  </div>

                  <div className="admin-settings-grid" style={{ gridTemplateColumns: '1.2fr 0.8fr', gap: '1rem', padding: 0 }}>
                    <div className="admin-input-group">
                      <label className="admin-input-label">GitHub Link</label>
                      <input 
                        type="text" 
                        placeholder="https://github.com/..."
                        value={project.github || ''} 
                        onChange={(e) => {
                          const list = [...data.projects];
                          list[index].github = e.target.value;
                          setData({ ...data, projects: list });
                        }}
                        className="admin-text-input"
                      />
                    </div>

                    <div className="admin-input-group">
                      <label className="admin-input-label">Demo Link</label>
                      <input 
                        type="text" 
                        placeholder="https://..."
                        value={project.link || ''} 
                        onChange={(e) => {
                          const list = [...data.projects];
                          list[index].link = e.target.value;
                          setData({ ...data, projects: list });
                        }}
                        className="admin-text-input"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================
            TAB 4: CERTIFICATES MATRIX CMS
            ================================================== */}
        {activeTab === 'certificates' && (
          <div className="vault-cms-workspace">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="section-title" style={{ fontSize: '24px' }}>Certifications Directory</h2>
              <button 
                className="save-btn" 
                onClick={() => {
                  const newCert = {
                    title: 'New Certification Node',
                    issuer: 'Verification Body',
                    date: new Date().getFullYear().toString(),
                    url: ''
                  };
                  setData({ ...data, certificates: [...(data.certificates || []), newCert] });
                }}
              >
                <Plus size={16} /> Register Certification Node
              </button>
            </div>

            <div className="admin-card-glass">
              {data.certificates?.map((cert: any, index: number) => (
                <div key={index} className="complex-array-item" style={{ borderBottomColor: '#222' }}>
                  <div className="inputs" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div className="admin-input-group">
                      <label className="admin-input-label">Certificate Title</label>
                      <input 
                        type="text" 
                        value={cert.title} 
                        onChange={(e) => {
                          const list = [...data.certificates];
                          list[index].title = e.target.value;
                          setData({ ...data, certificates: list });
                        }}
                        className="admin-text-input"
                      />
                    </div>

                    <div className="admin-input-group">
                      <label className="admin-input-label">Issuing Authority</label>
                      <input 
                        type="text" 
                        value={cert.issuer || ''} 
                        onChange={(e) => {
                          const list = [...data.certificates];
                          list[index].issuer = e.target.value;
                          setData({ ...data, certificates: list });
                        }}
                        className="admin-text-input"
                      />
                    </div>

                    <div className="admin-input-group">
                      <label className="admin-input-label">Credential Verification URL (PDF or Link)</label>
                      <input 
                        type="text" 
                        placeholder="https://..."
                        value={cert.url || ''} 
                        onChange={(e) => {
                          const list = [...data.certificates];
                          list[index].url = e.target.value;
                          setData({ ...data, certificates: list });
                        }}
                        className="admin-text-input"
                      />
                      <span className="timeline-desc" style={{ fontSize: '9px' }}>
                        Tip: Drag-and-drop credentials into the Vault tab and click 'Add as Certificate' to link them instantly!
                      </span>
                    </div>

                    <div className="admin-input-group">
                      <label className="admin-input-label">Year Attained</label>
                      <input 
                        type="text" 
                        value={cert.date || ''} 
                        onChange={(e) => {
                          const list = [...data.certificates];
                          list[index].date = e.target.value;
                          setData({ ...data, certificates: list });
                        }}
                        className="admin-text-input"
                      />
                    </div>
                  </div>

                  <button 
                    className="icon-btn danger" 
                    onClick={() => {
                      const list = data.certificates.filter((_: any, i: number) => i !== index);
                      setData({ ...data, certificates: list });
                    }}
                    style={{ marginTop: '22px' }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================
            TAB 5: GOOGLE DRIVE STYLE CLOUD VAULT FILEDRIVE
            ================================================== */}
        {activeTab === 'vault' && (
          <div className="vault-cms-workspace">
            
            <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '3rem' }}>
              
              {/* Left Side: Interactive Upload Dropzone */}
              <div className="admin-card-glass">
                <h2 className="admin-card-title">
                  <UploadCloud size={18} /> Vault Transmission Uploader
                </h2>

                <div 
                  className={`uploader-dropzone ${isDragOver ? 'dragover' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleFileDrop}
                >
                  <div className="uploader-icon">
                    <UploadCloud />
                  </div>
                  <h3 className="uploader-title">Drag & Drop Secure Payload</h3>
                  <p className="uploader-subtitle">Supports PDFs, PNGs, JPGs (Limit 15MB)</p>
                  
                  <input 
                    type="file" 
                    onChange={handleFileSelect} 
                    className="uploader-file-input" 
                    accept=".pdf,.png,.jpg,.jpeg"
                  />
                  
                  <button className="btn btn-secondary" style={{ zIndex: 10, pointerEvents: 'none' }}>
                    Browse Files
                  </button>
                </div>

                <div className="admin-input-group">
                  <label className="admin-input-label">Payload Destination Segment</label>
                  <select 
                    value={uploadCategory} 
                    onChange={(e: any) => setUploadCategory(e.target.value)}
                    className="uploader-category-select"
                  >
                    <option value="other">General Files Directory ('other')</option>
                    <option value="resume">Resume Dossier PDF ('resume')</option>
                    <option value="certificate">Certification PDFs ('certificate')</option>
                  </select>
                </div>

                {uploadLoading && (
                  <div className="lockscreen-subtitle" style={{ color: 'var(--accent-cyan)', textAlign: 'center' }}>
                    Transmitting payload chunks into database...
                  </div>
                )}
              </div>

              {/* Right Side: Google Drive File Grid Layout */}
              <div className="admin-card-glass" style={{ gap: '1.5rem' }}>
                <h2 className="admin-card-title">
                  <FileText size={18} /> Vault Database File Inventory ({files.length})
                </h2>

                {/* Filter Options Header */}
                <div className="vault-options-row">
                  <div className="search-input-frame">
                    <Search size={16} />
                    <input 
                      type="text" 
                      placeholder="Search Vault inventory..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="search-input"
                    />
                  </div>

                  <div className="view-controls">
                    <button 
                      className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                      onClick={() => setViewMode('grid')}
                    >
                      <Grid size={16} />
                    </button>
                    <button 
                      className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                      onClick={() => setViewMode('list')}
                    >
                      <List size={16} />
                    </button>
                  </div>
                </div>

                {/* GRID VIEW FILE MANAGER */}
                {viewMode === 'grid' ? (
                  <div className="documents-grid" style={{ maxHeight: '480px', overflowY: 'auto', paddingRight: '5px' }}>
                    {filteredFiles.length > 0 ? (
                      filteredFiles.map((file) => (
                        <div key={file._id} className="document-card-cms">
                          <span className="doc-tag-category">{file.category}</span>
                          <div className="vault-icon-frame" style={{ width: '40px', height: '40px', marginBottom: '0.8rem' }}>
                            <FileText size={18} />
                          </div>
                          
                          <div className="doc-title-row">
                            <span className="doc-cms-name" title={file.name}>{file.name}</span>
                          </div>

                          <div className="doc-cms-meta">
                            {Math.round(file.size / 1024)} KB // {new Date(file.createdAt).toLocaleDateString()}
                          </div>

                          <div className="doc-cms-actions">
                            <button 
                              onClick={async () => {
                                // Retrieve specific base64 file content for view preview
                                const fullFile = await fetch(`http://localhost:5000/api/files/${file._id}`).then((r) => r.json());
                                if (fullFile && fullFile.data) {
                                  setActivePreviewUrl({
                                    name: file.name,
                                    url: fullFile.data,
                                    type: file.type.includes('pdf') ? 'pdf' : 'image'
                                  });
                                }
                              }} 
                              className="vault-action-btn"
                              style={{ padding: 0 }}
                            >
                              <Eye size={12} /> View
                            </button>

                            <button 
                              onClick={() => handleUseFileAsResume(file._id)} 
                              className="vault-action-btn"
                              style={{ color: 'var(--accent-purple)', padding: 0 }}
                            >
                              Link Resume
                            </button>

                            <button 
                              onClick={() => handleAddFileAsCertificate(file._id, file.name)} 
                              className="vault-action-btn"
                              style={{ color: 'var(--accent-purple)', padding: 0 }}
                            >
                              Link Cert
                            </button>

                            <button 
                              onClick={() => handleDeleteFileItem(file._id, file.name)} 
                              className="icon-btn"
                              style={{ color: '#ef4444', padding: 0 }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="lockscreen-subtitle" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem' }}>
                        Vault inventory empty. Upload files above.
                      </div>
                    )}
                  </div>
                ) : (
                  
                  /* LIST VIEW TABLE MANAGER */
                  <div className="documents-table-wrapper" style={{ maxHeight: '480px', overflowY: 'auto' }}>
                    <table className="documents-table">
                      <thead>
                        <tr>
                          <th>Payload Node Name</th>
                          <th>Category</th>
                          <th>Size</th>
                          <th>Timestamp</th>
                          <th>Operations</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFiles.length > 0 ? (
                          filteredFiles.map((file) => (
                            <tr key={file._id}>
                              <td style={{ fontWeight: 600, color: '#fff' }}>{file.name}</td>
                              <td>
                                <span className="doc-tag-category" style={{ position: 'static' }}>{file.category}</span>
                              </td>
                              <td style={{ fontFamily: 'monospace' }}>{Math.round(file.size / 1024)} KB</td>
                              <td>{new Date(file.createdAt).toLocaleDateString()}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                  <button 
                                    onClick={async () => {
                                      const fullFile = await fetch(`http://localhost:5000/api/files/${file._id}`).then((r) => r.json());
                                      if (fullFile && fullFile.data) {
                                        setActivePreviewUrl({
                                          name: file.name,
                                          url: fullFile.data,
                                          type: file.type.includes('pdf') ? 'pdf' : 'image'
                                        });
                                      }
                                    }} 
                                    className="vault-action-btn"
                                    style={{ padding: 0 }}
                                  >
                                    View
                                  </button>

                                  <button 
                                    onClick={() => handleUseFileAsResume(file._id)} 
                                    className="vault-action-btn"
                                    style={{ color: 'var(--accent-purple)', padding: 0 }}
                                  >
                                    Link Resume
                                  </button>

                                  <button 
                                    onClick={() => handleAddFileAsCertificate(file._id, file.name)} 
                                    className="vault-action-btn"
                                    style={{ color: 'var(--accent-purple)', padding: 0 }}
                                  >
                                    Link Cert
                                  </button>

                                  <button 
                                    onClick={() => handleDeleteFileItem(file._id, file.name)} 
                                    className="icon-btn"
                                    style={{ color: '#ef4444', padding: 0 }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>
                              Vault inventory empty. Upload files above.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                )}

              </div>

            </div>

          </div>
        )}

      </main>

      {/* ==================================================
          VAULT FLOATING PREVIEW GLASS MODAL
          ================================================== */}
      {activePreviewUrl && (
        <div className="modal-overlay" onClick={() => setActivePreviewUrl(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{activePreviewUrl.name}</span>
              <button className="modal-close-btn" onClick={() => setActivePreviewUrl(null)}>
                Close Preview
              </button>
            </div>
            
            <div className="modal-body">
              {activePreviewUrl.type === 'pdf' ? (
                <iframe 
                  src={activePreviewUrl.url} 
                  title={activePreviewUrl.name} 
                  className="pdf-iframe"
                />
              ) : (
                <img src={activePreviewUrl.url} alt={activePreviewUrl.name} className="img-preview" />
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Admin;
