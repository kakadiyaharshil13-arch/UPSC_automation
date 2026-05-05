import React, { useState, useEffect, useRef } from 'react';
import { Upload, Play, Terminal as TerminalIcon, CheckCircle2, AlertCircle, Loader2, Globe } from 'lucide-react';

function App() {
  const [englishFile, setEnglishFile] = useState(null);
  const [hindiFile, setHindiFile] = useState(null);
  const [addUrl, setAddUrl] = useState('');
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('idle'); // idle, uploading, running, completed
  const [ws, setWs] = useState(null);
  const terminalRef = useRef(null);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  // WebSocket connection
  useEffect(() => {
    const socket = new WebSocket(`ws://${window.location.hostname}:8000/ws/logs`);
    
    socket.onopen = () => {
      console.log('Connected to log stream');
    };

    socket.onmessage = (event) => {
      const newLog = event.data;
      setLogs(prev => [...prev, newLog]);
      
      if (newLog.includes('--- AUTOMATION COMPLETED ---')) {
        setStatus('completed');
      }
    };

    socket.onclose = () => {
      console.log('Disconnected from log stream');
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, []);

  const handleFileUpload = async () => {
    if (!englishFile || !hindiFile) {
      alert('Please select both English and Hindi files.');
      return;
    }

    setStatus('uploading');
    const formData = new FormData();
    formData.append('english', englishFile);
    formData.append('hindi', hindiFile);

    try {
      const response = await fetch('http://localhost:8000/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setLogs(prev => [...prev, '✅ Files uploaded successfully.\n']);
        startAutomation();
      } else {
        setLogs(prev => [...prev, '❌ Failed to upload files.\n']);
        setStatus('idle');
      }
    } catch (error) {
      setLogs(prev => [...prev, `❌ Error: ${error.message}\n`]);
      setStatus('idle');
    }
  };

  const startAutomation = async () => {
    if (!addUrl) {
      alert('Please enter the Add Question URL.');
      setStatus('idle');
      return;
    }

    setStatus('running');
    setLogs(prev => [...prev, '🚀 Starting automation process...\n']);

    try {
      const formData = new URLSearchParams();
      formData.append('add_url', addUrl);

      const response = await fetch('http://localhost:8000/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
      });

      if (!response.ok) {
        setLogs(prev => [...prev, '❌ Failed to start automation.\n']);
        setStatus('idle');
      }
    } catch (error) {
      setLogs(prev => [...prev, `❌ Error: ${error.message}\n`]);
      setStatus('idle');
    }
  };

  const getLogClass = (line) => {
    if (line.includes('❌') || line.toLowerCase().includes('error')) return 'log-error';
    if (line.includes('✅') || line.toLowerCase().includes('done') || line.includes('completed')) return 'log-success';
    if (line.includes('⚠️') || line.toLowerCase().includes('warning')) return 'log-warning';
    if (line.includes('🚀') || line.includes('→')) return 'log-accent';
    return '';
  };

  return (
    <div className="container">
      <h1>UPSC Automation</h1>

      <div className="card">
        <div className="upload-grid">
          <div 
            className={`upload-zone ${englishFile ? 'active' : ''}`}
            onClick={() => document.getElementById('en-upload').click()}
          >
            <input 
              id="en-upload" 
              type="file" 
              hidden 
              onChange={(e) => setEnglishFile(e.target.files[0])}
              accept=".docx"
            />
            <Upload size={32} color={englishFile ? '#10b981' : '#9ca3af'} style={{ marginBottom: '12px' }} />
            <h3>English Doc</h3>
            <p>{englishFile ? englishFile.name : 'Click to upload english.docx'}</p>
          </div>

          <div 
            className={`upload-zone ${hindiFile ? 'active' : ''}`}
            onClick={() => document.getElementById('hi-upload').click()}
          >
            <input 
              id="hi-upload" 
              type="file" 
              hidden 
              onChange={(e) => setHindiFile(e.target.files[0])}
              accept=".docx"
            />
            <Upload size={32} color={hindiFile ? '#10b981' : '#9ca3af'} style={{ marginBottom: '12px' }} />
            <h3>Hindi Doc</h3>
            <p>{hindiFile ? hindiFile.name : 'Click to upload hindi.docx'}</p>
          </div>
        </div>

        <div className="input-group">
          <label><Globe size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Add Question URL</label>
          <input 
            type="text" 
            placeholder="https://classes.bharatexamfest.com/addQuestion/..." 
            value={addUrl}
            onChange={(e) => setAddUrl(e.target.value)}
          />
        </div>

        <button 
          className="btn-primary" 
          onClick={handleFileUpload}
          disabled={status === 'running' || status === 'uploading' || !englishFile || !hindiFile || !addUrl}
        >
          {status === 'running' || status === 'uploading' ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <Play size={20} fill="currentColor" />
          )}
          {status === 'running' ? 'Automation in Progress...' : 'Start Automation'}
        </button>

        <div className="status-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className={`badge badge-${status}`}>
              {status}
            </span>
          </div>
          <div>
            {status === 'completed' && <span className="log-success"><CheckCircle2 size={16} style={{ verticalAlign: 'middle' }} /> All tasks completed</span>}
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <TerminalIcon size={20} color="#3b82f6" />
          <h2 style={{ fontSize: '1.2rem', fontWeight: '600' }}>Terminal Output</h2>
        </div>
        <div className="terminal" ref={terminalRef}>
          {logs.map((log, i) => (
            <div key={i} className={`log-line ${getLogClass(log)}`}>
              {log}
            </div>
          ))}
          {logs.length === 0 && <div className="log-line" style={{ color: '#4b5563' }}>Waiting for output...</div>}
        </div>
      </div>
    </div>
  );
}

export default App;
