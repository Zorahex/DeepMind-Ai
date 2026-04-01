import React, { useState, useEffect, useRef } from 'react';
import { aiService } from '../services/ai';
import { getAllFacts } from '../services/db';
import { Send, Cpu, User, AlertCircle, Square } from 'lucide-react';

export default function ChatInterface() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I am your fully offline personal AI. Teach me facts in the Memory tab, then ask me about them here.' }
  ]);
  const [input, setInput] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);
  const [progressText, setProgressText] = useState('Initializing GPUs...');
  const [isTyping, setIsTyping] = useState(false);
  const [currentResponse, setCurrentResponse] = useState('');

  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentResponse]);

  useEffect(() => {
    initAI();
  }, []);

  const handleStop = async () => {
    try {
      await aiService.interrupt();
    } catch (err) {
      console.error("Failed to interrupt:", err);
    }
  };

  async function initAI() {
    setIsInitializing(true);
    try {
      setProgressText('Downloading Memory engine (~90MB, once only)...');
      await aiService.initExtractor();
      
      setProgressText('Downloading Brain (~800MB, once only)... Please do not exit.');
      await aiService.initChatEngine((report) => {
        if (report.text) {
          setProgressText(report.text);
        }
      });

      setIsInitializing(false);
    } catch(err) {
       console.error(err);
       setProgressText('Failed to construct AI on your GPU. See console for details.');
    }
  }

  async function handleSubmit(e) {
    if (e) e.preventDefault();
    if (!input.trim() || isTyping || isInitializing) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsTyping(true);
    setCurrentResponse('');

    try {
      // Offline RAG Search
      const facts = await getAllFacts();
      const relevant = await aiService.findSimilarFacts(userMessage, facts, 3);
      
      let contextStr = "";
      if (relevant.length > 0) {
        contextStr = "\n\nContext you MUST use to answer the user if relevant:\n";
        relevant.forEach(f => contextStr += `- ${f.text}\n`);
      }

      const systemPrompt = "You are a highly helpful fully-offline AI assistant. Keep responses extremely concise, short, and accurate to minimize generation time. Base your facts strictly on the explicit Context provided. If there is no Context, just chat normally but briefly.";

      // WebLLM API payload
      const msgPayload = [
        { role: 'system', content: systemPrompt + contextStr },
        ...messages.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: userMessage }
      ];

      const fullReply = await aiService.chatWithContext(msgPayload, (partialStr) => {
        setCurrentResponse(partialStr);
      });

      setMessages(prev => [...prev, { role: 'assistant', content: fullReply }]);
      setCurrentResponse(''); 
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: 'SYSTEM ERROR: Offline GPU execution ran out of memory or failed.' }]);
    } finally {
      setIsTyping(false);
    }
  }

  const renderMessageContent = (content) => {
    return content.split('\n').map((str, idx) => (
      <span key={idx}>
         {str.split(/(\*\*.*?\*\*)/).map((p, i) => {
            if (p.startsWith('**') && p.endsWith('**')) {
              return <strong style={{ color: "var(--accent-light)" }} key={i}>{p.slice(2,-2)}</strong>;
            }
            return p;
         })}
         <br/>
      </span>
    ));
  }

  if (isInitializing) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, padding: 20 }}>
        <div style={{ position: 'relative' }}>
          <Cpu size={64} className="animate-pulse" style={{ color: 'var(--accent)' }}/>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', borderRadius: '50%', boxShadow: '0 0 40px var(--accent)', animation: 'pulse-glow 2s infinite' }}></div>
        </div>
        <div style={{ textAlign: 'center', padding: '0 10px', width: '100%' }}>
          <h2 className="loading-gradient" style={{ fontSize: 24, fontWeight: '700', marginBottom: 12 }}>Awakening Local AI</h2>
          <div className="glass" style={{ padding: 12, background: 'rgba(0,0,0,0.3)', width: '100%' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, wordBreak: 'break-word' }}>{progressText}</p>
          </div>
        </div>
        <div className="glass" style={{ padding: '16px 20px', display: 'flex', gap: 12, alignItems: 'flex-start', maxWidth: 360, background: 'rgba(59, 130, 246, 0.05)', borderColor: 'rgba(59, 130, 246, 0.1)' }}>
          <AlertCircle size={20} color="#3b82f6" style={{ flexShrink: 0, marginTop: 2 }} />
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>Because it executes purely on your device GPU, the initial download will take a few minutes. Next time, it will be instant and completely offline.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {messages.map((msg, idx) => (
          <div key={idx} className="animate-fade-in" style={{ display: 'flex', gap: 12, opacity: 0, animationFillMode: 'forwards', alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
            
            {msg.role === 'assistant' && (
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 4 }}>
                <Cpu size={16} color="white" />
              </div>
            )}
            
            <div className="glass" style={{ 
                padding: '12px 16px', 
                background: msg.role === 'user' ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(109, 40, 217, 0.2))' : 'rgba(255,255,255,0.03)',
                borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                borderBottomLeftRadius: msg.role === 'assistant' ? 4 : 16,
                border: 'none',
                boxShadow: '0 4px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.05)',
                color: msg.role === 'user' ? '#fff' : 'var(--text-primary)'
             }}>
              <p style={{ fontSize: 15, letterSpacing: '0.2px' }}>{renderMessageContent(msg.content)}</p>
            </div>

            {msg.role === 'user' && (
               <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 4 }}>
               <User size={16} color="var(--text-secondary)" />
             </div>
            )}
          </div>
        ))}
        
        {currentResponse && (
           <div className="animate-fade-in" style={{ display: 'flex', gap: 12, alignSelf: 'flex-start', maxWidth: '85%' }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 4, boxShadow: '0 0 15px var(--accent)' }}>
                <Cpu size={16} color="white" />
              </div>
              <div className="glass" style={{ padding: '12px 16px', borderBottomLeftRadius: 4, background: 'rgba(255,255,255,0.03)', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.05)' }}>
                <p style={{ fontSize: 15 }}>{renderMessageContent(currentResponse)}<span className="animate-pulse" style={{ color: 'var(--accent-light)' }}>●</span></p>
              </div>
           </div>
        )}
        <div ref={endRef} style={{ height: 1 }} />
      </div>

      <div style={{ paddingTop: 16, background: 'linear-gradient(to top, var(--bg-primary) 80%, transparent)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, position: 'relative' }}>
          <input 
            type="text" 
            value={input} 
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
            placeholder="Talk to your on-device AI..." 
            className="glass-input" 
            style={{ paddingRight: 45, background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)' }}
          />
          {isTyping ? (
             <button type="button" onClick={handleStop} title="Stop Generating" style={{ 
               position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', 
               background: 'linear-gradient(135deg, #ef4444, #dc2626)', border: 'none', borderRadius: 8, 
               width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
               cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 0 15px rgba(239, 68, 68, 0.5)'
             }}>
               <Square size={14} fill="white" color="white" />
             </button>
          ) : (
             <button type="submit" disabled={!input.trim()} style={{ 
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', 
                background: 'var(--accent-gradient)', border: 'none', borderRadius: 8, 
                width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: (!input.trim()) ? 'not-allowed' : 'pointer',
                opacity: (!input.trim()) ? 0.5 : 1, transition: 'all 0.2s',
                boxShadow: input.trim() ? '0 0 15px rgba(139, 92, 246, 0.4)' : 'none'
             }}>
                <Send size={16} color="white" style={{ marginLeft: -2 }} />
             </button>
          )}
        </form>
      </div>
    </div>
  );
}
