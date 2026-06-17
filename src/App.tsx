/**
 * @license Apache-2.0
 * src/App.tsx - Responsive Flexbox Interface (No Tailwind)
 * Interactive UI utilizing clean, structured semantic CSS class components.
 */

import React, { useState, useEffect } from 'react';
import { Droplet, Heart, Bell, Radio, Users, Phone, MapPin, RefreshCw, CheckCircle, AlertTriangle, XCircle, ShieldAlert, PhoneCall, HeartHandshake } from 'lucide-react';

interface Donor {
  id: number;
  name: string;
  bloodGroup: string;
  contact: string;
  location: string;
  createdAt: string;
}

interface EmergencyRequest {
  id: number;
  patientName: string;
  bloodGroup: string;
  contact: string;
  location: string;
  status: 'Pending' | 'Completed';
  createdAt: string;
}

export default function App() {
  // ---- STATE MANAGER ----
  const [stats, setStats] = useState<Record<string, number>>({
    'A+': 0, 'A-': 0, 'B+': 0, 'B-': 0, 'AB+': 0, 'AB-': 0, 'O+': 0, 'O-': 0
  });
  const [totalDonors, setTotalDonors] = useState<number>(0);
  const [recentDonors, setRecentDonors] = useState<Donor[]>([]);
  const [recentRequests, setRecentRequests] = useState<EmergencyRequest[]>([]);
  
  // Auth state variables
  const [user, setUser] = useState<{ id: number; username: string } | null>(() => {
    try {
      const cached = localStorage.getItem('blood_donation_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [showAuthBox, setShowAuthBox] = useState(false);

  // Form input states
  const [donorName, setDonorName] = useState('');
  const [donorBloodGroup, setDonorBloodGroup] = useState('');
  const [donorContact, setDonorContact] = useState('');
  const [donorLocation, setDonorLocation] = useState('');

  const [patientName, setPatientName] = useState('');
  const [requestBloodGroup, setRequestBloodGroup] = useState('');
  const [requestContact, setRequestContact] = useState('');
  const [requestLocation, setRequestLocation] = useState('');

  // Search parameters
  const [filterBloodGroup, setFilterBloodGroup] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [matchedDonors, setMatchedDonors] = useState<Donor[]>([]);
  const [matchingLoading, setMatchingLoading] = useState(false);

  // Status banners
  const [alert, setAlert] = useState<{ type: 'success' | 'amber' | 'error' | null; message: string }>({
    type: null,
    message: ''
  });

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  // ---- AUTHENTICATION HANDLING ----
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUsername.trim() || !authPassword.trim()) {
      setAlert({ type: 'error', message: 'Credentials cannot be empty.' });
      return;
    }

    setAuthLoading(true);
    const endpoint = isSignUp ? '/api/auth/signup' : '/api/auth/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: authUsername.trim(),
          password: authPassword.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        localStorage.setItem('blood_donation_user', JSON.stringify(data.user));
        setAuthUsername('');
        setAuthPassword('');
        setShowAuthBox(false);
        setAlert({
          type: 'success',
          message: isSignUp ? `Welcome! Account for "${data.user.username}" created successfully.` : `Successfully logged in as "${data.user.username}".`
        });
      } else {
        setAlert({ type: 'error', message: data.message || 'Authentication failed.' });
      }
    } catch (err: any) {
      setAlert({ type: 'error', message: 'Connection error during authorization: ' + err.message });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('blood_donation_user');
    setAlert({ type: 'success', message: 'Logged out successfully.' });
  };

  // ---- DYNAMIC DATA LOADER ----
  const fetchDashboardStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setTotalDonors(data.totalDonors);
        setRecentDonors(data.recentDonors);
        setRecentRequests(data.recentRequests);
      }
    } catch (e) {
      console.error("Error retrieving dashboard health metrics: ", e);
    }
  };

  const runLiveMatching = async (bg: string, loc: string) => {
    setMatchingLoading(true);
    try {
      const url = `/api/matches?bloodGroup=${encodeURIComponent(bg)}&location=${encodeURIComponent(loc)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setMatchedDonors(data.data);
      }
    } catch (e) {
      console.error("Failed querying live matching: ", e);
    } finally {
      setMatchingLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
    runLiveMatching(filterBloodGroup, filterLocation);
  }, []);

  const handleFilterChange = (bg: string, loc: string) => {
    setFilterBloodGroup(bg);
    setFilterLocation(loc);
    runLiveMatching(bg, loc);
  };

  const clearMatchingFilters = () => {
    setFilterBloodGroup('');
    setFilterLocation('');
    runLiveMatching('', '');
  };

  // ---- SUBMIT DONOR FORM ----
  const handleDonorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donorName || !donorBloodGroup || !donorContact || !donorLocation) {
      setAlert({ type: 'error', message: 'Please complete all fields to register a donor.' });
      return;
    }

    try {
      const res = await fetch('/api/donors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: donorName,
          bloodGroup: donorBloodGroup,
          contact: donorContact,
          location: donorLocation
        })
      });
      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: `Hero "${donorName}" registered successfully! Thank you for supporting regional emergency logistics.`
        });
        setDonorName('');
        setDonorBloodGroup('');
        setDonorContact('');
        setDonorLocation('');
        fetchDashboardStats();
        runLiveMatching(filterBloodGroup, filterLocation);
      } else {
        setAlert({ type: 'error', message: data.message || 'Donor registration failed.' });
      }
    } catch (err: any) {
      setAlert({ type: 'error', message: 'Connection issue: ' + err.message });
    }
  };

  // ---- SUBMIT EMERGENCY POST ----
  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName || !requestBloodGroup || !requestContact || !requestLocation) {
      setAlert({ type: 'error', message: 'All inputs must be entered to register requests.' });
      return;
    }

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName,
          bloodGroup: requestBloodGroup,
          contact: requestContact,
          location: requestLocation
        })
      });
      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'amber',
          message: `Broadcast initiated for ${patientName}. Search filters will reveal standby matches instantly.`
        });
        setPatientName('');
        setRequestBloodGroup('');
        setRequestContact('');
        setRequestLocation('');
        fetchDashboardStats();
        runLiveMatching(filterBloodGroup, filterLocation);
      } else {
        setAlert({ type: 'error', message: data.message || 'Broadcast posting encountered an error.' });
      }
    } catch (err: any) {
      setAlert({ type: 'error', message: 'Connection issue: ' + err.message });
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + 
             date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) {
      return 'Just now';
    }
  };

  return (
    <div>
      {/* HEADER SECTION (FLEXBOX) */}
      <header>
        <div className="header-container">
          <div className="brand">
            <span className="brand-icon">
              <Droplet className="w-8 h-8 fill-rose-600 animate-pulse" />
            </span>
            <div className="brand-text">
              <h1>LifeStream Match</h1>
              <p>Emergency Blood Matching</p>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="status-badge" style={{ gap: '8px' }}>
              <span><strong>{totalDonors}</strong> Standby Heroes Active</span>
            </div>
            
            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="brand-user-greeting" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--slate-700)' }}>
                  Hi, <strong>{user.username}</strong>
                </span>
                <button 
                  onClick={handleLogout}
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Log Out
                </button>
              </div>
            ) : (
              <button 
                onClick={() => {
                  setShowAuthBox(!showAuthBox);
                  setIsSignUp(false);
                }}
                style={{
                  backgroundColor: 'var(--slate-800)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 14px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {showAuthBox ? 'Hide Portal' : 'Sign In / Sign Up'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* BODY WRAPPER CONTAINER */}
      <main className="container">
        
        {/* AUTH BOX PORTAL */}
        {showAuthBox && !user && (
          <div className="grid-col" style={{ maxWidth: '480px', margin: '0 auto', width: '100%', borderColor: 'var(--primary)', boxShadow: '0 10px 25px -5px rgba(225, 29, 72, 0.15)' }}>
            <div className="col-header">
              <span className="col-header-icon" style={{ backgroundColor: '#fff1f2', color: 'var(--primary)' }}>
                <Users className="w-5 h-5" />
              </span>
              <div className="col-header-text">
                <h3>{isSignUp ? 'Create standby account' : 'Sign in to portal'}</h3>
                <p>Register as a standby blood donor or broadcast emergency requests.</p>
              </div>
            </div>
            
            <form onSubmit={handleAuthSubmit}>
              <div className="form-group">
                <label>Username</label>
                <input 
                  type="text" 
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="e.g. johndoe"
                  required
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input 
                  type="password" 
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={authLoading} style={{ backgroundColor: 'var(--primary)' }}>
                {authLoading ? 'Verifying...' : isSignUp ? 'Create My Account' : 'Secure Log In'}
              </button>
              
              <div style={{ textAlign: 'center', fontSize: '13px', color: '#64748b', marginTop: '6px' }}>
                {isSignUp ? 'Already have an account?' : "Don't have an account yet?"}{' '}
                <button 
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0
                  }}
                >
                  {isSignUp ? 'Sign In Now' : 'Sign up / Register'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* RUNTIME ALERTS */}
        {alert.type && (
          <div className={`alert ${
            alert.type === 'success' ? 'alert-success' : 
            alert.type === 'amber' ? 'alert-amber' : 'alert-danger'
          }`}>
            {alert.type === 'success' && <CheckCircle className="w-5 h-5" />}
            {alert.type === 'amber' && <AlertTriangle className="w-5 h-5" />}
            {alert.type === 'error' && <XCircle className="w-5 h-5" />}
            <div style={{ flexGrow: 1 }}>
              <strong style={{ display: 'block', marginBottom: '2px' }}>
                {alert.type === 'success' ? 'Mission Success' : alert.type === 'amber' ? 'Urgent Alert Registered' : 'Input Blocked'}
              </strong>
              <p>{alert.message}</p>
            </div>
            <button 
              onClick={() => setAlert({ type: null, message: '' })}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 'bold' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* ANALYTICS SECTION */}
        <section className="section-title">
          <h2>Live Blood Inventory Status</h2>
          <p>Real-time analytics of standby matched donors sorted and computed per Blood Group type.</p>
        </section>

        {/* COUNT Racks */}
        <div className="stats-flex">
          {bloodGroups.map((bg) => (
            <div 
              key={bg} 
              onClick={() => handleFilterChange(bg, filterLocation)}
              className="stat-card"
              style={{
                cursor: 'pointer',
                borderColor: filterBloodGroup === bg ? 'var(--primary)' : '',
                boxShadow: filterBloodGroup === bg ? '0 0 0 3px rgba(225, 29, 72, 0.15)' : ''
              }}
            >
              <div className="stat-card-label">{bg}</div>
              <div className="stat-card-count">{stats[bg] || 0}</div>
              <div className="stat-card-title">Standby</div>
            </div>
          ))}
        </div>

        {/* INPUT PORTAL COMBINES */}
        <div className="flex-row-grid">
          
          {/* BECOME A DONOR PORTLET */}
          <div className="grid-col">
            <div className="col-header">
              <span className="col-header-icon success">
                <Heart className="w-6 h-6" />
              </span>
              <div className="col-header-text">
                <h3>1. Donor Portal: Standby On-Call Registry</h3>
                <p>Register yourself to be immediately searchable by nearby urgent ICU cases.</p>
              </div>
            </div>

            <form onSubmit={handleDonorSubmit}>
              <div className="form-group">
                <label>Donor Full Name</label>
                <input 
                  type="text" 
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="e.g., Marcus Aurelius" 
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Blood Group</label>
                  <select 
                    value={donorBloodGroup}
                    onChange={(e) => setDonorBloodGroup(e.target.value)}
                    required
                  >
                    <option value="" disabled>Select</option>
                    {bloodGroups.map(bg => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Active Contact Number</label>
                  <input 
                    type="text" 
                    value={donorContact}
                    onChange={(e) => setDonorContact(e.target.value)}
                    placeholder="e.g., +1 (555) 765-4321" 
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Operational Delivery Location</label>
                <input 
                  type="text" 
                  value={donorLocation}
                  onChange={(e) => setDonorLocation(e.target.value)}
                  placeholder="e.g., Downtown, Metro City" 
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary">
                <HeartHandshake className="w-4 h-4" />
                Register to STANDBY List
              </button>
            </form>
          </div>

          {/* EMERGENCY PRODUCER */}
          <div className="grid-col">
            <div className="col-header">
              <span className="col-header-icon">
                <Bell className="w-6 h-6 fill-rose-600 animate-bounce" />
              </span>
              <div className="col-header-text">
                <h3>2. Request Portal: Post Emergency Patient Demand</h3>
                <p>Submit critical details to sync with matching blood units immediately.</p>
              </div>
            </div>

            <form onSubmit={handleRequestSubmit}>
              <div className="form-group">
                <label>Recipient / Critical Unit</label>
                <input 
                  type="text" 
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g., St. Jude Critical ICU ICU Bed #12" 
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Required Blood Group</label>
                  <select 
                    value={requestBloodGroup}
                    onChange={(e) => setRequestBloodGroup(e.target.value)}
                    required
                  >
                    <option value="" disabled>Select</option>
                    {bloodGroups.map(bg => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Emergency Contact</label>
                  <input 
                    type="text" 
                    value={requestContact}
                    onChange={(e) => setRequestContact(e.target.value)}
                    placeholder="e.g., +1 (555) 999-1111" 
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Emergency Deliverable Location address</label>
                <input 
                  type="text" 
                  value={requestLocation}
                  onChange={(e) => setRequestLocation(e.target.value)}
                  placeholder="e.g., Emergency ER Room, County Hospital" 
                  required
                />
              </div>

              <button type="submit" className="btn btn-danger">
                <Radio className="w-4 h-4" />
                Broadcast Emergency Alarm
              </button>
            </form>
          </div>

        </div>

        {/* LOGIC ENGINE COUPLER DYNAMIC MATCHING */}
        <section className="match-terminal">
          <div className="terminal-header">
            <div className="terminal-brand">
              <ShieldAlert className="w-7 h-7" style={{ color: 'var(--primary)' }} />
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>3. Live Dynamic Donor Matching Terminal</h3>
                <p style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '2px' }}>Specifying criteria runs a live query filter immediately on data loads.</p>
              </div>
            </div>
            <div className="terminal-badge">
              <span>Matching Core Operational</span>
            </div>
          </div>

          <div className="terminal-controls">
            <div className="form-group">
              <label>Target blood group</label>
              <select 
                value={filterBloodGroup}
                onChange={(e) => handleFilterChange(e.target.value, filterLocation)}
              >
                <option value="">Any Blood Group</option>
                {bloodGroups.map(bg => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Location Filter (type to match)</label>
              <input 
                type="text" 
                value={filterLocation}
                onChange={(e) => handleFilterChange(filterBloodGroup, e.target.value)}
                placeholder="e.g. Metro..."
              />
            </div>
            <div>
              <button onClick={clearMatchingFilters} className="btn-reset" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <RefreshCw className="w-4 h-4" />
                Reset Match Filters
              </button>
            </div>
          </div>

          <div className="table-container">
            {matchingLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                <RefreshCw className="w-8 h-8 spin" style={{ color: 'var(--primary)' }} />
              </div>
            ) : matchedDonors.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                <ShieldAlert className="w-8 h-8" style={{ color: '#475569', marginBottom: '8px' }} />
                <p style={{ fontSize: '14px', fontWeight: 'bold' }}>No donors currently matching selection</p>
                <p style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>Widen your area query text or choose Any Blood Group.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Blood Group</th>
                      <th>Donor Name</th>
                      <th>Location / Area</th>
                      <th>Contact Number</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matchedDonors.map(donor => (
                      <tr key={donor.id}>
                        <td>
                          <span className="match-blood-badge">
                            {donor.bloodGroup}
                          </span>
                        </td>
                        <td style={{ fontWeight: 'bold', color: '#ffffff' }}>{donor.name}</td>
                        <td style={{ color: '#cbd5e1' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <MapPin className="w-3.5 h-3.5" style={{ color: '#64748b' }} />
                            {donor.location}
                          </span>
                        </td>
                        <td style={{ fontFamily: 'monospace', color: '#f43f5e', fontWeight: 600 }}>{donor.contact}</td>
                        <td>
                          <a href={`tel:${donor.contact}`} className="btn-call">
                            <PhoneCall className="w-3.5 h-3.5" />
                            Call Hero
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* FEED PANELS */}
        <div className="flex-row-grid">
          
          <div className="grid-col">
            <div className="col-header">
              <span className="col-header-icon" style={{ backgroundColor: '#fff1f2', color: 'var(--primary)' }}>
                <Radio className="w-6 h-6 animate-pulse" />
              </span>
              <div className="col-header-text">
                <h3>Broadcast Active Alerts</h3>
                <p>Urgent request queue broadcasting in current medical spaces.</p>
              </div>
            </div>

            <div className="feed-container">
              {recentRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 10px', color: '#94a3b8', fontSize: '13px' }}>
                  <p>No active broadcasts pending currently.</p>
                </div>
              ) : (
                recentRequests.map(req => (
                  <div key={req.id} className="feed-item" onClick={() => handleFilterChange(req.bloodGroup, '')} style={{ cursor: 'pointer' }}>
                    <div className="feed-content">
                      <div className="feed-badge-row">
                        <span className="feed-blood-badge">{req.bloodGroup}</span>
                        <span style={{ fontSize: '0.65rem', color: '#be123c', fontWeight: 700 }}>● CRITICAL URGENT</span>
                      </div>
                      <div className="feed-item-title">{req.patientName}</div>
                      <div className="feed-subtext">
                        <MapPin className="w-3.5 h-3.5" />
                        {req.location}
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <a href={`tel:${req.contact}`} onClick={(e) => e.stopPropagation()} className="btn-call">
                          <Phone className="w-3 h-3" />
                          Liaison: {req.contact}
                        </a>
                      </div>
                    </div>
                    <div className="feed-timestamp">{formatTime(req.createdAt)}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="grid-col">
            <div className="col-header">
              <span className="col-header-icon success">
                <Users className="w-6 h-6" />
              </span>
              <div className="col-header-text">
                <h3>standby standby heroes</h3>
                <p>Recently registered heroes accessible to matched filters.</p>
              </div>
            </div>

            <div className="feed-container">
              {recentDonors.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 10px', color: '#94a3b8', fontSize: '13px' }}>
                  <p>Standby list empty. Invite others to join!</p>
                </div>
              ) : (
                recentDonors.map(donor => (
                  <div key={donor.id} className="feed-item green" onClick={() => handleFilterChange(donor.bloodGroup, '')} style={{ cursor: 'pointer' }}>
                    <div className="feed-content">
                      <div className="feed-badge-row">
                        <span className="feed-blood-badge green">{donor.bloodGroup}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 700 }}>● STANDBY HERO</span>
                      </div>
                      <div className="feed-item-title">{donor.name}</div>
                      <div className="feed-subtext">
                        <MapPin className="w-3.5 h-3.5" />
                        {donor.location}
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <a href={`tel:${donor.contact}`} onClick={(e) => e.stopPropagation()} className="btn-call" style={{ backgroundColor: 'var(--slate-900)' }}>
                          <PhoneCall className="w-3 h-3" />
                          Dial Donor: {donor.contact}
                        </a>
                      </div>
                    </div>
                    <div className="feed-timestamp">{formatTime(donor.createdAt)}</div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </main>

      {/* FOOTER */}
      <footer>
        <div className="footer-container">
          <h4>LifeStream Standby Match Terminal Integration</h4>
        </div>
      </footer>
    </div>
  );
}
