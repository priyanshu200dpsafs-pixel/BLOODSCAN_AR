import React, { useState } from 'react';
import { useNavigation } from '../context/NavigationContext';
import { Activity, ShieldCheck, Mail, Phone, Lock, Key, ArrowRight } from 'lucide-react';

import { supabase } from '../services/supabaseClient';

export const Auth: React.FC = () => {
  const { login } = useNavigation();
  const [authMode, setAuthMode] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleQuickFill = (type: 'admin' | 'clinician') => {
    if (type === 'admin') {
      setEmail('admin@bloodscan.ai');
      setPassword('admin123');
    } else {
      setEmail('clinician@bloodscan.ai');
      setPassword('clinician123');
    }
    setAuthMode('email');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (supabase) {
        // Real Supabase Auth Mode
        if (authMode === 'email') {
          const { data, error: sbError } = await supabase.auth.signInWithPassword({
            email,
            password
          });
          if (sbError) throw sbError;
          if (data.user) {
            const role = email.includes('admin') ? 'admin' : 'user';
            login(
              data.user.email || '', 
              data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'User', 
              role as 'admin' | 'user'
            );
          }
        } else {
          // OTP Mode
          const formattedPhone = phone.startsWith('+') ? phone : '+91' + phone;
          if (formattedPhone.length < 12) {
            setError('Please enter a valid mobile number with country code.');
            setLoading(false);
            return;
          }

          if (!otpSent) {
            const { error: sbError } = await supabase.auth.signInWithOtp({
              phone: formattedPhone
            });
            if (sbError) throw sbError;
            setOtpSent(true);
            setLoading(false);
          } else {
            const { data, error: sbError } = await supabase.auth.verifyOtp({
              phone: formattedPhone,
              token: otpCode,
              type: 'sms'
            });
            if (sbError) throw sbError;
            if (data.user) {
              login(
                data.user.email || `phone-${phone}@bloodscan.ai`, 
                data.user.user_metadata?.full_name || `Clinician (${phone})`, 
                'user'
              );
            }
          }
        }
      } else {
        // Fallback to Mock Mode
        setTimeout(() => {
          setLoading(false);
          if (authMode === 'email') {
            if (email === 'admin@bloodscan.ai' && password === 'admin123') {
              login(email, 'Dr. Sarah Rahman (CTO)', 'admin');
            } else if (email === 'clinician@bloodscan.ai' && password === 'clinician123') {
              login(email, 'Clinician Amit Patel', 'user');
            } else {
              login(email, email.split('@')[0], 'user');
            }
          } else {
            if (phone.length < 10) {
              setError('Please enter a valid 10-digit mobile number.');
              setLoading(false);
              return;
            }
            if (!otpSent) {
              setOtpSent(true);
              setLoading(false);
            } else {
              login(`phone-${phone}@bloodscan.ai`, `Clinician (${phone})`, 'user');
            }
          }
        }, 1200);
      }
    } catch (err) {
      setError((err as Error).message || 'An error occurred during authentication.');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      if (supabase) {
        const { error: sbError } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin
          }
        });
        if (sbError) throw sbError;
      } else {
        setTimeout(() => {
          setLoading(false);
          login('google.user@bloodscan.ai', 'Dr. Vikram Sarabhai', 'user');
        }, 1500);
      }
    } catch (err) {
      setError((err as Error).message || 'An error occurred during Google OAuth.');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1.5rem',
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: 'var(--bg-primary)',
      paddingTop: '90px'
    }}>
      {/* Background glow meshes */}
      <div style={{
        position: 'absolute',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
        top: '10%',
        right: '-10%',
        zIndex: -1
      }} />
      <div style={{
        position: 'absolute',
        width: '500px',
        height: '500px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.08) 0%, transparent 70%)',
        bottom: '-10%',
        left: '-10%',
        zIndex: -1
      }} />

      <div className="glass-card animate-slide-up" style={{
        width: '100%',
        maxWidth: '460px',
        padding: '2.5rem',
        borderRadius: '24px',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--glass-shadow)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.75rem'
      }}>
        {/* Brand header */}
        <div style={{ textAlign: 'center' }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            width: '50px',
            height: '50px',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1rem auto',
            boxShadow: '0 6px 15px var(--accent-glow)'
          }}>
            <Activity size={24} color="#fff" />
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Access Clinician Portal</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Diagnostic services & PWA synchronization hub.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="glass-panel" style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          padding: '0.25rem',
          borderRadius: '12px',
          border: '1px solid var(--border-color)'
        }}>
          <button
            onClick={() => { setAuthMode('email'); setError(''); }}
            style={{
              padding: '0.6rem',
              border: 'none',
              borderRadius: '9px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              transition: 'all var(--transition-fast)',
              backgroundColor: authMode === 'email' ? 'var(--bg-secondary)' : 'transparent',
              color: authMode === 'email' ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            Email Login
          </button>
          <button
            onClick={() => { setAuthMode('otp'); setError(''); }}
            style={{
              padding: '0.6rem',
              border: 'none',
              borderRadius: '9px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              transition: 'all var(--transition-fast)',
              backgroundColor: authMode === 'otp' ? 'var(--bg-secondary)' : 'transparent',
              color: authMode === 'otp' ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            Mobile OTP
          </button>
        </div>

        {error && (
          <div className="glass-card" style={{
            borderColor: 'var(--color-danger)',
            backgroundColor: 'rgba(244, 63, 94, 0.05)',
            color: 'var(--color-danger)',
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            borderRadius: '10px'
          }}>
            {error}
          </div>
        )}

        {/* Main form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {authMode === 'email' ? (
            <>
              {/* Email field */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Clinician Email</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    placeholder="name@bloodscan.ai"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-glass"
                    style={{ paddingLeft: '2.75rem' }}
                  />
                </div>
              </div>

              {/* Password field */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Secret Phrase</label>
                  <a href="#" style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600 }}>Forgot?</a>
                </div>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-glass"
                    style={{ paddingLeft: '2.75rem' }}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Phone field */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Registered Mobile Number</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-glass"
                    style={{ paddingLeft: '2.75rem' }}
                    disabled={otpSent}
                  />
                </div>
              </div>

              {/* OTP Input code field (Conditional) */}
              {otpSent && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }} className="animate-fade-in">
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>6-Digit OTP Code</label>
                  <div style={{ position: 'relative' }}>
                    <Key size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 123456"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="input-glass"
                      style={{ paddingLeft: '2.75rem', letterSpacing: '0.3em', textAlign: 'center' }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', height: '46px', marginTop: '0.5rem' }}
          >
            {loading ? (
              <span className="shimmer-spinner">Verifying credentials...</span>
            ) : (
              <>
                {authMode === 'otp' && !otpSent ? 'Send Secure OTP' : 'Authorize Session'}
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Divider line */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>OR</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
        </div>

        {/* Google Authentication */}
        <button
          className="btn btn-glass"
          onClick={handleGoogleLogin}
          disabled={loading}
          style={{ width: '100%', height: '46px', display: 'flex', gap: '0.75rem', justifyContent: 'center' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
          </svg>
          Single Sign-On with Google
        </button>

        {/* Quick Credentials Block */}
        <div className="glass-panel" style={{
          padding: '1rem',
          borderRadius: '12px',
          border: '1px dashed var(--border-color)',
          fontSize: '0.8rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}>
          <span style={{ fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={14} color="var(--accent-primary)" /> Quick Fill Credentials (Mock)
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button 
              type="button" 
              onClick={() => handleQuickFill('admin')} 
              style={{
                backgroundColor: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border-color)',
                padding: '0.25rem 0.5rem',
                borderRadius: '6px',
                color: 'var(--text-primary)',
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              Doctor Admin
            </button>
            <button 
              type="button" 
              onClick={() => handleQuickFill('clinician')} 
              style={{
                backgroundColor: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border-color)',
                padding: '0.25rem 0.5rem',
                borderRadius: '6px',
                color: 'var(--text-primary)',
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              Field Clinician
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
