import React, { useState, useEffect } from 'react';
import { getAllFacts, addFact, deleteFact } from '../services/db';
import { aiService } from '../services/ai';
import { Trash2, Database, Plus, RefreshCw } from 'lucide-react';

export default function MemoryManager() {
  const [facts, setFacts] = useState([]);
  const [newFact, setNewFact] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadFacts();
  }, []);

  async function loadFacts() {
    const data = await getAllFacts();
    setFacts(data.sort((a, b) => b.timestamp - a.timestamp));
  }

  async function handleAddFact(e) {
    e.preventDefault();
    if (!newFact.trim() || isProcessing) return;
    setIsProcessing(true);

    try {
      await aiService.initExtractor();
      const embedding = await aiService.getEmbedding(newFact);
      await addFact(newFact, embedding);
      setNewFact('');
      await loadFacts();
    } catch (err) {
      console.error(err);
      alert('Failed to add memory offline');
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleDeleteFact(id) {
    await deleteFact(id);
    await loadFacts();
  }

  return (
    <div style={{ paddingBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, padding: 10, background: 'rgba(255,255,255,0.05)', borderRadius: 12 }}>
        <Database size={20} color="#8b5cf6" />
        <div>
          <h3 style={{ fontSize: 16 }}>AI Memory Vault</h3>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Everything the AI knows perfectly offline</p>
        </div>
      </div>

      <form onSubmit={handleAddFact} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <input 
          type="text" 
          value={newFact}
          onChange={(e) => setNewFact(e.target.value)}
          placeholder="e.g. My favorite food is Sushi..." 
          className="glass-input" 
          disabled={isProcessing}
        />
        <button type="submit" className={`glass-btn primary ${isProcessing ? 'animate-pulse' : ''}`} disabled={isProcessing}>
          {isProcessing ? <RefreshCw size={18} className="animate-spin" /> : <Plus size={18} />}
          {isProcessing ? 'Saving...' : 'Teach'}
        </button>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {facts.length === 0 ? (
          <div className="glass" style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)' }}>
            No memories stored yet. Type a fact above to teach your AI!
          </div>
        ) : (
          facts.map(fact => (
            <div key={fact.id} className="glass animate-fade-in" style={{ padding: 15, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.03)' }}>
              <div>
                <p style={{ fontSize: 14 }}>{fact.text}</p>
                <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{new Date(fact.timestamp).toLocaleString()}</span>
              </div>
              <button onClick={() => handleDeleteFact(fact.id)} className="glass-btn danger" style={{ padding: '6px 10px' }}>
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
