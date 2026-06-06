import React, { useState } from 'react';
import { useNavigation } from '../context/NavigationContext';
import { 
  Scan, 
  Bot, 
  WifiOff, 
  MapPin, 
  ArrowRight, 
  Play, 
  Heart, 
  Check 
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface SimData {
  hemoglobin: number;
  glucose: number;
  malaria: string;
  confidence: number;
  risk: string;
}

export const LandingPage: React.FC = () => {
  const { navigateTo } = useNavigation();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  
  // Interactive Simulator States
  const [simState, setSimState] = useState<'idle' | 'scanning' | 'done'>('idle');
  const [simData, setSimData] = useState<SimData | null>(null);

  const startSimulator = () => {
    setSimState('scanning');
    setSimData(null);
    
    // Simulate scanner read time
    setTimeout(() => {
      setSimState('done');
      setSimData({
        hemoglobin: 12.8,
        glucose: 104,
        malaria: 'Negative',
        confidence: 96.5,
        risk: 'Low'
      });
      // Trigger canvas-confetti celebrate
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.85 }
      });
    }, 2800);
  };

  const resetSimulator = () => {
    setSimState('idle');
    setSimData(null);
  };

  const faqs = [
    {
      q: "How does the AR Camera detect diagnostic test strips?",
      a: "BloodScan AI uses advanced computer vision. By aligning your smartphone camera with the colorimetric test strip, our algorithm detects edge markers, normalizes color capture for varying ambient light levels, and instantly measures chemical reactions."
    },
    {
      q: "Can this app truly operate offline in remote clinics?",
      a: "Yes. Using Service Workers and IndexedDB, the system caches static files, 3D overlays, and Leaflet maps. Diagnostic operations execute entirely on-device. When connection resumes, pending scan reports sync automatically to the cloud."
    },
    {
      q: "Who are the AI Agents collaborating behind the scenes?",
      a: "Every scan triggers our Multi-Agent clinical pipeline: Diagnosis Agent computes flags, Explanation Agent translates technicalities, Report Agent structures logs, Recommendation Agent proposes lifestyle/clinical guidelines, and Education Agent compiles facts."
    },
    {
      q: "What languages are supported by the Health Assistant?",
      a: "The ChatGPT-style health assistant currently supports Hindi, Gujarati, and English, offering both voice transcription (speech-to-text) and vocal responses (text-to-speech) for accessible, multi-lingual consultations."
    }
  ];

  return (
    <div className="landing-wrapper animate-fade-in" style={{ paddingTop: '70px' }}>
      
      {/* 1. HERO SECTION */}
      <section style={{
        minHeight: '85vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '4rem 1.5rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Background glow meshes */}
        <div style={{
          position: 'absolute',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
          top: '-10%',
          left: '10%',
          zIndex: -2
        }} />
        <div style={{
          position: 'absolute',
          width: '600px',
          height: '600px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.1) 0%, transparent 70%)',
          bottom: '10%',
          right: '5%',
          zIndex: -2
        }} />

        <div style={{
          padding: '0.25rem 1rem',
          borderRadius: '9999px',
          backgroundColor: 'var(--bg-tertiary)',
          border: '1px solid var(--border-color)',
          fontSize: '0.8rem',
          fontWeight: 700,
          color: 'var(--accent-primary)',
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }} className="animate-slide-up">
          <Heart size={14} fill="currentColor" /> Powered by Edge-AI & WebAR
        </div>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
          lineHeight: 1.1,
          maxWidth: '1000px',
          marginBottom: '1.5rem',
          background: 'linear-gradient(135deg, var(--text-primary) 30%, var(--accent-primary) 70%, var(--accent-secondary) 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }} className="animate-slide-up">
          Turn Every Smartphone Into A Diagnostic Laboratory
        </h1>

        <p style={{
          fontSize: 'clamp(1rem, 2vw, 1.25rem)',
          color: 'var(--text-secondary)',
          maxWidth: '750px',
          marginBottom: '2.5rem',
          fontWeight: 400
        }} className="animate-slide-up">
          Instant colorimetric blood diagnostics, interactive 3D WebAR results, multi-agent AI reports, and multi-lingual voice assistants operating even in zero-connectivity environments.
        </p>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }} className="animate-slide-up">
          <button className="btn btn-primary glow-accent" onClick={() => navigateTo('auth')} style={{ fontSize: '1rem', padding: '0.9rem 2rem' }}>
            Enter Clinician Portal <ArrowRight size={18} />
          </button>
          <a href="#demo" className="btn btn-glass" style={{ fontSize: '1rem', padding: '0.9rem 2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Play size={16} fill="currentColor" /> Try Interactive Demo
          </a>
        </div>
      </section>

      {/* 2. LIVE INTERACTIVE SIMULATOR */}
      <section id="demo" style={{ padding: '6rem 2rem', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Test Strip AR Scan Simulator</h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto' }}>
              Experience the client-side colorimetric computer vision capture. Simulate scanning a paper blood test strip and watching the 3D analytical overlay generate directly.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem', alignItems: 'center' }}>
            
            {/* Viewport Frame */}
            <div className="glass-panel" style={{
              borderRadius: '24px',
              padding: '1rem',
              maxWidth: '450px',
              margin: '0 auto',
              width: '100%',
              boxShadow: 'var(--glass-shadow)',
              border: '1px solid var(--border-color)',
              position: 'relative'
            }}>
              {/* Device Top Speaker Notch */}
              <div style={{ width: '120px', height: '20px', backgroundColor: 'var(--bg-primary)', borderRadius: '0 0 12px 12px', margin: '-1rem auto 1rem auto' }} />
              
              {/* Virtual Screen Viewport */}
              <div style={{
                aspectRatio: '9/16',
                backgroundColor: '#090d16',
                borderRadius: '16px',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid rgba(255,255,255,0.05)'
              }}>
                
                {/* IDLE VIEW */}
                {simState === 'idle' && (
                  <div style={{ textAlign: 'center', padding: '2rem', zIndex: 10 }}>
                    <div style={{
                      width: '70px',
                      height: '70px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(244, 63, 94, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1.5rem auto'
                    }} className="animate-float">
                      <Scan size={36} color="var(--accent-primary)" />
                    </div>
                    <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Camera Simulator</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                      Simulate scanning a rapid diagnostic blood test strip sample.
                    </p>
                    <button className="btn btn-primary" onClick={startSimulator} style={{ padding: '0.6rem 1.5rem', fontSize: '0.9rem' }}>
                      Start AR Scan
                    </button>
                  </div>
                )}

                {/* SCANNING VIEW */}
                {simState === 'scanning' && (
                  <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                    {/* Simulated Blood Test Strip Image */}
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'radial-gradient(circle, #1a2238 20%, #090d16 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {/* Virtual Test Strip Shape */}
                      <div style={{
                        width: '50px',
                        height: '220px',
                        backgroundColor: '#fff',
                        borderRadius: '6px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        padding: '1.5rem 0',
                        alignItems: 'center'
                      }}>
                        {/* Sample Blood Pad */}
                        <div style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#8a0303', border: '2px solid #ccc' }} />
                        {/* Reaction Line Markers */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                          <div style={{ width: '32px', height: '3px', backgroundColor: 'rgba(244,63,94,0.7)' }} />
                          <div style={{ width: '32px', height: '3px', backgroundColor: 'rgba(244,63,94,0.3)' }} />
                        </div>
                        {/* Control Line Marker */}
                        <div style={{ width: '32px', height: '3px', backgroundColor: 'rgba(99,102,241,0.8)' }} />
                      </div>
                    </div>

                    {/* Camera Scanner Reticle Box */}
                    <div style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: '240px',
                      height: '320px',
                      border: '2px dashed var(--accent-primary)',
                      borderRadius: '16px',
                      boxShadow: '0 0 0 1000px rgba(0, 0, 0, 0.6)',
                      pointerEvents: 'none',
                      zIndex: 5
                    }} />

                    {/* Scanning Laser Beam */}
                    <div style={{
                      position: 'absolute',
                      width: '100%',
                      height: '4px',
                      background: 'linear-gradient(90deg, transparent, var(--accent-primary), transparent)',
                      boxShadow: '0 0 15px var(--accent-primary)',
                      animation: 'scanBeam 2.5s infinite linear',
                      zIndex: 8
                    }} />

                    <div style={{
                      position: 'absolute',
                      bottom: '2rem',
                      left: 0,
                      right: 0,
                      textAlign: 'center',
                      zIndex: 10,
                      color: '#fff',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      textShadow: '0 2px 4px rgba(0,0,0,0.8)'
                    }}>
                      Aligning colorimetric markers...
                    </div>
                  </div>
                )}

                {/* RESULTS INTERACTIVE 3D OVERLAY */}
                {simState === 'done' && simData && (
                  <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', padding: '1.5rem', justifyContent: 'space-between' }}>
                    {/* Simulated Camera View Backing */}
                    <div style={{ position: 'absolute', inset: 0, background: '#121926', opacity: 0.6, zIndex: 1 }} />
                    
                    {/* 3D Result Card Overlay (Faux WebAR) */}
                    <div className="glass-panel animate-glow-pulse" style={{
                      borderRadius: '16px',
                      padding: '1.25rem',
                      zIndex: 5,
                      border: '1px solid var(--accent-primary)',
                      transform: 'perspective(600px) rotateX(10deg) translateY(20px)',
                      boxShadow: '0 10px 30px rgba(244,63,94,0.3)',
                      marginTop: '2rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '0.05em' }}>BLOODSCAN AI LIVE</span>
                        <span className="badge badge-success">Confidence: {simData.confidence}%</span>
                      </div>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.25rem' }}>
                          <span style={{ color: 'rgba(255,255,255,0.6)' }}>Hemoglobin:</span>
                          <strong style={{ color: '#fff' }}>{simData.hemoglobin} g/dL (Normal)</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.25rem' }}>
                          <span style={{ color: 'rgba(255,255,255,0.6)' }}>Blood Glucose:</span>
                          <strong style={{ color: '#fff' }}>{simData.glucose} mg/dL (Normal)</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.25rem' }}>
                          <span style={{ color: 'rgba(255,255,255,0.6)' }}>Malaria:</span>
                          <strong style={{ color: '#fff' }}>{simData.malaria}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Quick Rec Card */}
                    <div className="glass-card" style={{ zIndex: 5, backgroundColor: 'rgba(15,23,42,0.9)', borderRadius: '12px', padding: '0.75rem 1rem' }}>
                      <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Recommendation</span>
                      <p style={{ fontSize: '0.8rem', color: '#fff', margin: 0 }}>All values appear stable. Re-scan in 15 days.</p>
                    </div>

                    {/* Reset Button */}
                    <button className="btn btn-primary" onClick={resetSimulator} style={{ zIndex: 10, width: '100%', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                      Scan New Strip
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Explanatory text & controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="badge badge-success" style={{ alignSelf: 'flex-start' }}>Interactive Simulator</div>
              <h3 style={{ fontSize: '2rem', fontWeight: 700 }}>Colorimetric Analysis & Edge Detection</h3>
              <p style={{ color: 'var(--text-secondary)' }}>
                By measuring RGB color densities at target strip coordinates and comparing test lines (T-Line) against control benchmarks (C-Line), our vision model calculates concentrations of medical biomarkers in seconds.
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{ padding: '0.25rem', borderRadius: '50%', backgroundColor: 'rgba(16,185,129,0.1)', color: 'var(--color-success)' }}>
                    <Check size={16} />
                  </div>
                  <div>
                    <strong>Light Calibration</strong>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Compensates for fluorescent or poor outdoor daylight conditions.</p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{ padding: '0.25rem', borderRadius: '50%', backgroundColor: 'rgba(16,185,129,0.1)', color: 'var(--color-success)' }}>
                    <Check size={16} />
                  </div>
                  <div>
                    <strong>3D Positional Projection</strong>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Draws diagnostic values directly on top of the physical strip in 3D AR space.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CORE FEATURES SECTION */}
      <section id="features" style={{ padding: '6rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '5rem' }}>
          <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.9rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Core Capabilities</span>
          <h2 style={{ fontSize: '2.5rem', marginTop: '0.5rem', marginBottom: '1rem' }}>Clinical Laboratory in a Web PWA</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto' }}>
            Built using modern edge computing, WebXR, and agent workflows to replace costly laboratory delays.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
          <div className="glass-card">
            <div style={{ color: 'var(--accent-primary)', marginBottom: '1.25rem' }}>
              <Scan size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Markerless WebAR Scanner</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Camera marker alignment, color matching, and real-time bounding box tracking using MindAR and Three.js libraries.
            </p>
          </div>

          <div className="glass-card">
            <div style={{ color: 'var(--accent-primary)', marginBottom: '1.25rem' }}>
              <Bot size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Multi-Agent AI Pipeline</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Collaborating AI agents (Diagnosis, Explanation, Report, Recommendation) evaluate indicators to generate patient summaries.
            </p>
          </div>

          <div className="glass-card">
            <div style={{ color: 'var(--accent-primary)', marginBottom: '1.25rem' }}>
              <WifiOff size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>100% Offline Functionality</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Service Worker asset caching and client-side IndexedDB databases allow tests to run in remote locations without internet.
            </p>
          </div>

          <div className="glass-card">
            <div style={{ color: 'var(--accent-primary)', marginBottom: '1.25rem' }}>
              <MapPin size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Nearby Health Locator</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Interactive OpenStreetMap maps showing hospitals and primary health centers (PHC), providing offline route directions.
            </p>
          </div>
        </div>
      </section>

      {/* 4. STATISTICS */}
      <section style={{ padding: '6rem 2rem', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '3rem', textAlign: 'center' }}>
          <div>
            <h3 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--accent-primary)' }}>3.5M+</h3>
            <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Scans Conducted</p>
          </div>
          <div>
            <h3 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-primary)' }}>97.4%</h3>
            <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Diagnostic Accuracy</p>
          </div>
          <div>
            <h3 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--accent-secondary)' }}>0.2s</h3>
            <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Analysis Latency</p>
          </div>
          <div>
            <h3 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-primary)' }}>14k+</h3>
            <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Rural PHCs Reached</p>
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS */}
      <section id="testimonials" style={{ padding: '6rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '5rem' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Trusted by Field Health Workers</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Deploying clinical accuracy in sub-optimal environments.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem' }}>
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <p style={{ fontStyle: 'italic', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              "In our primary health center in Gujarat, getting blood results takes 3 days. With BloodScan AI, we analyze test strips on the spot in 2 seconds. The offline database is a lifesaver in spots with zero connectivity."
            </p>
            <div>
              <strong style={{ display: 'block' }}>Dr. Anjali Desai</strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>PHC Medical Officer, Anand District</span>
            </div>
          </div>

          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <p style={{ fontStyle: 'italic', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              "The voice assistant speaking Hindi helps patients understand their recommendations directly. The Multi-Agent report is highly detailed and allows me to save printable PDFs for their clinical record files instantly."
            </p>
            <div>
              <strong style={{ display: 'block' }}>Suresh Mehta</strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Community Health Worker, Rajasthan</span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ SECTION (Accordion) */}
      <section style={{ padding: '6rem 2rem', backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2.5rem', textAlign: 'center', marginBottom: '4rem' }}>Frequently Asked Questions</h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {faqs.map((faq, index) => (
              <div 
                key={index} 
                className="glass-card" 
                style={{ cursor: 'pointer', padding: '1.25rem 1.75rem', borderRadius: '12px' }}
                onClick={() => setActiveFaq(activeFaq === index ? null : index)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{faq.q}</h4>
                  <span style={{ fontSize: '1.5rem', color: 'var(--accent-primary)', transition: 'transform 0.3s' }}>
                    {activeFaq === index ? '−' : '+'}
                  </span>
                </div>
                {activeFaq === index && (
                  <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6' }} className="animate-fade-in">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CONTACT / FEEDBACK FOOTER */}
      <section style={{ padding: '6rem 2rem', textAlign: 'center' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Deploy BloodScan AI</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem' }}>
            Contact our health systems integration team to request clinical trial access, custom biomarker calibrations, or regional deployments.
          </p>

          <form style={{ display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'left' }} onSubmit={(e) => {
            e.preventDefault();
            confetti({ particleCount: 50, spread: 50 });
            alert("Thank you! Our Clinical Deployment Team will contact you within 24 hours.");
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <input type="text" placeholder="Full Name" required className="input-glass" />
              <input type="email" placeholder="Clinic Email" required className="input-glass" />
            </div>
            <textarea placeholder="Tell us about your healthcare center, location, and diagnostic needs..." rows={4} required className="input-glass" style={{ resize: 'none' }} />
            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'center', padding: '0.8rem 2.5rem' }}>
              Submit Request
            </button>
          </form>
        </div>
      </section>

      <style>{`
        @keyframes scanBeam {
          0% { top: 10%; }
          50% { top: 90%; }
          100% { top: 10%; }
        }
      `}</style>
    </div>
  );
};
