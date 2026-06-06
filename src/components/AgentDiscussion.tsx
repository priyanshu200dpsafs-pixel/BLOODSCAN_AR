import React, { useEffect, useState, useRef } from 'react';
import type { AgentOutput } from '../services/multiAgent';
import { BrainCircuit, ArrowRight } from 'lucide-react';

interface AgentDiscussionProps {
  agentOutputs: AgentOutput[];
  onComplete: () => void;
}

export const AgentDiscussion: React.FC<AgentDiscussionProps> = ({ agentOutputs, onComplete }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [revealedAgents, setRevealedAgents] = useState<AgentOutput[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const timelineEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeStep < agentOutputs.length) {
      setIsTyping(true);
      const timer = setTimeout(() => {
        setIsTyping(false);
        setRevealedAgents((prev) => [...prev, agentOutputs[activeStep]]);
        setActiveStep((prev) => prev + 1);
      }, 1600); // 1.6s delay per agent to simulate analytical thought

      return () => clearTimeout(timer);
    }
  }, [activeStep, agentOutputs]);

  useEffect(() => {
    // Scroll automatically to show new agent entries
    timelineEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [revealedAgents, isTyping]);

  const handleSkip = () => {
    setRevealedAgents(agentOutputs);
    setActiveStep(agentOutputs.length);
    setIsTyping(false);
  };

  const isDone = activeStep >= agentOutputs.length && !isTyping;

  return (
    <div className="glass-card animate-slide-up" style={{
      padding: '2rem',
      borderColor: 'var(--accent-primary)',
      background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(88, 28, 135, 0.15))',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 20px 50px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem',
      borderRadius: '24px'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            backgroundColor: 'var(--accent-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 15px rgba(244, 63, 94, 0.3)'
          }}>
            <BrainCircuit size={20} color="#fff" className="animate-pulse" />
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Clinical Specialist Board</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Collaborative AI agents formulating diagnostics</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {!isDone && (
            <button className="btn btn-glass" onClick={handleSkip} style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}>
              Skip Board Debate
            </button>
          )}
          {isDone && (
            <button className="btn btn-primary" onClick={onComplete} style={{
              fontSize: '0.85rem',
              padding: '0.45rem 1rem',
              backgroundColor: 'var(--color-success)',
              boxShadow: '0 4px 15px rgba(16, 185, 129, 0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}>
              Generate Final Report <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Progress Steps Indicators */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.75rem 1rem',
        borderRadius: '12px',
        backgroundColor: 'rgba(0,0,0,0.25)',
        border: '1px solid var(--border-color)',
        fontSize: '0.75rem'
      }}>
        {agentOutputs.map((agent, idx) => {
          const isCompleted = idx < activeStep;
          const isActive = idx === activeStep && isTyping;
          return (
            <div key={idx} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.35rem',
              flex: 1,
              opacity: isCompleted || isActive ? 1 : 0.35,
              transition: 'opacity 0.3s ease'
            }}>
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: isCompleted ? 'var(--color-success)' : isActive ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '10px',
                fontWeight: 'bold',
                color: '#fff',
                border: isActive ? '2px solid rgba(255,255,255,0.2)' : 'none',
                boxShadow: isActive ? '0 0 10px var(--accent-primary)' : 'none'
              }}>
                {idx + 1}
              </div>
              <span style={{
                fontWeight: isActive || isCompleted ? 600 : 400,
                color: isActive ? 'var(--accent-primary)' : isCompleted ? 'var(--color-success)' : 'var(--text-muted)'
              }} className="step-label-responsive">
                {agent.agentName.split(' ')[0]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Debate Chat Stream */}
      <div style={{
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderRadius: '16px',
        border: '1px solid var(--border-color)',
        padding: '1.25rem',
        maxHeight: '320px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem'
      }} className="custom-scroll">
        
        {revealedAgents.map((agent, idx) => (
          <div key={idx} style={{
            display: 'flex',
            gap: '1rem',
            alignItems: 'flex-start',
            animation: 'fadeInSlide 0.4s ease-out both'
          }}>
            {/* Avatar block */}
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              flexShrink: 0,
              boxShadow: '0 4px 10px rgba(0,0,0,0.2)'
            }}>
              {agent.avatar}
            </div>

            {/* Content block */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{agent.agentName}</strong>
                <span className="badge" style={{ backgroundColor: 'rgba(99, 102, 241, 0.12)', color: 'var(--accent-secondary)', fontSize: '0.7rem' }}>
                  {agent.role}
                </span>
              </div>

              {/* Agent thoughts section */}
              <div style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                fontStyle: 'italic',
                fontFamily: 'monospace',
                backgroundColor: 'rgba(255,255,255,0.01)',
                padding: '0.4rem 0.75rem',
                borderRadius: '8px',
                borderLeft: '2px solid var(--border-color)'
              }}>
                <strong>Thought:</strong> {agent.thought}
              </div>

              {/* Agent Output content */}
              <p style={{
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
                lineHeight: '1.5',
                margin: 0,
                whiteSpace: 'pre-wrap'
              }}>
                {agent.output}
              </p>
            </div>
          </div>
        ))}

        {/* Dynamic Typing Indicator */}
        {isTyping && activeStep < agentOutputs.length && (
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', opacity: 0.8 }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'rgba(244, 63, 94, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              flexShrink: 0
            }}>
              {agentOutputs[activeStep].avatar}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                {agentOutputs[activeStep].agentName} is thinking...
              </span>
              <div className="glass-panel" style={{ padding: '0.4rem 0.8rem', borderRadius: '12px', display: 'flex', gap: '0.25rem', width: 'fit-content' }}>
                <span className="dot-blink" style={{ width: '4px', height: '4px', backgroundColor: 'var(--text-muted)', borderRadius: '50%' }} />
                <span className="dot-blink" style={{ width: '4px', height: '4px', backgroundColor: 'var(--text-muted)', borderRadius: '50%', animationDelay: '0.2s' }} />
                <span className="dot-blink" style={{ width: '4px', height: '4px', backgroundColor: 'var(--text-muted)', borderRadius: '50%', animationDelay: '0.4s' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={timelineEndRef} />
      </div>

      <style>{`
        @keyframes fadeInSlide {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 600px) {
          .step-label-responsive { display: none !important; }
        }
      `}</style>
    </div>
  );
};
export default AgentDiscussion;
