
import React, { useEffect, useRef, useState } from 'react';
import { fetchMessages, postMessage, getCollegeInfo, updateCollegeInfo } from '../api';


import cotLogo from '../assets/cot.jpg';
import uniLogo from '../assets/university.jpg';

export default function FrontPage() {
  const [collegeInfo, setCollegeInfo] = useState({
    name: 'College of Technology',
    location: 'Pantnagar, Uttarakhand',
    established: 'Loading...',
    about: 'Loading college details...',
    courses: [],
    contact: {}
  });

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const msgRef = useRef(null);

  // Admin UI state
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminMsg, setAdminMsg] = useState(null);
  const ADMIN_DEMO_PWD = 'admin123'; // demo password (replace later)

  // Editor state
  const [editState, setEditState] = useState({
    name: '',
    established: '',
    about: '',
    coursesText: '',
    phone: '',
    email: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const info = await getCollegeInfo();
        if (info) {
          if (info.courses && typeof info.courses === 'string') info.courses = [info.courses];
          setCollegeInfo(info);
        }
      } catch (e) {
        console.warn('Failed to load college info', e);
      }

      try {
        const raw = await fetchMessages();
        const msgs = (raw || []).map(m => ({
          sender: m.sender ?? m.who ?? 'user',
          text: m.text ?? '',
          ts: m.ts ?? Date.now()
        }));
        console.log('loaded messages', msgs);
        setMessages(msgs);
      } catch (e) {
        console.warn('Failed to fetch messages', e);
        setMessages([]);
      }
    })();
  }, []);

  useEffect(() => {
    if (msgRef.current) msgRef.current.scrollTop = msgRef.current.scrollHeight;
  }, [messages]);

  const appendLocal = (sender, text) =>
    setMessages(prev => [...prev, { sender, text, ts: Date.now() }]);

  const botReply = (text) => {
    const q = (text || '').toLowerCase();
    if (q.includes('college')) return `${collegeInfo.about} Location: ${collegeInfo.location}.`;
    if (q.includes('courses')) {
      const list = Array.isArray(collegeInfo.courses) ? collegeInfo.courses.join(', ') : (collegeInfo.courses || '');
      return `Courses: ${list}`;
    }
    if (q.includes('contact')) {
      if (typeof collegeInfo.contact === 'object') {
        return `Contact: ${collegeInfo.contact.phone || ''}${collegeInfo.contact.email ? ' | ' + collegeInfo.contact.email : ''}`.trim();
      }
      return `Contact: ${collegeInfo.contact || ''}`;
    }
    if (q.match(/\b(hi|hello|hey)\b/)) return 'Hello! Ask me about the college.';
    return "I don't have that info yet. Try 'courses', 'contact', or 'college'.";
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;
    console.log('handleSend ->', text);
    appendLocal('user', text);   
    setInput('');

    try {
      await postMessage({ sender: 'user', text }); 
    } catch (e) {
      console.warn('Save failed', e);
    }

    setTimeout(async () => {
      const reply = botReply(text);
      appendLocal('bot', reply);
      try {
        await postMessage({ sender: 'bot', text: reply });
      } catch (e) { /* ignore */ }
    }, 300);
  };

  const onKeyDown = (e) => { if (e.key === 'Enter') handleSend(); };

  // Admin handlers
  const openAdminEditor = () => {
    // preset editor values from current collegeInfo
    setEditState({
      name: collegeInfo.name || '',
      established: collegeInfo.established || '',
      about: collegeInfo.about || '',
      coursesText: Array.isArray(collegeInfo.courses) ? collegeInfo.courses.join(', ') : (collegeInfo.courses || ''),
      phone: (collegeInfo.contact && collegeInfo.contact.phone) ? collegeInfo.contact.phone : '',
      email: (collegeInfo.contact && collegeInfo.contact.email) ? collegeInfo.contact.email : ''
    });
    setAdminMsg(null);
    setAdminOpen(true);
  };

  const tryUnlockAdmin = () => {
    if (adminPassword === ADMIN_DEMO_PWD) {
      setAdminUnlocked(true);
      setAdminMsg({ type: 'success', text: 'Unlocked admin editor (demo).' });
    } else {
      setAdminMsg({ type: 'error', text: 'Incorrect password.' });
    }
  };

  const handleSaveInfo = async () => {
    setSaving(true);
    setAdminMsg(null);

    // build payload
    const payload = {
      ...collegeInfo,
      name: editState.name,
      established: editState.established,
      about: editState.about,
      courses: editState.coursesText.split(',').map(s => s.trim()).filter(Boolean),
      contact: { ...(collegeInfo.contact || {}), phone: editState.phone, email: editState.email },
      lastUpdated: new Date().toISOString().slice(0,10)
    };

    try {
      const res = await updateCollegeInfo(payload);
      if (res && res.ok) {
        setCollegeInfo(payload);
        setAdminMsg({ type: 'success', text: 'College info updated.' });
        setAdminUnlocked(false);
        setAdminPassword('');
      } else {
        setAdminMsg({ type: 'error', text: 'Update failed.' });
      }
    } catch (err) {
      console.warn('update failed', err);
      setAdminMsg({ type: 'error', text: 'Update error. Check server.' });
    } finally {
      setSaving(false);
      setAdminOpen(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', width: '100%', background: '#f3f7fb', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '18px 32px',
        background: '#fff',
        boxShadow: '0 6px 18px rgba(11,120,209,0.06)'
      }}>
        <img src={cotLogo} alt="college" style={{ height: 64, width: 64, objectFit: 'contain' }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700 }}>Department of Computer Engineering</div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>B.Tech Project — Group 1</div>
          <div style={{ marginTop: 6 }}>Abhay Tiwari &nbsp;|&nbsp; Nitin Rawat &nbsp;|&nbsp; Aakarsh Chandola &nbsp;|&nbsp; Ishagra Badoni</div>
        </div>
        <img src={uniLogo} alt="university" style={{ height: 64, width: 64, objectFit: 'contain' }} />
      </header>

      {/* Main */}
      <main style={{
        flex: 1,
        display: 'flex',
        gap: 20,
        padding: 24,
        alignItems: 'stretch',
        flexWrap: 'wrap'
      }}>
        {/* Left panel */}
        <aside style={{
          flex: '0 0 360px',
          minWidth: 260,
          background: '#fff',
          padding: 20,
          borderRadius: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 4px 12px rgba(2,6,23,0.06)'
        }}>
          <h2 style={{ margin: 0 }}>Welcome 👋</h2>
          <p style={{ margin: 0, color: '#374151' }}>
            Welcome to our project page. This demo shows a simple rule-based chatbot that answers basic questions about the college.
          </p>

          <div style={{ marginTop: 6, padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #eef2ff' }}>
            <strong>Project:</strong>
            <div>Smart Chat</div>
            <div style={{ marginTop: 8, fontSize: 13, color: '#475569' }}>
              <div><strong>Project Incharge:</strong> Dr. S.D. Samantaray</div>
              <div><strong>College:</strong> {collegeInfo.name}</div>
              <div><strong>Established:</strong> {collegeInfo.established}</div>
            </div>
          </div>

          <div style={{ marginTop: 6 }}>
            <strong>Courses</strong>
            <div style={{ color: '#374151', marginTop: 6 }}>
              {Array.isArray(collegeInfo.courses) ? collegeInfo.courses.slice(0,5).join(', ') : collegeInfo.courses}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            <button
              onClick={() => {
                appendLocal('user', 'Tell me about your college');
                setTimeout(() => appendLocal('bot', botReply('Tell me about your college')), 250);
              }}
              style={{ flex: 1, padding: '10px 12px', borderRadius: 8, background: '#0b78d1', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }}
            >
              Try: About College
            </button>

            <button
              onClick={() => {
                appendLocal('user', 'What courses do you offer');
                setTimeout(() => appendLocal('bot', botReply('What courses do you offer')), 250);
              }}
              style={{ padding: '10px 12px', borderRadius: 8, background: '#eef2ff', color: '#0b78d1', fontWeight: 700, border: 'none', cursor: 'pointer' }}
            >
              Courses
            </button>
          </div>

          <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
            <button onClick={() => openAdminEditor()} style={{ padding: '8px 10px', borderRadius: 8, background: '#111827', color: '#fff', border: 'none', cursor: 'pointer' }}>
              Open Admin
            </button>
            <small style={{ color: '#6b7280' }}>Edit college data (demo)</small>
          </div>

          {adminOpen && (
            <div style={{ marginTop: 8, padding: 10, borderRadius: 8, background: '#fff8', border: '1px solid #eef2ff' }}>
              {!adminUnlocked ? (
                <div>
                  <div style={{ marginBottom: 8, fontSize: 13 }}>Enter admin password to edit:</div>
                  <input value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="password" style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db' }} />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button onClick={tryUnlockAdmin} style={{ flex: 1, padding: 8, borderRadius: 6, background: '#0b78d1', color: '#fff', border: 'none' }}>Unlock</button>
                    <button onClick={() => setAdminOpen(false)} style={{ padding: 8, borderRadius: 6 }}>Close</button>
                  </div>
                  {adminMsg && <div style={{ marginTop: 8, color: adminMsg.type === 'error' ? '#b91c1c' : '#15803d' }}>{adminMsg.text}</div>}
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 13, marginBottom: 8 }}>Edit fields and Save</div>

                  <label style={{ fontSize: 13 }}>Name</label>
                  <input value={editState.name} onChange={e => setEditState(s => ({ ...s, name: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8 }} />

                  <label style={{ fontSize: 13 }}>Established</label>
                  <input value={editState.established} onChange={e => setEditState(s => ({ ...s, established: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8 }} />

                  <label style={{ fontSize: 13 }}>About</label>
                  <textarea value={editState.about} onChange={e => setEditState(s => ({ ...s, about: e.target.value }))} rows={3} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8 }} />

                  <label style={{ fontSize: 13 }}>Courses (comma separated)</label>
                  <input value={editState.coursesText} onChange={e => setEditState(s => ({ ...s, coursesText: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8 }} />

                  <label style={{ fontSize: 13 }}>Phone</label>
                  <input value={editState.phone} onChange={e => setEditState(s => ({ ...s, phone: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8 }} />

                  <label style={{ fontSize: 13 }}>Email</label>
                  <input value={editState.email} onChange={e => setEditState(s => ({ ...s, email: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8 }} />

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={handleSaveInfo} disabled={saving} style={{ flex: 1, padding: 8, borderRadius: 6, background: '#059669', color: '#fff', border: 'none' }}>{saving ? 'Saving...' : 'Save'}</button>
                    <button onClick={() => { setAdminOpen(false); setAdminUnlocked(false); }} style={{ padding: 8, borderRadius: 6 }}>Cancel</button>
                  </div>
                  {adminMsg && <div style={{ marginTop: 8, color: adminMsg.type === 'error' ? '#b91c1c' : '#15803d' }}>{adminMsg.text}</div>}
                </div>
              )}
            </div>
          )}

          <div style={{ fontSize: 13, color: '#6b7280' }}>
            Tip: This admin editor is a demo. Replace password & add auth before production.
          </div>
        </aside>

        {/* Chatbot panel */}
        <section style={{
          flex: '1 1 600px',
          minWidth: 320,
          background: '#fff',
          padding: 16,
          borderRadius: 10,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 4px 12px rgba(2,6,23,0.04)'
        }}>
          <h3 style={{ margin: 0, marginBottom: 8 }}>Chatbot — Ask about our college</h3>

          <div ref={msgRef} style={{ flex: 1, overflow: 'auto', padding: 12, background: '#fbfdff', borderRadius: 8, border: '1px solid #eef6ff' }}>
            {messages.length === 0 && (
              <div style={{ margin: 8, color: '#334155' }}>No conversation yet — try asking: "Tell me about your college"</div>
            )}

            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: (m.sender === 'user') ? 'flex-end' : 'flex-start', margin: '8px 0' }}>
                <div style={{
                  background: (m.sender === 'user') ? '#0b78d1' : '#fff',
                  color: (m.sender === 'user') ? '#fff' : '#111827',
                  padding: '8px 12px',
                  borderRadius: 12,
                  maxWidth: '78%',
                  whiteSpace: 'pre-wrap',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                }}>
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type your question... (e.g. 'Tell me about your college')"
              style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #dbeafe', outline: 'none' }}
            />
            <button onClick={handleSend} style={{ padding: '10px 14px', borderRadius: 8, background: '#0b78d1', color: '#fff', fontWeight: 700 }}>
              Send
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer style={{ padding: 12, background: '#fff', textAlign: 'center', fontSize: 13 }}>
        © {new Date().getFullYear()} {collegeInfo.name} — Department of Computer Engineering
      </footer>
    </div>
  );
}
