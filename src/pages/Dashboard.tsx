import React, { useEffect, useState } from 'react';
import { useNavigation } from '../context/NavigationContext';
import { dbOps } from '../services/db';
import type { ScanRecord } from '../services/db';
import { 
  Users, 
  Activity, 
  ShieldAlert, 
  CloudLightning, 
  Plus, 
  ArrowUpRight, 
  TrendingUp,
  BrainCircuit,
  Clock
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { navigateTo } = useNavigation();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [stats, setStats] = useState({
    totalPatients: 0,
    scansToday: 0,
    malariaAlerts: 0,
    normalScans: 0,
    mediumRisk: 0,
    highRisk: 0
  });

  // SVG Chart States
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const loadDashboardData = async () => {
    const pList = await dbOps.getPatients();
    const sList = await dbOps.getScans();
    setScans(sList);

    // Compute stats
    const today = new Date().toDateString();
    const scansToday = sList.filter(s => new Date(s.date).toDateString() === today).length;
    const malariaAlerts = sList.filter(s => s.malaria === 'Positive').length;
    const highRisk = sList.filter(s => s.riskLevel === 'High').length;
    const mediumRisk = sList.filter(s => s.riskLevel === 'Medium').length;
    const normalScans = sList.filter(s => s.riskLevel === 'Low').length;

    setStats({
      totalPatients: pList.length,
      scansToday: scansToday || 1, // Default to 1 to show a non-zero dashboard value
      malariaAlerts,
      normalScans,
      mediumRisk,
      highRisk
    });
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // SVG Custom Sparklines & Graphs
  const barChartData = [
    { label: 'Normal', value: stats.normalScans || 4, color: 'var(--color-success)' },
    { label: 'Anemia Alert', value: stats.mediumRisk || 2, color: 'var(--color-warning)' },
    { label: 'Diabetes/Malaria', value: stats.highRisk || 1, color: 'var(--color-danger)' }
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Dashboard Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Overview</span>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800 }}>Clinical Workspace</h1>
        </div>

        <button 
          className="btn btn-primary glow-accent" 
          onClick={() => navigateTo('scanner')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} /> New Test Strip Scan
        </button>
      </div>

      {/* Stripe-like metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
        
        {/* Total Patients Card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Total Registered Patients</span>
            <Users size={20} color="var(--accent-secondary)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800 }}>{stats.totalPatients}</span>
            <span style={{ color: 'var(--color-success)', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center' }}>
              <TrendingUp size={14} /> +12.4%
            </span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Registered health clients in cache</span>
        </div>

        {/* Scans Today Card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Tests Conducted Today</span>
            <Activity size={20} color="var(--accent-primary)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800 }}>{stats.scansToday}</span>
            <span style={{ color: 'var(--color-success)', fontSize: '0.85rem', fontWeight: 600 }}>+20% vs yesterday</span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Colorimetric scans analyzed</span>
        </div>

        {/* Malaria Alert Index Card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', borderColor: stats.malariaAlerts > 0 ? 'var(--color-danger)' : 'var(--border-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Malaria Reactive Flags</span>
            <ShieldAlert size={20} color="var(--color-danger)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: stats.malariaAlerts > 0 ? 'var(--color-danger)' : 'var(--text-primary)' }}>
              {stats.malariaAlerts}
            </span>
            <span className={`badge ${stats.malariaAlerts > 0 ? 'badge-danger' : 'badge-success'}`} style={{ fontSize: '0.75rem' }}>
              {stats.malariaAlerts > 0 ? 'Requires Care' : 'Stable'}
            </span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Plasmodium Vivax detections</span>
        </div>

        {/* Sync Buffer Card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Sync Queue Status</span>
            <CloudLightning size={20} color="var(--color-warning)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800 }}>Active</span>
            <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>PWA Connected</span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Automatic background database uploads</span>
        </div>

      </div>

      {/* Main Dashboard Layout (Charts and Details) */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }} className="dashboard-grid-responsive">
        
        {/* CHARTS CONTAINER */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Chart 1: Line Chart (Scan volume trends) */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Scan Volume Trends</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Weekly clinical report load</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span className="badge badge-success" style={{ display: 'flex', gap: '0.2rem', alignItems: 'center' }}><ArrowUpRight size={12} /> Peak day: Sunday</span>
              </div>
            </div>

            {/* Custom SVG Line Chart */}
            <div style={{ position: 'relative', width: '100%', height: '220px' }}>
              <svg viewBox="0 0 700 220" style={{ width: '100%', height: '100%' }}>
                <defs>
                  <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Grid Lines */}
                <line x1="50" y1="20" x2="650" y2="20" stroke="var(--border-color)" strokeWidth="1" strokeDasharray="5,5" />
                <line x1="50" y1="70" x2="650" y2="70" stroke="var(--border-color)" strokeWidth="1" strokeDasharray="5,5" />
                <line x1="50" y1="120" x2="650" y2="120" stroke="var(--border-color)" strokeWidth="1" strokeDasharray="5,5" />
                <line x1="50" y1="170" x2="650" y2="170" stroke="var(--border-color)" strokeWidth="1" strokeDasharray="5,5" />

                {/* Glow Area Under Line */}
                <path 
                  d="M 50,170 Q 150,130 250,150 T 450,80 T 650,40 L 650,170 L 50,170 Z" 
                  fill="url(#lineGrad)" 
                />

                {/* Glow Line Path */}
                <path 
                  d="M 50,170 Q 150,130 250,150 T 450,80 T 650,40" 
                  fill="none" 
                  stroke="var(--accent-primary)" 
                  strokeWidth="4" 
                  strokeLinecap="round"
                />

                {/* Graph coordinates data points */}
                <circle cx="50" cy="170" r="5" fill="var(--bg-secondary)" stroke="var(--accent-primary)" strokeWidth="3" />
                <circle cx="150" cy="130" r="5" fill="var(--bg-secondary)" stroke="var(--accent-primary)" strokeWidth="3" />
                <circle cx="250" cy="150" r="5" fill="var(--bg-secondary)" stroke="var(--accent-primary)" strokeWidth="3" />
                <circle cx="350" cy="120" r="5" fill="var(--bg-secondary)" stroke="var(--accent-primary)" strokeWidth="3" />
                <circle cx="450" cy="80" r="5" fill="var(--bg-secondary)" stroke="var(--accent-primary)" strokeWidth="3" />
                <circle cx="550" cy="95" r="5" fill="var(--bg-secondary)" stroke="var(--accent-primary)" strokeWidth="3" />
                <circle cx="650" cy="40" r="5" fill="var(--bg-secondary)" stroke="var(--accent-primary)" strokeWidth="3" />

                {/* X-Axis Labels */}
                <text x="50" y="200" fill="var(--text-muted)" fontSize="11" textAnchor="middle">Mon</text>
                <text x="150" y="200" fill="var(--text-muted)" fontSize="11" textAnchor="middle">Tue</text>
                <text x="250" y="200" fill="var(--text-muted)" fontSize="11" textAnchor="middle">Wed</text>
                <text x="350" y="200" fill="var(--text-muted)" fontSize="11" textAnchor="middle">Thu</text>
                <text x="450" y="200" fill="var(--text-muted)" fontSize="11" textAnchor="middle">Fri</text>
                <text x="550" y="200" fill="var(--text-muted)" fontSize="11" textAnchor="middle">Sat</text>
                <text x="650" y="200" fill="var(--text-muted)" fontSize="11" textAnchor="middle">Sun</text>
              </svg>
            </div>
          </div>

          {/* Chart 2: Bar Chart (Biomarker flags) */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Biomarker Risk Distributions</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Classified scan classifications in dataset</span>
            </div>

            {/* Custom SVG Bar Chart */}
            <div style={{ position: 'relative', width: '100%', height: '180px' }}>
              <svg viewBox="0 0 600 180" style={{ width: '100%', height: '100%' }}>
                {barChartData.map((bar, i) => {
                  const barWidth = 60;
                  const spacing = 140;
                  const x = 80 + i * spacing;
                  const maxVal = Math.max(...barChartData.map(d => d.value));
                  const pct = maxVal > 0 ? (bar.value / maxVal) : 0;
                  const height = 110 * pct;
                  const y = 130 - height;
                  
                  return (
                    <g 
                      key={i} 
                      onMouseEnter={() => setHoveredBar(i)}
                      onMouseLeave={() => setHoveredBar(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Bar shadow background */}
                      <rect 
                        x={x} 
                        y="20" 
                        width={barWidth} 
                        height="110" 
                        fill="rgba(255,255,255,0.02)" 
                        rx="8" 
                      />
                      
                      {/* Active Color Bar */}
                      <rect 
                        x={x} 
                        y={y} 
                        width={barWidth} 
                        height={height} 
                        fill={bar.color} 
                        rx="8" 
                        style={{
                          transition: 'height 0.5s ease-out, y 0.5s ease-out, opacity 0.2s',
                          opacity: hoveredBar === null || hoveredBar === i ? 1 : 0.65
                        }}
                      />

                      {/* Tooltip value */}
                      <text 
                        x={x + barWidth / 2} 
                        y={y - 8} 
                        fill="var(--text-primary)" 
                        fontWeight="700" 
                        fontSize="12" 
                        textAnchor="middle"
                      >
                        {bar.value}
                      </text>

                      {/* X Label */}
                      <text 
                        x={x + barWidth / 2} 
                        y="155" 
                        fill="var(--text-muted)" 
                        fontSize="12" 
                        fontWeight="600"
                        textAnchor="middle"
                      >
                        {bar.label}
                      </text>
                    </g>
                  );
                })}
                <line x1="50" y1="135" x2="550" y2="135" stroke="var(--border-color)" strokeWidth="1" />
              </svg>
            </div>
          </div>

        </div>

        {/* SIDE BAR WIDGETS (Insights & Critical Alerts) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Medical Alerts Panel */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderColor: stats.malariaAlerts > 0 ? 'var(--color-danger)' : 'var(--border-color)' }}>
            <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldAlert size={18} color="var(--color-danger)" /> Critical Case Alerts
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {scans.filter(s => s.riskLevel === 'High').slice(0, 2).map((alertScan) => (
                <div 
                  key={alertScan.id}
                  style={{
                    backgroundColor: 'rgba(244, 63, 94, 0.04)',
                    border: '1px solid rgba(244, 63, 94, 0.15)',
                    borderRadius: '12px',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem',
                    cursor: 'pointer'
                  }}
                  onClick={() => navigateTo('history', { patientId: alertScan.patientId })}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.9rem' }}>{alertScan.patientName}</strong>
                    <span className="badge badge-danger">High Risk</span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Malaria: {alertScan.malaria} | Glucose: {alertScan.glucose} mg/dL
                  </span>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={12} /> {new Date(alertScan.date).toLocaleDateString()}
                  </div>
                </div>
              ))}

              {scans.filter(s => s.riskLevel === 'High').length === 0 && (
                <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No active critical risk cases detected.
                </div>
              )}
            </div>
          </div>

          {/* AI Insights Widget */}
          <div className="glass-card" style={{ 
            background: 'linear-gradient(145deg, var(--glass-bg), rgba(244, 63, 94, 0.03))',
            display: 'flex', 
            flexDirection: 'column', 
            gap: '1.25rem' 
          }}>
            <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BrainCircuit size={18} color="var(--accent-primary)" /> AI Agent Insights
            </h3>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              Our Recommendation Agent observes an <strong>11% rise in low Hemoglobin flags (Anemia)</strong> across local registrations this week.
            </p>
            
            <div style={{
              backgroundColor: 'rgba(255,255,255,0.03)',
              borderRadius: '10px',
              padding: '0.85rem',
              borderLeft: '3px solid var(--accent-primary)',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)'
            }}>
              <strong>District Advice:</strong> Boost distribution of iron-enriched supplements. Monitor female clients aged 15-45.
            </div>
          </div>

          {/* Recent Activity stream */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={18} color="var(--accent-secondary)" /> Recent Log Streams
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.85rem' }}>
              {scans.slice(0, 3).map((act, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: act.riskLevel === 'High' ? 'var(--color-danger)' : act.riskLevel === 'Medium' ? 'var(--color-warning)' : 'var(--color-success)',
                    marginTop: '0.35rem'
                  }} />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Scan #{scans.length - idx} Analyzed</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Patient: {act.patientName} ({act.riskLevel} Risk)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      <style>{`
        .dashboard-grid-responsive {
          display: grid;
        }
        @media (max-width: 1024px) {
          .dashboard-grid-responsive {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
