import React, { useEffect, useRef, useState } from 'react';
import { dbOps } from '../services/db';
import type { ChatMessage } from '../services/db';
import { Bot, User, Send, Mic, MicOff, Volume2, VolumeX, Trash2 } from 'lucide-react';
import { sanitizeMarkdownForTTS } from '../utils/markdownSanitizer';


export const Assistant: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi' | 'gu'>('en');
  
  // Voice Synthesis/Recognition States
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [typing, setTyping] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('');

  const messageEndRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const loadChatHistory = async () => {
    const list = await dbOps.getChatMessages();
    if (list.length === 0) {
      // Seed welcome message
      const welcome: ChatMessage = {
        id: 'msg-welcome',
        sender: 'assistant',
        text: 'Hello! I am your AI Health Assistant. I can help explain your diagnostic test scans, provide nutritional diet guides, or answer medical questions. Speak to me in English, Hindi, or Gujarati.',
        timestamp: new Date().toISOString(),
        language: 'en'
      };
      await dbOps.addChatMessage(welcome);
      setMessages([welcome]);
    } else {
      setMessages(list);
    }
  };

  const initSpeechRecognition = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      
      rec.onstart = () => setIsListening(true);
      rec.onend = () => setIsListening(false);
      rec.onerror = (e: Event) => {
        console.warn('Speech recognition error:', e);
        setIsListening(false);
      };
      
      rec.onresult = (event: { results: { 0: { 0: { transcript: string } } } }) => {
        const text = event.results[0][0].transcript;
        setInputText(text);
      };
      
      recognitionRef.current = rec;
    }
  };

  useEffect(() => {
    loadChatHistory();
    initSpeechRecognition();

    const updateVoices = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        const list = window.speechSynthesis.getVoices();
        setVoices(list);
        
        // Find default premium voice
        const prem = list.find(v => v.name.includes('Siri') || v.name.includes('Google') || v.name.includes('Samantha') || v.lang.startsWith('en'));
        if (prem) {
          setSelectedVoiceName(prem.name);
        } else if (list.length > 0) {
          setSelectedVoiceName(list[0].name);
        }
      }
    };

    updateVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    // Scroll chat stream to bottom when message arrives
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  // loadChatHistory is declared above, before useEffect

  // initSpeechRecognition is declared above, before useEffect

  const handleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert("Voice speech recognition is not supported in this browser. Please type your query.");
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      
      // Set language code for speech engine
      recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-US';
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.warn(e);
      }
    }
  };

  // Text-to-Speech synthesis
  const speakText = (text: string) => {
    if (!speechEnabled) return;
    window.speechSynthesis.cancel();

    const cleanText = sanitizeMarkdownForTTS(text);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Choose appropriate local voice rate
    if (language === 'hi') {
      utterance.lang = 'hi-IN';
    } else if (language === 'gu') {
      utterance.lang = 'gu-IN';
    } else {
      utterance.lang = 'en-US';
    }

    let preferredVoice = voices.find(v => v.name === selectedVoiceName);
    
    if (!preferredVoice) {
      if (language === 'en') {
        preferredVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Siri') || v.name.includes('Samantha') || v.name.includes('Daniel'));
      } else if (language === 'hi') {
        preferredVoice = voices.find(v => v.name.includes('Lekha') || v.lang.startsWith('hi') || v.name.includes('Google'));
      } else if (language === 'gu') {
        preferredVoice = voices.find(v => v.lang.startsWith('gu') || v.name.includes('Google'));
      }
    }
    
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    // Adjust rate and pitch slightly to sound more human-like
    utterance.rate = 1.05; 
    utterance.pitch = 1.0; 

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsgText = inputText.trim();
    setInputText('');

    // Save user message
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: userMsgText,
      timestamp: new Date().toISOString(),
      language
    };

    await dbOps.addChatMessage(userMsg);
    setMessages(prev => [...prev, userMsg]);
    setTyping(true);

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';

    if (apiKey) {
      try {
        // Construct medical system instruction context
        const promptSystem = `You are BloodScan AI Assistant, a highly empathetic and professional medical assistant. 
Answer in a patient-friendly layperson manner, but keep it scientifically accurate.
The user is talking to you in ${language === 'hi' ? 'Hindi' : language === 'gu' ? 'Gujarati' : 'English'}.
Please write your response entirely in ${language === 'hi' ? 'Hindi script (Devanagari)' : language === 'gu' ? 'Gujarati script' : 'English'}.
Avoid using markdown formatting like bold asterisks (**) in your vocal output text because it reads poorly in text-to-speech. Keep answers concise (under 3-4 sentences) so it reads well.
User query: "${userMsgText}"`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptSystem }] }]
          })
        });

        const data = await response.json();
        
        if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
          const responseText = data.candidates[0].content.parts[0].text.trim();
          
          const assistantMsg: ChatMessage = {
            id: `msg-${Date.now()}`,
            sender: 'assistant',
            text: responseText,
            timestamp: new Date().toISOString(),
            language
          };

          await dbOps.addChatMessage(assistantMsg);
          setMessages(prev => [...prev, assistantMsg]);
          setTyping(false);
          speakText(responseText);
          return;
        } else {
          console.warn("Invalid Gemini response, falling back to local mocks:", data);
        }
      } catch (err) {
        console.error("Gemini API call failed, falling back to local mocks:", err);
      }
    }

    // Fallback Mock Mode (If no API Key is provided or API call fails)
    setTimeout(async () => {
      let responseText: string;
      const normalizedInput = userMsgText.toLowerCase();
      
      if (language === 'en') {
        if (normalizedInput.includes('glucose') || normalizedInput.includes('sugar')) {
          responseText = "Elevated blood sugar levels (above 140 mg/dL preprandial) require sugar intake reductions. Focus on high-fiber grains, green leaf vegetables, and 30 minutes of aerobic activity. Avoid fast-acting simple carbohydrates.";
        } else if (normalizedInput.includes('hemoglobin') || normalizedInput.includes('iron') || normalizedInput.includes('anemia')) {
          responseText = "To improve low Hemoglobin levels, consume iron-rich nutrients like spinach, pomegranates, beets, and lean meat. Remember to consume Vitamin C (such as lemon juice) with meals to boost iron absorption.";
        } else if (normalizedInput.includes('malaria')) {
          responseText = "Malaria is a critical red-blood-cell infection. If you test Positive, consult a physician immediately for antimalarial prescriptions. Ensure you get plenty of rest and stay hydrated.";
        } else {
          responseText = "I can guide you on blood reports. Try asking about 'How do I raise my Hemoglobin?' or 'What should I eat if my Glucose is high?'.";
        }
      } else if (language === 'hi') {
        if (normalizedInput.includes('glucose') || normalizedInput.includes('sugar') || normalizedInput.includes('चीनी')) {
          responseText = "बढ़े हुए ब्लड शुगर (140 mg/dL से अधिक) के लिए चीनी और मीठे खाद्य पदार्थों का सेवन कम करें। हरी पत्तेदार सब्जियां, बाजरा और फाइबर युक्त भोजन खाएं। प्रतिदिन 30 मिनट व्यायाम करें।";
        } else if (normalizedInput.includes('hemoglobin') || normalizedInput.includes('खून') || normalizedInput.includes('एनीमिया')) {
          responseText = "कम हीमोग्लोबिन को ठीक करने के लिए पालक, अनार, चुकंदर, और दालें खाएं। लोहे (आयरन) के अवशोषण को बढ़ाने के लिए भोजन के साथ विटामिन सी (नींबू पानी) का सेवन करें।";
        } else if (normalizedInput.includes('मलेरिया') || normalizedInput.includes('बुखार')) {
          responseText = "मलेरिया एक गंभीर संक्रमण है। यदि रिपोर्ट पॉजिटिव है, तो तुरंत डॉक्टर से संपर्क करें और एंटी-मलेरिया दवाएं शुरू करें। बहुत सारा पानी पिएं और आराम करें।";
        } else {
          responseText = "नमस्ते! मैं आपका स्वास्थ्य सहायक हूं। आप मुझसे पूछ सकते हैं: 'हीमोग्लोबिन कैसे बढ़ाएं?' या 'शुगर होने पर क्या खाएं?'.";
        }
      } else {
        if (normalizedInput.includes('glucose') || normalizedInput.includes('sugar') || normalizedInput.includes('ખાંડ')) {
          responseText = "વધારે બ્લડ સુગર (140 mg/dL થી વધુ) માટે ખાંડ અને ગળી વસ્તુઓ ખાવાનું બંધ કરો. લીલા પાંદડાવાળા શાકભાજી, બાજરી અને ફાઇબર વાળો ખોરાક લો. રોજ ૩૦ મિનિટ કસરત કરો.";
        } else if (normalizedInput.includes('hemoglobin') || normalizedInput.includes('લોહી') || normalizedInput.includes('એનિમિયા')) {
          responseText = "ઓછું હિમોગ્લોબિન વધારવા માટે પાલક, દાડમ, બીટ અને કઠોળ ખાઓ. શરીરમાં લોહતત્વના અભિશોષણ માટે જમવાની સાથે વિટામિન સી (લીંબુ પાણી) પીવો.";
        } else if (normalizedInput.includes('મેલેરિયા') || normalizedInput.includes('તાવ')) {
          responseText = "મેલેરિયા એક ગંભીર ચેપ છે. જો તમારો ટેસ્ટ પોઝિટિવ આવે, તો વિલંબ કર્યા વગર ડોક્ટરનો સંપર્ક કરો. પૂરતો આરામ કરો અને પાણી પીતા રહો.";
        } else {
          responseText = "નમસ્તે! હું તમારો સ્વાસ્થ્ય સહાયક છું. તમે મને પૂછી શકો છો: 'હિમોગ્લોબિન કઈ રીતે વધારવું?' અથવા 'ડાયાબિટીસમાં શું ખોરાક લેવો?'.";
        }
      }

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        text: responseText,
        timestamp: new Date().toISOString(),
        language
      };

      await dbOps.addChatMessage(assistantMsg);
      setMessages(prev => [...prev, assistantMsg]);
      setTyping(false);
      speakText(responseText);
    }, 1500);
  };

  const handleClearHistory = async () => {
    if (confirm("Are you sure you want to clear chat history?")) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      await dbOps.clearChatMessages();
      loadChatHistory();
    }
  };

  return (
    <div style={{ height: 'calc(100vh - 110px)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header Panel */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Clinical Assistant</span>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              AI Health Assistant
              {isSpeaking && <span className="badge badge-success" style={{ fontSize: '0.75rem' }}>Speaking</span>}
              {isListening && <span className="badge badge-danger animate-pulse" style={{ fontSize: '0.75rem' }}>Listening</span>}
            </h1>
          </div>
          
          {/* Voice Wave Visualizer */}
          {(isSpeaking || isListening) && (
            <div className="voice-wave" style={{ display: 'flex', gap: '3px', alignItems: 'center', height: '24px' }}>
              <span className="wave-bar bar-1" style={{ width: '3px', height: '8px', backgroundColor: isListening ? 'var(--accent-secondary)' : 'var(--accent-primary)', borderRadius: '2px' }}></span>
              <span className="wave-bar bar-2" style={{ width: '3px', height: '18px', backgroundColor: isListening ? 'var(--accent-secondary)' : 'var(--accent-primary)', borderRadius: '2px' }}></span>
              <span className="wave-bar bar-3" style={{ width: '3px', height: '12px', backgroundColor: isListening ? 'var(--accent-secondary)' : 'var(--accent-primary)', borderRadius: '2px' }}></span>
              <span className="wave-bar bar-4" style={{ width: '3px', height: '20px', backgroundColor: isListening ? 'var(--accent-secondary)' : 'var(--accent-primary)', borderRadius: '2px' }}></span>
              <span className="wave-bar bar-5" style={{ width: '3px', height: '6px', backgroundColor: isListening ? 'var(--accent-secondary)' : 'var(--accent-primary)', borderRadius: '2px' }}></span>
            </div>
          )}
        </div>

        {/* Toolbar Controls */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          
          {/* Dynamic Voice Select dropdown */}
          {speechEnabled && voices.length > 0 && (() => {
            const prefix = language === 'hi' ? 'hi' : language === 'gu' ? 'gu' : 'en';
            const filtered = voices.filter(v => v.lang.startsWith(prefix));
            const listToRender = filtered.length > 0 ? filtered : voices.filter(v => v.lang.startsWith('en'));
            
            if (listToRender.length === 0) return null;
            return (
              <select
                value={selectedVoiceName}
                onChange={(e) => setSelectedVoiceName(e.target.value)}
                className="input-glass"
                style={{
                  padding: '0.4rem 0.5rem',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  width: '150px',
                  height: '38px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)'
                }}
              >
                {listToRender.map(v => (
                  <option key={v.name} value={v.name}>
                    {v.name.replace('Microsoft', '').replace('Google', '').split(' ')[0] + ' (' + v.lang.split('-')[0].toUpperCase() + ')'}
                  </option>
                ))}
              </select>
            );
          })()}

          {/* Language selector */}
          <div className="glass-panel" style={{ display: 'flex', gap: '0.25rem', padding: '0.25rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
            <button 
              onClick={() => setLanguage('en')}
              style={{
                padding: '0.4rem 0.75rem', border: 'none', borderRadius: '7px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                backgroundColor: language === 'en' ? 'var(--accent-primary)' : 'transparent',
                color: language === 'en' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              EN
            </button>
            <button 
              onClick={() => setLanguage('hi')}
              style={{
                padding: '0.4rem 0.75rem', border: 'none', borderRadius: '7px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                backgroundColor: language === 'hi' ? 'var(--accent-primary)' : 'transparent',
                color: language === 'hi' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              हिन्दी
            </button>
            <button 
              onClick={() => setLanguage('gu')}
              style={{
                padding: '0.4rem 0.75rem', border: 'none', borderRadius: '7px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                backgroundColor: language === 'gu' ? 'var(--accent-primary)' : 'transparent',
                color: language === 'gu' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              ગુજરાતી
            </button>
          </div>

          {/* TTS Enable Toggle */}
          <button 
            className="btn btn-glass"
            onClick={() => {
              setSpeechEnabled(!speechEnabled);
              if (speechEnabled) { window.speechSynthesis.cancel(); setIsSpeaking(false); }
            }}
            style={{ padding: '0.5rem', borderRadius: '10px' }}
            title={speechEnabled ? "Mute Voice Responses" : "Unmute Voice Responses"}
          >
            {speechEnabled ? <Volume2 size={18} color="var(--accent-primary)" /> : <VolumeX size={18} />}
          </button>

          {/* Clear chat */}
          <button 
            className="btn btn-glass"
            onClick={handleClearHistory}
            style={{ padding: '0.5rem', borderRadius: '10px' }}
            title="Clear Chat Logs"
          >
            <Trash2 size={18} color="var(--color-danger)" />
          </button>
        </div>
      </div>

      {/* Main chat log console */}
      <div className="glass-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
        
        {/* Chat Messages Stream */}
        <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div 
                key={msg.id}
                style={{
                  display: 'flex',
                  gap: '1rem',
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: '75%',
                  flexDirection: isUser ? 'row-reverse' : 'row'
                }}
              >
                {/* Avatar */}
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: isUser ? 'var(--accent-secondary)' : 'var(--accent-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'var(--card-shadow)',
                  flexShrink: 0
                }}>
                  {isUser ? <User size={16} color="#fff" /> : <Bot size={16} color="#fff" />}
                </div>

                {/* Dialog Bubble */}
                <div className="glass-panel" style={{
                  padding: '1rem 1.25rem',
                  borderRadius: isUser ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--glass-shadow)',
                  backgroundColor: isUser ? 'rgba(99, 102, 241, 0.06)' : 'var(--bg-tertiary)'
                }}>
                  <p style={{ fontSize: '0.92rem', color: 'var(--text-primary)', margin: 0, whiteSpace: 'pre-wrap' }}>
                    {msg.text}
                  </p>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.35rem', textAlign: isUser ? 'right' : 'left' }}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Typing indicator */}
          {typing && (
            <div style={{ display: 'flex', gap: '1rem', alignSelf: 'flex-start' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Bot size={16} color="#fff" />
              </div>
              <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', borderRadius: '18px', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <span className="dot-blink" style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%' }} />
                <span className="dot-blink" style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', animationDelay: '0.2s' }} />
                <span className="dot-blink" style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', animationDelay: '0.4s' }} />
              </div>
            </div>
          )}

          <div ref={messageEndRef} />
        </div>

        {/* Input Bar form */}
        <form 
          onSubmit={handleSendMessage}
          style={{
            padding: '1.25rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'center',
            backgroundColor: 'var(--bg-secondary)'
          }}
        >
          {/* Voice Input Mic */}
          <button
            type="button"
            className={`btn ${isListening ? 'btn-primary animate-pulse' : 'btn-glass'}`}
            onClick={handleVoiceInput}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
            title="Voice Speech Search"
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          {/* Text entry field */}
          <input
            type="text"
            placeholder={
              isListening 
                ? "Listening... speak now..." 
                : language === 'hi' 
                  ? "सवाल पूछें (जैसे: हीमोग्लोबिन क्या है?)" 
                  : language === 'gu'
                    ? "પ્રશ્ન પૂછો (દા.ત: હિમોગ્લોબિન શું છે?)"
                    : "Ask about test strips, hemoglobin, glucose, diet guidelines..."
            }
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isListening}
            className="input-glass"
            style={{ height: '44px' }}
          />

          {/* Send */}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!inputText.trim()}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Send size={18} />
          </button>
        </form>

      </div>

      {/* Embedded styles for dot animations and mic pulses */}
      <style>{`
        .dot-blink {
          display: inline-block;
          animation: dotBlink 1.4s infinite both;
        }
        @keyframes dotBlink {
          0% { opacity: .2; transform: scale(0.8); }
          20% { opacity: 1; transform: scale(1); }
          100% { opacity: .2; transform: scale(0.8); }
        }
        .voice-wave {
          display: flex;
          gap: 3px;
          align-items: center;
        }
        .wave-bar {
          display: inline-block;
          animation: waveMove 1.2s infinite ease-in-out;
          transform-origin: bottom;
        }
        .bar-1 { animation-delay: 0.1s; }
        .bar-2 { animation-delay: 0.25s; }
        .bar-3 { animation-delay: 0.4s; }
        .bar-4 { animation-delay: 0.55s; }
        .bar-5 { animation-delay: 0.7s; }

        @keyframes waveMove {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1.2); }
        }
      `}</style>
    </div>
  );
};
export default Assistant;
