import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  MapPin, 
  Navigation, 
  Phone, 
  Search, 
  Globe, 
  Compass, 
  Info, 
  AlertTriangle, 
  Locate, 
  Volume2, 
  VolumeX, 
  Clock, 
  ShieldAlert 
} from 'lucide-react';
import L from 'leaflet';

interface Center {
  id: string;
  name: string;
  type: string;
  lat: number;
  lng: number;
  distance: string;
  phone: string;
  address: string;
  facilities: string[];
  timing: string;
}

// Anand District healthcare centers
const centers: Center[] = [
  {
    id: 'center-1',
    name: 'Anand District Sub-District Hospital',
    type: 'Government Hospital',
    lat: 22.556,
    lng: 72.951,
    distance: '1.2 km',
    phone: '+91 2692 250240',
    address: 'Near Town Hall, Anand, Gujarat 388001',
    facilities: ['24x7 Emergency', 'AI Diagnostic Station', 'Pathology Lab', 'Cardiac ICU Ambulance Class I'],
    timing: 'Open 24 Hours'
  },
  {
    id: 'center-2',
    name: 'Vaghasi Primary Health Center (PHC)',
    type: 'Primary Health Center',
    lat: 22.585,
    lng: 72.924,
    distance: '4.8 km',
    phone: '+91 2692 291301',
    address: 'PHC Campus, Vaghasi Village, Anand, Gujarat',
    facilities: ['Outpatient Care (OPD)', 'BloodScan Screening Point', 'Vaccinations'],
    timing: '9:00 AM - 5:00 PM'
  },
  {
    id: 'center-3',
    name: 'Charutar Arogya Mandal Clinic',
    type: 'Charitable Clinic',
    lat: 22.541,
    lng: 72.968,
    distance: '2.5 km',
    phone: '+91 2692 228411',
    address: 'Station Road, Anand, Gujarat 388001',
    facilities: ['General Diagnostics', 'Consultation', 'Pharmacy'],
    timing: '8:00 AM - 8:00 PM'
  }
];

export const NearbyCenters: React.FC = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapInstance = useRef<L.Map | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCenter, setSelectedCenter] = useState<Center | null>(null);
  const [mapInitialized, setMapInitialized] = useState(false);
  
  // Geolocation States
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'requesting' | 'granted' | 'failed'>('idle');
  const [locationError, setLocationError] = useState('');
  
  // Ambulance Dispatch States
  const [dispatchActive, setDispatchActive] = useState(false);
  const [dispatchPhase, setDispatchPhase] = useState<'idle' | 'calculating' | 'transit' | 'arrived'>('idle');
  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);
  const [currentRouteIndex, setCurrentRouteIndex] = useState(0);
  const [etaSeconds, setEtaSeconds] = useState(120);
  const [distanceRemaining, setDistanceRemaining] = useState(1500); // meters
  const [dispatchLogs, setDispatchLogs] = useState<{ time: string; text: string; type: 'info' | 'warn' | 'success' }[]>([]);
  
  // Audio state
  const [sirenMuted, setSirenMuted] = useState(false);
  
  // Refs for tracking elements on map
  const userMarkerRef = useRef<L.Marker | null>(null);
  const ambulanceMarkerRef = useRef<L.Marker | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const centersMarkersRef = useRef<L.Marker[]>([]);
  
  // Audio synth refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const modulatorRef = useRef<OscillatorNode | null>(null);

  // Active view tab: 'centers' or 'emergency'
  const [activeTab, setActiveTab] = useState<'centers' | 'emergency'>('centers');

  // Audio Siren Synthesizer
  const stopSiren = useCallback(() => {
    try {
      oscillatorRef.current?.stop();
      modulatorRef.current?.stop();
      audioContextRef.current?.close();
    } catch {
      // Ignore audio context closing errors safely
    }
    oscillatorRef.current = null;
    modulatorRef.current = null;
    audioContextRef.current = null;
  }, []);

  const startSiren = useCallback(() => {
    if (sirenMuted) return;
    try {
      stopSiren();
      const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.value = 600; // Base frequency
      
      // Siren modulator (swings frequency back and forth)
      const modulatorOsc = ctx.createOscillator();
      const modulatorGain = ctx.createGain();
      modulatorOsc.frequency.value = 2.0; // 2Hz oscillation
      modulatorGain.gain.value = 150; // swings between 450Hz and 750Hz
      
      modulatorOsc.connect(modulatorGain);
      modulatorGain.connect(osc.frequency);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      gainNode.gain.setValueAtTime(0.05, ctx.currentTime); // keep volume low/comfortable
      
      modulatorOsc.start();
      osc.start();
      
      audioContextRef.current = ctx;
      oscillatorRef.current = osc;
      modulatorRef.current = modulatorOsc;
    } catch (e) {
      console.warn("Failed to generate Web Audio siren:", e);
    }
  }, [sirenMuted, stopSiren]);

  // 1. Map Initialization
  useEffect(() => {
    // Inject Leaflet Stylesheet
    if (!document.getElementById('leaflet-css-link')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css-link';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    if (mapRef.current && !leafletMapInstance.current) {
      setTimeout(() => {
        try {
          const map = L.map(mapRef.current!).setView([22.556, 72.951], 13);
          leafletMapInstance.current = map;

          // OSM tile layer
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
          }).addTo(map);

          // Add Static Centers Markers
          centers.forEach((c) => {
            const hIcon = L.divIcon({
              html: `<div style="background-color: var(--accent-primary); color: white; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; font-size: 14px; border: 2px solid white; box-shadow: 0 2px 10px rgba(0,0,0,0.3); font-weight: bold;">🏥</div>`,
              className: 'custom-hospital-marker',
              iconSize: [28, 28],
              iconAnchor: [14, 14]
            });

            const marker = L.marker([c.lat, c.lng], { icon: hIcon }).addTo(map);
            marker.bindPopup(`
              <div style="font-family: var(--font-body); padding: 0.25rem; color: #1e293b;">
                <strong style="display:block; font-size: 0.9rem; color: #0f172a; margin-bottom: 2px;">${c.name}</strong>
                <span style="font-size: 0.75rem; color: var(--accent-primary); font-weight: 600;">${c.type}</span>
              </div>
            `);
            marker.on('click', () => {
              setSelectedCenter(c);
              setActiveTab('centers');
            });
            centersMarkersRef.current.push(marker);
          });

          setMapInitialized(true);
        } catch (e) {
          console.warn('Leaflet map rendering failed, falling back to mock map:', e);
          setMapInitialized(false);
        }
      }, 500);
    }

    return () => {
      stopSiren();
      if (leafletMapInstance.current) {
        leafletMapInstance.current.remove();
        leafletMapInstance.current = null;
      }
    };
  }, [stopSiren]);

  useEffect(() => {
    if (dispatchActive && dispatchPhase === 'transit' && !sirenMuted) {
      startSiren();
    } else {
      stopSiren();
    }
  }, [dispatchActive, dispatchPhase, sirenMuted, startSiren, stopSiren]);

  // 3. User Geolocation Handling
  const requestLocation = () => {
    setLocationStatus('requesting');
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationStatus('failed');
      setLocationError('Geolocation is not supported by your browser.');
      // Fallback Anand coordinates
      setupUserLocation(22.562, 72.960);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationStatus('granted');
        setupUserLocation(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.warn('Geolocation access denied, falling back to mock coordinate:', error);
        setLocationStatus('failed');
        setLocationError('Location access denied. Using mock location for Anand district.');
        setupUserLocation(22.562, 72.960);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const setupUserLocation = (lat: number, lng: number) => {
    setUserCoords({ lat, lng });

    if (leafletMapInstance.current) {
      const map = leafletMapInstance.current;
      map.setView([lat, lng], 14);

      // Remove previous marker
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
      }

      // Add user location marker with pulsing glow
      const userIcon = L.divIcon({
        html: `<div class="pulse-user-dot" style="background-color: var(--accent-secondary); width: 18px; height: 18px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px var(--accent-secondary);"></div>`,
        className: 'user-marker',
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      });

      const marker = L.marker([lat, lng], { icon: userIcon }).addTo(map);
      marker.bindPopup(`<strong style="font-family: var(--font-body); font-size: 0.85rem; color:#1e293b;">Your Location</strong>`).openPopup();
      userMarkerRef.current = marker;
    }
  };

  // 4. Ambulance Dispatch Simulation Logic
  const handleDispatchAmbulance = () => {
    if (!userCoords) {
      alert("Please enable location access first to calculate ambulance routing.");
      return;
    }

    // Set active tab
    setActiveTab('emergency');
    setDispatchActive(true);
    setDispatchPhase('calculating');
    setDispatchLogs([
      { time: new Date().toLocaleTimeString(), text: '🚨 Emergency alert triggered. Relaying coordinates...', type: 'warn' }
    ]);

    // Phase 1: Route Calculation
    setTimeout(() => {
      const hospital = centers[0]; // Anand District Sub-District Hospital
      setDispatchLogs(prev => [
        ...prev,
        { time: new Date().toLocaleTimeString(), text: `🚑 Ambulance Unit #309 assigned from ${hospital.name}.`, type: 'info' },
        { time: new Date().toLocaleTimeString(), text: '🚦 Optimizing route with smart city signal override.', type: 'info' }
      ]);

      // Generate road-following curve points from Hospital to User
      const N = 40;
      const points: [number, number][] = [];
      const startLat = hospital.lat;
      const startLng = hospital.lng;
      const endLat = userCoords.lat;
      const endLng = userCoords.lng;

      for (let i = 0; i <= N; i++) {
        const ratio = i / N;
        // Add curve offset to mimic street turns
        const curveOffset = Math.sin(ratio * Math.PI) * 0.003;
        const ptLat = startLat + (endLat - startLat) * ratio + curveOffset;
        const ptLng = startLng + (endLng - startLng) * ratio + Math.cos(ratio * Math.PI) * 0.0015;
        points.push([ptLat, ptLng]);
      }

      setRoutePoints(points);
      setDispatchPhase('transit');
      setCurrentRouteIndex(0);
      setEtaSeconds(120);
      setDistanceRemaining(1650);

      // Plot route line on map
      if (leafletMapInstance.current) {
        const map = leafletMapInstance.current;
        if (routePolylineRef.current) {
          routePolylineRef.current.remove();
        }

        const polyline = L.polyline(points, {
          color: 'var(--accent-primary)',
          weight: 4,
          opacity: 0.85,
          dashArray: '5, 8'
        }).addTo(map);

        routePolylineRef.current = polyline;

        // Auto-fit map viewport to show entire emergency route
        map.fitBounds(polyline.getBounds(), { padding: [50, 50] });

        // Add ambulance moving marker
        if (ambulanceMarkerRef.current) {
          ambulanceMarkerRef.current.remove();
        }

        const ambIcon = L.divIcon({
          html: `<div style="background-color: var(--accent-primary); width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; border: 2px solid white; box-shadow: 0 0 15px var(--accent-primary); animation: pulseGlow 1.5s infinite;">🚑</div>`,
          className: 'ambulance-marker',
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        });

        const ambMarker = L.marker([startLat, startLng], { icon: ambIcon }).addTo(map);
        ambulanceMarkerRef.current = ambMarker;
      }
    }, 1800);
  };

  // 5. Active Transit Loop
  useEffect(() => {
    if (dispatchPhase !== 'transit' || routePoints.length === 0 || currentRouteIndex >= routePoints.length) {
      if (dispatchPhase === 'transit' && currentRouteIndex >= routePoints.length) {
        setDispatchPhase('arrived');
        stopSiren();
        setDispatchLogs(prev => [
          ...prev,
          { time: new Date().toLocaleTimeString(), text: '✅ Ambulance arrived at your coordinates.', type: 'success' }
        ]);
      }
      return;
    }

    const interval = setInterval(() => {
      const nextIdx = currentRouteIndex + 1;
      if (nextIdx < routePoints.length) {
        setCurrentRouteIndex(nextIdx);
        const [nextLat, nextLng] = routePoints[nextIdx];

        // Update marker coordinates
        if (ambulanceMarkerRef.current) {
          ambulanceMarkerRef.current.setLatLng([nextLat, nextLng]);
        }

        // Live stats decrement
        const progress = nextIdx / routePoints.length;
        setEtaSeconds(Math.max(0, Math.floor(120 * (1 - progress))));
        setDistanceRemaining(Math.max(0, Math.floor(1650 * (1 - progress))));

        // Intermittent logs
        if (nextIdx === 10) {
          setDispatchLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), text: '🚦 Siren override activated. Passing Main Crossroads.', type: 'info' }]);
        } else if (nextIdx === 22) {
          setDispatchLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), text: '⚠️ Heavy traffic cleared. Proceeding at high speed.', type: 'info' }]);
        } else if (nextIdx === 32) {
          setDispatchLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), text: '📍 Approaching destination street. Be prepared to board.', type: 'warn' }]);
        }
      } else {
        setCurrentRouteIndex(routePoints.length);
      }
    }, 900);

    return () => clearInterval(interval);
  }, [dispatchPhase, currentRouteIndex, routePoints, stopSiren]);

  const handleResetDispatch = () => {
    stopSiren();
    setDispatchActive(false);
    setDispatchPhase('idle');
    setRoutePoints([]);
    setCurrentRouteIndex(0);
    if (routePolylineRef.current) {
      routePolylineRef.current.remove();
      routePolylineRef.current = null;
    }
    if (ambulanceMarkerRef.current) {
      ambulanceMarkerRef.current.remove();
      ambulanceMarkerRef.current = null;
    }
    setDispatchLogs([]);
    setActiveTab('centers');
    
    // Zoom back to default
    if (leafletMapInstance.current && userCoords) {
      leafletMapInstance.current.setView([userCoords.lat, userCoords.lng], 14);
    }
  };

  const handleSelectCenter = (center: Center) => {
    setSelectedCenter(center);
    setActiveTab('centers');
    if (leafletMapInstance.current) {
      leafletMapInstance.current.setView([center.lat, center.lng], 15);
    }
  };

  const filteredCenters = centers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Emergency Services</span>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Emergency Routing & Clinical Maps</h1>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button 
            className={`btn ${locationStatus === 'granted' ? 'btn-glass' : 'btn-secondary'}`}
            onClick={requestLocation}
            style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', height: '44px' }}
          >
            <Locate size={16} className={locationStatus === 'requesting' ? 'animate-pulse' : ''} />
            {locationStatus === 'granted' ? 'Location Connected' : 'Sync Current Location'}
          </button>

          <button 
            className="btn btn-primary"
            onClick={handleDispatchAmbulance}
            style={{ 
              display: 'flex', 
              gap: '0.5rem', 
              alignItems: 'center', 
              backgroundColor: 'var(--accent-primary)',
              boxShadow: '0 4px 20px rgba(244, 63, 94, 0.4)',
              height: '44px'
            }}
          >
            <AlertTriangle size={16} /> Emergency Ambulance Dispatch
          </button>
        </div>
      </div>

      {locationStatus === 'failed' && locationError && (
        <div className="glass-card animate-slide-up" style={{ padding: '0.75rem 1.25rem', borderColor: 'var(--color-danger)', backgroundColor: 'rgba(244, 63, 94, 0.05)', display: 'flex', gap: '0.5rem', alignItems: 'center', borderRadius: '12px' }}>
          <AlertTriangle size={16} color="var(--color-danger)" />
          <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>{locationError}</span>
        </div>
      )}

      {/* Main Layout Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.7fr 1.3fr', gap: '2.5rem' }} className="maps-layout-responsive">
        
        {/* Left column: Leaflet Map Atlas */}
        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: '450px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Compass className={dispatchPhase === 'transit' ? 'animate-spin' : ''} size={18} color="var(--accent-primary)" /> 
              Real-time Area Atlas Navigation
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {dispatchPhase === 'transit' && (
                <button 
                  onClick={() => setSirenMuted(!sirenMuted)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.25rem'
                  }}
                  title={sirenMuted ? "Unmute Emergency Audio" : "Mute Emergency Audio"}
                >
                  {sirenMuted ? <VolumeX size={18} /> : <Volume2 size={18} color="var(--accent-primary)" className="animate-pulse" />}
                </button>
              )}
              <div className="badge badge-success">Offline Tile Fallback Active</div>
            </div>
          </div>

          {/* Leaflet map frame container */}
          <div 
            ref={mapRef} 
            id="leaflet-map"
            style={{
              flex: 1,
              width: '100%',
              minHeight: '400px',
              backgroundColor: 'var(--bg-tertiary)',
              borderRadius: '16px',
              border: '1px solid var(--border-color)',
              position: 'relative',
              zIndex: 10
            }}
          >
            {!mapInitialized && (
              <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                textAlign: 'center',
                zIndex: 20,
                backgroundColor: 'rgba(10, 14, 23, 0.9)'
              }}>
                <MapPin size={40} color="var(--accent-primary)" className="animate-float" style={{ marginBottom: '1rem' }} />
                <strong>Loading OpenStreetMap Engine...</strong>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '400px', marginTop: '0.5rem' }}>
                  Setting up navigation routing layers, patient coordinate pins, and emergency ambulance dispatch simulation.
                </p>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <Info size={16} color="var(--accent-secondary)" style={{ flexShrink: 0 }} />
            <span>
              Real-time ambulance dispatch traces route from nearest medical facility to your GPS location (simulated or real).
            </span>
          </div>
        </div>

        {/* Right column: Action Tabs & Stream Consoles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Tab selectors */}
          <div style={{
            display: 'flex',
            backgroundColor: 'var(--bg-tertiary)',
            padding: '0.35rem',
            borderRadius: '12px',
            border: '1px solid var(--border-color)'
          }}>
            <button
              onClick={() => setActiveTab('centers')}
              style={{
                flex: 1,
                padding: '0.6rem',
                border: 'none',
                borderRadius: '9px',
                backgroundColor: activeTab === 'centers' ? 'var(--bg-secondary)' : 'transparent',
                color: activeTab === 'centers' ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)'
              }}
            >
              Nearby Clinics
            </button>
            <button
              onClick={() => setActiveTab('emergency')}
              style={{
                flex: 1,
                padding: '0.6rem',
                border: 'none',
                borderRadius: '9px',
                backgroundColor: activeTab === 'emergency' ? 'var(--bg-secondary)' : 'transparent',
                color: activeTab === 'emergency' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)'
              }}
            >
              Emergency Transit {dispatchActive && <span className="animate-glow-pulse" style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-primary)', marginLeft: '6px' }}></span>}
            </button>
          </div>

          {/* TAB CONTENT: Clinics & Search */}
          {activeTab === 'centers' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} className="animate-fade-in">
              {/* Search Clinics */}
              <div className="glass-card" style={{ padding: '1.25rem' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input 
                    type="text" 
                    placeholder="Search hospitals or clinic points..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input-glass"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              {/* Clinic Stream List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '250px', overflowY: 'auto' }}>
                {filteredCenters.map((c) => {
                  const isSelected = selectedCenter?.id === c.id;
                  return (
                    <div 
                      key={c.id}
                      onClick={() => handleSelectCenter(c)}
                      className="glass-panel"
                      style={{
                        padding: '1rem 1.25rem',
                        borderRadius: '14px',
                        cursor: 'pointer',
                        transition: 'all var(--transition-fast)',
                        backgroundColor: isSelected ? 'var(--accent-glow)' : 'transparent',
                        borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-color)',
                        borderLeft: isSelected ? '4px solid var(--accent-primary)' : '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <strong style={{ fontSize: '0.95rem' }}>{c.name}</strong>
                        <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>{c.distance}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600 }}>{c.type}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{c.address}</span>
                    </div>
                  );
                })}
              </div>

              {/* Selected Clinic Contacts panel */}
              {selectedCenter && (
                <div className="glass-card animate-slide-up" style={{ borderColor: 'var(--accent-secondary)' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Center Contact & Services</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <Phone size={14} color="var(--accent-secondary)" />
                      <strong>Emergency Direct Line:</strong> {selectedCenter.phone}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <Globe size={14} color="var(--accent-secondary)" />
                      <strong>Timings:</strong> {selectedCenter.timing}
                    </div>
                    
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', marginBottom: '0.35rem' }}>Available Facilities</span>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {selectedCenter.facilities.map((fac: string, idx: number) => (
                          <span key={idx} className="badge" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                            {fac}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: EMERGENCY TRANSIT PANEL */}
          {activeTab === 'emergency' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} className="animate-fade-in">
              {!dispatchActive ? (
                <div className="glass-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
                  <ShieldAlert size={40} color="var(--accent-primary)" style={{ margin: '0 auto 1rem', display: 'block' }} className="animate-float" />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>No Active Emergency Dispatch</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                    Click the emergency button at the top to dispatch an ICU ambulance unit. Your GPS coordinates will be tracked live.
                  </p>
                  <button 
                    className="btn btn-primary animate-pulse" 
                    onClick={handleDispatchAmbulance}
                    style={{ width: '100%', backgroundColor: 'var(--accent-primary)' }}
                  >
                    Initiate ICU Ambulance Dispatch
                  </button>
                </div>
              ) : (
                <div className="glass-card animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderColor: 'var(--accent-primary)' }}>
                  
                  {/* Transit Status Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase', display: 'block' }}>Emergency Unit #309</span>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                        {dispatchPhase === 'calculating' ? 'Calculating Routing...' : dispatchPhase === 'transit' ? 'Ambulance In Transit' : 'Unit Arrived'}
                      </h3>
                    </div>
                    <span className={`badge ${dispatchPhase === 'arrived' ? 'badge-success' : 'badge-danger animate-pulse'}`}>
                      {dispatchPhase.toUpperCase()}
                    </span>
                  </div>

                  {/* Countdown Dashboard */}
                  {dispatchPhase !== 'calculating' && (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '1rem',
                      padding: '1rem',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-color)'
                    }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Clock size={12} /> ETA Countdown
                        </span>
                        <strong style={{ fontSize: '1.4rem', color: 'var(--accent-primary)' }}>
                          {Math.floor(etaSeconds / 60)}m {etaSeconds % 60}s
                        </strong>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Navigation size={12} /> Distance Left
                        </span>
                        <strong style={{ fontSize: '1.4rem', color: 'var(--text-secondary)' }}>
                          {distanceRemaining} meters
                        </strong>
                      </div>
                    </div>
                  )}

                  {/* Driver / Vehicle Card */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--accent-glow)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px'
                    }}>
                      🩺
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ fontSize: '0.9rem', display: 'block' }}>Dr. Amit Trivedi (ICU Unit)</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Plate: GJ-23-AM-2026</span>
                    </div>
                    <a href="tel:+912692250240" className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '50%' }}>
                      <Phone size={14} />
                    </a>
                  </div>

                  {/* Real-time Dispatch Event Timeline */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Transit Event Log</span>
                    
                    <div style={{
                      maxHeight: '120px',
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                      fontFamily: 'monospace',
                      fontSize: '0.75rem'
                    }} className="custom-scroll">
                      {dispatchLogs.map((log, i) => (
                        <div key={i} style={{ display: 'flex', gap: '0.5rem', color: log.type === 'warn' ? 'var(--color-danger)' : log.type === 'success' ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>[{log.time}]</span>
                          <span>{log.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Reset/Cancel Emergency button */}
                  <button 
                    onClick={handleResetDispatch}
                    className="btn btn-secondary"
                    style={{ width: '100%', borderColor: 'var(--border-color)' }}
                  >
                    Clear Emergency & Return
                  </button>

                </div>
              )}
            </div>
          )}

        </div>

      </div>

      <style>{`
        .pulse-user-dot {
          animation: userPulse 2s infinite;
        }
        @keyframes userPulse {
          0% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(99, 102, 241, 0); }
          100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0); }
        }
        .maps-layout-responsive {
          display: grid;
        }
        @media (max-width: 1024px) {
          .maps-layout-responsive {
            grid-template-columns: 1fr !important;
          }
        }
        .custom-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scroll::-webkit-scrollbar-thumb {
          background-color: var(--border-color);
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
};
