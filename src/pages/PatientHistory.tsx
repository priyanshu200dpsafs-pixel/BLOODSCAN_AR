import React, { useEffect, useState } from 'react';
import { useNavigation } from '../context/NavigationContext';
import { dbOps } from '../services/db';
import type { Patient, ScanRecord } from '../services/db';
import { MedicalReport } from '../components/MedicalReport';
import { 
  History, 
  UserPlus, 
  Calendar, 
  Droplet, 
  Phone, 
  Search
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const PatientHistory: React.FC = () => {
  const { currentParams } = useNavigation();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientScans, setPatientScans] = useState<ScanRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Register Form States
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [phone, setPhone] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Selected Report Modal
  const [activeReportScan, setActiveReportScan] = useState<ScanRecord | null>(null);

  const handleSelectPatient = async (patient: Patient) => {
    setSelectedPatient(patient);
    const scans = await dbOps.getScansForPatient(patient.id);
    // Sort descending by date
    const sorted = scans.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setPatientScans(sorted);
  };

  async function loadPatients() {
    const list = await dbOps.getPatients();
    setPatients(list);

    // Handle deep navigation from other pages (e.g. Dashboard)
    if (currentParams?.patientId) {
      const p = list.find(item => item.id === currentParams.patientId);
      if (p) handleSelectPatient(p);
    } else if (list.length > 0 && !selectedPatient) {
      handleSelectPatient(list[0]);
    }
  }

  useEffect(() => {
    loadPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddPatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !age || !phone) return;

    const newPatient: Patient = {
      id: `pat-${Date.now()}`,
      name,
      age: parseInt(age),
      gender,
      bloodGroup,
      phone,
      createdAt: new Date().toISOString()
    };

    // Save to IndexedDB
    await dbOps.addPatient(newPatient);

    // Celebrate and reset form
    confetti({ particleCount: 60, spread: 40 });
    setName('');
    setAge('');
    setPhone('');
    setShowAddForm(false);
    
    // Reload lists and select this patient
    const list = await dbOps.getPatients();
    setPatients(list);
    handleSelectPatient(newPatient);
  };

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.phone.includes(searchQuery)
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Records</span>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800 }}>Patient Core & History</h1>
        </div>

        <button 
          className="btn btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
          style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
        >
          <UserPlus size={18} /> Register New Patient
        </button>
      </div>

      {/* Register Form Box (Collapsible) */}
      {showAddForm && (
        <div className="glass-card animate-slide-up" style={{ padding: '2rem', border: '1px dashed var(--accent-primary)' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Client Patient Registration Form</h3>
          
          <form onSubmit={handleAddPatientSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Full Name</label>
              <input type="text" placeholder="Rajesh Sharma" required value={name} onChange={(e) => setName(e.target.value)} className="input-glass" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Age (Years)</label>
              <input type="number" placeholder="45" required value={age} onChange={(e) => setAge(e.target.value)} className="input-glass" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Gender</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)} className="input-glass" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Blood Group</label>
              <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="input-glass" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Mobile Number</label>
              <input type="tel" placeholder="+91 98765 43210" required value={phone} onChange={(e) => setPhone(e.target.value)} className="input-glass" />
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', height: '44px' }}>
                Save Client Record
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main split viewport layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }} className="history-split-responsive">
        
        {/* Left Side: Patient Search & List selector */}
        <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', height: 'fit-content' }}>
          
          {/* Search bar */}
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search clients..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-glass"
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>

          {/* Patient Items list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '420px', overflowY: 'auto' }}>
            {filteredPatients.map((p) => {
              const isSelected = selectedPatient?.id === p.id;
              return (
                <div 
                  key={p.id}
                  onClick={() => handleSelectPatient(p)}
                  className="glass-panel"
                  style={{
                    padding: '1rem',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)',
                    backgroundColor: isSelected ? 'var(--accent-glow)' : 'transparent',
                    borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-color)',
                    borderLeft: isSelected ? '4px solid var(--accent-primary)' : '1px solid var(--border-color)'
                  }}
                >
                  <strong style={{ display: 'block', fontSize: '0.95rem', color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                    {p.name}
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Age: {p.age}y | Blood Group: {p.bloodGroup}
                  </span>
                </div>
              );
            })}

            {filteredPatients.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No clients match your criteria.
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Selected Patient Timeline & Metric Vitals */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {selectedPatient ? (
            <>
              {/* Vitals Summary Info Box */}
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{selectedPatient.name}</h2>
                  <span className="badge badge-success" style={{ padding: '0.3rem 0.8rem' }}>Client Registry Profile</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Phone Contact</span>
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginTop: '0.2rem', fontSize: '0.9rem', fontWeight: 600 }}>
                      <Phone size={14} color="var(--accent-secondary)" /> {selectedPatient.phone}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Age & Gender</span>
                    <div style={{ marginTop: '0.2rem', fontSize: '0.9rem', fontWeight: 600 }}>
                      {selectedPatient.age} Years Old / {selectedPatient.gender}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Blood Group Type</span>
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginTop: '0.2rem', fontSize: '0.9rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                      <Droplet size={14} fill="currentColor" /> {selectedPatient.bloodGroup}
                    </div>
                  </div>
                </div>

                {/* Vitals Trends sparklines (Only if patient has scans) */}
                {patientScans.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '0.75rem' }}>Hemoglobin Trend Profile</span>
                    
                    {/* SVG Sparkline */}
                    <div style={{ height: '70px', width: '100%', backgroundColor: 'rgba(255,255,255,0.01)', borderRadius: '8px', overflow: 'hidden' }}>
                      <svg viewBox="0 0 500 70" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                        <defs>
                          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Area */}
                        <path 
                          d={`M 10,60 Q 200,${patientScans.length > 1 ? 40 : 35} 490,${patientScans[0]?.hemoglobin < 12 ? 55 : 30} L 490,70 L 10,70 Z`} 
                          fill="url(#sparkGrad)" 
                        />
                        {/* Line path */}
                        <path 
                          d={`M 10,60 Q 200,${patientScans.length > 1 ? 40 : 35} 490,${patientScans[0]?.hemoglobin < 12 ? 55 : 30}`} 
                          fill="none" 
                          stroke="var(--accent-primary)" 
                          strokeWidth="2.5" 
                        />
                        {/* Reference lines */}
                        <line x1="0" y1="35" x2="500" y2="35" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="3,3" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>

              {/* Patient Scan History Timeline */}
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <h3 style={{ fontSize: '1.25rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <History size={18} color="var(--accent-primary)" /> Diagnostic Scan History
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'relative', paddingLeft: '1.5rem' }}>
                  {/* Timeline central bar */}
                  <div style={{
                    position: 'absolute',
                    left: '5px',
                    top: '8px',
                    bottom: '8px',
                    width: '2px',
                    backgroundColor: 'var(--border-color)'
                  }} />

                  {patientScans.map((scan) => (
                    <div 
                      key={scan.id} 
                      style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
                      className="animate-slide-up"
                    >
                      {/* Timeline Dot tracker */}
                      <div style={{
                        position: 'absolute',
                        left: '-20px',
                        top: '5px',
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: scan.riskLevel === 'High' ? 'var(--color-danger)' : scan.riskLevel === 'Medium' ? 'var(--color-warning)' : 'var(--color-success)',
                        border: '3px solid var(--bg-primary)',
                        boxShadow: 'var(--card-shadow)'
                      }} />

                      {/* Timeline record content */}
                      <div className="glass-panel" style={{
                        padding: '1.25rem',
                        borderRadius: '12px',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: '1rem'
                      }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Calendar size={12} /> {new Date(scan.date).toLocaleDateString()}
                            </span>
                            <span className={`badge ${scan.riskLevel === 'High' ? 'badge-danger' : scan.riskLevel === 'Medium' ? 'badge-warning' : 'badge-success'}`} style={{ scale: '0.85', transformOrigin: 'left' }}>
                              {scan.riskLevel} Risk
                            </span>
                          </div>

                          <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                            Hb: <strong>{scan.hemoglobin} g/dL</strong> | Sugar: <strong>{scan.glucose} mg/dL</strong> | Malaria: <strong>{scan.malaria}</strong>
                          </div>
                        </div>

                        {/* Report button */}
                        <button 
                          className="btn btn-secondary"
                          onClick={() => setActiveReportScan(scan)}
                          style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                        >
                          Show Report file
                        </button>
                      </div>

                    </div>
                  ))}

                  {patientScans.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      No diagnostic scans found for this patient yet. Use the scanner to register a scan.
                    </div>
                  )}

                </div>
              </div>
            </>
          ) : (
            <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Select a client patient from the registry index list.
            </div>
          )}

        </div>

      </div>

      {/* Render overlay medical report sheet */}
      {activeReportScan && selectedPatient && (
        <MedicalReport 
          scan={activeReportScan} 
          patient={selectedPatient} 
          onClose={() => setActiveReportScan(null)} 
        />
      )}

      <style>{`
        .history-split-responsive {
          display: grid;
        }
        @media (max-width: 1024px) {
          .history-split-responsive {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
