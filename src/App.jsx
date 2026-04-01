import React, { useState } from 'react';
import ChatInterface from './components/ChatInterface';
import MemoryManager from './components/MemoryManager';
import { Database, MessageSquare, Hexagon } from 'lucide-react';
import './index.css';

function App() {
  const [activeTab, setActiveTab] = useState('chat');

  return (
    <div className="app-container">
      <header>
        <div className="header-title">
           <Hexagon size={24} style={{ color: 'var(--accent-light)' }} />
           <span>LocalBrain</span>
        </div>
        <div style={{ display: 'flex', gap: 6, background: 'rgba(255,255,255,0.05)', padding: 4, borderRadius: 10 }}>
           <button 
             onClick={() => setActiveTab('chat')} 
             style={{ background: activeTab === 'chat' ? 'var(--bg-secondary)' : 'transparent', border: 'none', color: activeTab === 'chat' ? 'white' : 'var(--text-secondary)', padding: '6px 14px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500, transition: 'all 0.2s', boxShadow: activeTab === 'chat' ? '0 2px 8px rgba(0,0,0,0.2)' : 'none' }}>
              <MessageSquare size={14} /> Chat
           </button>
           <button 
             onClick={() => setActiveTab('memory')} 
             style={{ background: activeTab === 'memory' ? 'var(--bg-secondary)' : 'transparent', border: 'none', color: activeTab === 'memory' ? 'white' : 'var(--text-secondary)', padding: '6px 14px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500, transition: 'all 0.2s', boxShadow: activeTab === 'memory' ? '0 2px 8px rgba(0,0,0,0.2)' : 'none' }}>
              <Database size={14} /> Memory
           </button>
        </div>
      </header>

      <main>
        {activeTab === 'chat' ? <ChatInterface /> : <MemoryManager />}
      </main>
    </div>
  )
}

export default App
