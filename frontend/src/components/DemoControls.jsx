import { useState, useEffect, useCallback } from 'react';
import { Settings, ChevronDown, ChevronUp, RotateCcw, Sun, AlertTriangle, Radio, Shield, ShieldOff, Activity, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { DEMO_PRESETS } from '../data/mock.js';
import { getServerSettings, setUseMock, setSafeDemoMode, fetchActivityLog, clearActivityLog } from '../services/api.js';

export function DemoControls() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('presets'); // 'presets' | 'server' | 'log'
  const { dispatch, notify } = useApp();

  // Server state
  const [useMock, setUseMockState] = useState(true);
  const [safeDemoMode, setSafeDemoState] = useState(true);
  const [serverReachable, setServerReachable] = useState(false);
  const [log, setLog] = useState([]);

  // Poll server settings on open
  useEffect(() => {
    if (!open) return;
    getServerSettings().then(s => {
      setUseMockState(s.useMock);
      setSafeDemoState(s.safeDemoMode);
      setServerReachable(true);
    }).catch(() => setServerReachable(false));
  }, [open]);

  // Auto-refresh log when log tab is open
  useEffect(() => {
    if (!open || tab !== 'log') return;
    fetchActivityLog().then(setLog);
    const t = setInterval(() => fetchActivityLog().then(setLog), 3000);
    return () => clearInterval(t);
  }, [open, tab]);

  const loadPreset = (key) => {
    dispatch({ type: 'LOAD_PRESET', payload: DEMO_PRESETS[key] });
    notify('info', `Loaded: ${DEMO_PRESETS[key].label}`);
    setOpen(false);
  };

  const nextDay = () => {
    dispatch({ type: 'NEXT_DAY' });
    notify('info', 'Advanced to next day — treat fund updated!');
  };

  const reset = () => {
    dispatch({ type: 'RESET' });
    notify('info', 'Demo reset. Restarting onboarding…');
  };

  const toggleMock = async () => {
    const next = !useMock;
    await setUseMock(next);
    setUseMockState(next);
    notify('info', next ? '🟡 Switched to mock data' : '🟢 Switched to live Swiggy data');
  };

  const toggleSafe = async () => {
    const next = !safeDemoMode;
    await setSafeDemoMode(next);
    setSafeDemoState(next);
    notify(next ? 'info' : 'error', next ? '🛡️ Safe demo mode ON' : '⚠️ Safe demo mode OFF — real orders enabled');
  };

  const handleClearLog = async () => {
    await clearActivityLog();
    setLog([]);
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-3 md:right-6 z-50">
      {open && (
        <div
          className="mb-2 overflow-hidden rw-fadeup"
          style={{
            background: 'white',
            border: '1.5px solid #EDEBE8',
            borderRadius: 24,
            boxShadow: 'var(--rw-shadow-lg)',
            width: 288,
          }}
        >
          {/* Tabs */}
          <div className="flex border-b border-[#F3F0EB]">
            {[['presets','Presets'],['server','Server'],['log','MCP Log']].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex-1 py-2 text-xs font-semibold transition-colors ${
                  tab === id ? 'text-[#FF5200] border-b-2 border-[#FF5200]' : 'text-[#8A847C]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Presets tab */}
          {tab === 'presets' && (
            <div className="p-3 space-y-1.5">
              <p className="text-xs font-bold text-[#5E5A54] uppercase tracking-wider px-1 pb-1">Jump to preset</p>
              {['day5', 'day12', 'day22', 'day25'].map((key) => (
                <button key={key} onClick={() => loadPreset(key)}
                  className="w-full text-left text-sm px-3 py-2 rounded-xl hover:bg-[#FFF1EA] text-[#1F1D1A] transition-colors">
                  <span className="font-medium">{DEMO_PRESETS[key].label}</span>
                  <span className="block text-xs text-[#8A847C]">{DEMO_PRESETS[key].description}</span>
                </button>
              ))}
              <div className="border-t border-[#E8E3DC] pt-1.5 space-y-1">
                <button onClick={() => loadPreset('lowBudget')}
                  className="w-full text-left text-sm px-3 py-2 rounded-xl hover:bg-red-50 text-red-700 transition-colors flex items-center gap-2">
                  <AlertTriangle size={14} /> Simulate low budget
                </button>
                <button onClick={nextDay}
                  className="w-full text-left text-sm px-3 py-2 rounded-xl hover:bg-[#FFF4EA] text-[#FC8019] transition-colors flex items-center gap-2">
                  <Sun size={14} /> Next day
                </button>
                <button onClick={reset}
                  className="w-full text-left text-sm px-3 py-2 rounded-xl hover:bg-red-50 text-red-600 transition-colors flex items-center gap-2">
                  <RotateCcw size={14} /> Reset demo
                </button>
              </div>
            </div>
          )}

          {/* Server tab */}
          {tab === 'server' && (
            <div className="p-3 space-y-3">
              <div className="flex items-center gap-2 text-xs">
                <div className={`w-2 h-2 rounded-full ${serverReachable ? 'bg-green-500' : 'bg-red-400'}`} />
                <span className="text-[#5E5A54]">
                  Express server {serverReachable ? 'running' : 'not reachable'}
                </span>
              </div>

              {/* Live / Mock toggle */}
              <button onClick={toggleMock} disabled={!serverReachable}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border transition-colors ${
                  useMock ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-green-50 border-green-200 text-green-800'
                } disabled:opacity-40`}>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Radio size={14} />
                  {useMock ? 'Mock data' : 'Live Swiggy'}
                </div>
                <div className={`w-9 h-5 rounded-full transition-colors relative ${useMock ? 'bg-amber-300' : 'bg-green-500'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${useMock ? 'left-0.5' : 'left-4'}`} />
                </div>
              </button>
              <p className="text-xs text-[#8A847C] px-1">
                {useMock ? 'Using mock dishes/restaurants. No Swiggy calls.' : 'Calling real Swiggy MCP servers.'}
              </p>

              {/* Safe demo mode toggle */}
              <button onClick={toggleSafe} disabled={!serverReachable}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border transition-colors ${
                  safeDemoMode ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-red-50 border-red-200 text-red-700'
                } disabled:opacity-40`}>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {safeDemoMode ? <Shield size={14} /> : <ShieldOff size={14} />}
                  Safe demo {safeDemoMode ? 'ON' : 'OFF'}
                </div>
                <div className={`w-9 h-5 rounded-full transition-colors relative ${safeDemoMode ? 'bg-blue-400' : 'bg-red-400'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${safeDemoMode ? 'left-4' : 'left-0.5'}`} />
                </div>
              </button>
              <p className="text-xs text-[#8A847C] px-1">
                {safeDemoMode
                  ? '🛡️ Orders blocked at confirmation — no real food ordered.'
                  : '⚠️ Real orders ENABLED. COD charges apply.'}
              </p>
            </div>
          )}

          {/* MCP Log tab */}
          {tab === 'log' && (
            <div className="p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#5E5A54] uppercase tracking-wider flex items-center gap-1">
                  <Activity size={12} /> MCP Activity
                </p>
                <button onClick={handleClearLog} className="text-xs text-[#8A847C] hover:text-red-500 flex items-center gap-1">
                  <Trash2 size={11} /> Clear
                </button>
              </div>
              {log.length === 0 ? (
                <p className="text-xs text-[#8A847C] text-center py-4">No MCP calls yet. Start a search.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1">
                  {log.map((entry, i) => (
                    <div key={i} className={`flex items-center gap-2 text-xs rounded-lg px-2 py-1.5 ${
                      entry.success ? 'bg-green-50' : 'bg-red-50'
                    }`}>
                      <span className={entry.success ? 'text-green-600' : 'text-red-500'}>
                        {entry.success ? '✓' : '✗'}
                      </span>
                      <span className="flex-1 font-mono truncate text-[#1F1D1A]">{entry.tool}</span>
                      <span className="text-[#8A847C] shrink-0">{entry.duration}ms</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="rw-btn-black text-xs px-4 py-2.5 shadow-lg"
        style={{ borderRadius: 999, gap: 6 }}
      >
        <Settings size={13} strokeWidth={2.5} />
        Demo
        {open ? <ChevronDown size={11} strokeWidth={2.5} /> : <ChevronUp size={11} strokeWidth={2.5} />}
      </button>
    </div>
  );
}
