import { useState } from 'react'
import Fretboard from './components/Fretboard'
import ChordSVG from './components/ChordSVG'

type Degree = '1' | 'b2' | '2' | 'b3' | '3' | '4' | 'b5' | '5' | 'b6' | '6' | 'b7' | '7' | '#1' | '#2' | '#4' | '#5' | '#6';

const DEGREE_LABELS_FLAT: Degree[] = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const DEGREE_LABELS_SHARP: Degree[] = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'];

const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

function App() {
  const [accidentalMode, setAccidentalMode] = useState<'flat' | 'sharp'>('flat');
  const [interactionMode, setInteractionMode] = useState<'edit' | 'assign'>('edit');
  const [tuning, setTuning] = useState<string[]>(['E', 'B', 'G', 'D', 'A', 'E']);
  const [numFrets, setNumFrets] = useState<number>(3);
  const [startingFret, setStartingFret] = useState<number | null>(null);
  const [selectedNotes, setSelectedNotes] = useState<Record<string, Degree | null>>({});
  const [lastClickedKey, setLastClickedKey] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportTitle, setExportTitle] = useState('Chord Form');

  const degrees = accidentalMode === 'flat' ? DEGREE_LABELS_FLAT : DEGREE_LABELS_SHARP;

  const getPitch = (sIdx: number, fIdx: number) => {
    const openNoteName = tuning[sIdx];
    if (!openNoteName) return 0;
    const openPitch = [...NOTE_NAMES_SHARP, ...NOTE_NAMES_FLAT].indexOf(openNoteName.toUpperCase()) % 12;
    return openPitch + (startingFret || 0) + fIdx;
  };

  const getDegreeForKey = (key: string) => {
    if (selectedNotes[key]) return selectedNotes[key];
    let rootPitch: number | null = null;
    for (const k in selectedNotes) {
      if (selectedNotes[k]) {
        const [sIdx, fIdx] = k.split('-').map(Number);
        const pitch = getPitch(sIdx, fIdx);
        const semitonesFromRoot = degrees.indexOf(selectedNotes[k]!);
        rootPitch = (pitch - semitonesFromRoot + 120) % 12;
        break;
      }
    }
    if (rootPitch === null) return null;
    const [sIdx, fIdx] = key.split('-').map(Number);
    const pitch = getPitch(sIdx, fIdx);
    const diff = (pitch - rootPitch + 120) % 12;
    return degrees[diff];
  };

  const currentActiveDegree = lastClickedKey ? getDegreeForKey(lastClickedKey) : null;

  const handleInteraction = (sIdx: number, fIdx: number) => {
    const key = `${sIdx}-${fIdx}`;
    let currentMode = interactionMode;
    if (currentMode === 'assign' && !selectedNotes.hasOwnProperty(key)) {
      setInteractionMode('edit');
      currentMode = 'edit';
    }
    if (currentMode === 'edit') {
      setSelectedNotes(prev => {
        const next = { ...prev };
        if (next.hasOwnProperty(key)) {
          delete next[key];
          if (lastClickedKey === key) setLastClickedKey(null);
        } else {
          Object.keys(next).forEach(k => { if (Number(k.split('-')[0]) === sIdx) delete next[k]; });
          next[key] = null;
          setLastClickedKey(key);
        }
        return next;
      });
    } else {
      if (selectedNotes.hasOwnProperty(key)) setLastClickedKey(key);
    }
  };

  const handleAssignDegree = (degree: Degree) => {
    if (!lastClickedKey) return;
    setStartingFret(null);
    setSelectedNotes(prev => {
      const next: Record<string, Degree | null> = {};
      for (const k in prev) next[k] = (k === lastClickedKey) ? degree : null;
      return next;
    });
  };

  const getExportParams = () => {
    const keys = Object.keys(selectedNotes);
    if (keys.length === 0) return null;
    const usedFretIndices = keys.map(k => Number(k.split('-')[1]));
    const minFretIdx = Math.min(...usedFretIndices);
    const maxFretIdx = Math.max(...usedFretIndices);
    const shiftedNotes: Record<string, Degree | null> = {};
    keys.forEach(k => {
      const [sIdx, fIdx] = k.split('-').map(Number);
      shiftedNotes[`${sIdx}-${fIdx - minFretIdx}`] = selectedNotes[k];
    });
    return {
      numFrets: maxFretIdx - minFretIdx + 1,
      selectedNotes: shiftedNotes,
      startingFret: startingFret !== null ? startingFret + minFretIdx : null
    };
  };

  const handleExportImage = () => {
    if (Object.keys(selectedNotes).length === 0) return;
    setShowExportModal(true);
  };

  const confirmExport = async () => {
    setShowExportModal(false);
    setIsExporting(true);
    
    // Give a tiny bit of time for React to ensure the hidden SVG is rendered
    await new Promise(resolve => setTimeout(resolve, 100));

    const svgContainer = document.getElementById('export-svg-container');
    const svgElement = svgContainer?.querySelector('svg');
    
    if (!svgElement) {
      setIsExporting(false);
      return;
    }

    try {
      // 1. Serialize SVG to XML
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      // 2. Load SVG into Image
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2; // High quality scale
        
        // Use getBoundingClientRect for accurate dimensions
        const bbox = svgElement.getBoundingClientRect();
        canvas.width = bbox.width * scale;
        canvas.height = bbox.height * scale;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0);
          
          // 3. Trigger Download
          const pngUrl = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          downloadLink.href = pngUrl;
          downloadLink.download = `${exportTitle || 'chord'}.png`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
        }
        URL.revokeObjectURL(url);
        setIsExporting(false);
      };
      img.onerror = (err) => {
        console.error("Image load error:", err);
        setIsExporting(false);
        alert("Download failed. Please try again.");
      };
      img.src = url;
    } catch (e) {
      console.error("Export failed:", e);
      alert("Download failed. Please try again.");
      setIsExporting(false);
    }
  };

  const exportParams = getExportParams();

  return (
    <div className="bg-slate-50 text-slate-900 min-h-screen p-4 md:p-8 font-sans transition-colors duration-300">
      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-200 animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-4 text-slate-800">Export Chord Image</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">Chord Title</label>
                <input 
                  autoFocus
                  type="text" 
                  value={exportTitle} 
                  onChange={(e) => setExportTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && confirmExport()}
                  placeholder="e.g. C Major, Am7"
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg py-3 px-4 focus:ring-2 focus:ring-blue-500 outline-none font-medium"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button 
                  onClick={() => setShowExportModal(false)}
                  className="flex-1 py-3 px-4 rounded-xl bg-slate-100 text-slate-600 font-semibold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmExport}
                  className="flex-1 py-3 px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all active:scale-95"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="max-w-5xl mx-auto mb-8 flex justify-between items-end">
        <div className="text-left">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-emerald-500">
            Guitar Chord Form Generator
          </h1>
          <p className="text-slate-500 text-sm md:text-base">Interactive guitar chord visualization for high-fret voicings.</p>
        </div>
        <div className="flex bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
          <button onClick={() => setInteractionMode('edit')} className={`p-2 rounded-lg transition-all ${interactionMode === 'edit' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="8" /></svg>
          </button>
          <button onClick={() => setInteractionMode('assign')} className={`p-2 rounded-lg transition-all ${interactionMode === 'assign' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="8" /></svg>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto space-y-8">
        <section className="bg-white p-6 md:p-8 rounded-2xl shadow-2xl border border-slate-200">
           <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-semibold">Chord Box</h2>
              <div className="flex gap-2">
                <button onClick={handleExportImage} disabled={isExporting} className="px-4 py-2 text-sm text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors border border-transparent hover:border-blue-500/30 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  {isExporting ? 'Generating...' : 'Download Image'}
                </button>
                <button onClick={() => { setSelectedNotes({}); setLastClickedKey(null); }} className="px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 rounded-lg transition-colors border border-transparent hover:border-red-500/30">Clear All</button>
              </div>
           </div>
           <Fretboard 
              tuning={tuning}
              onTuningChange={(newTuning) => {
                const normalized = newTuning.map(note => (note.length > 1 && note[1].toLowerCase() === 'b') ? note[0].toUpperCase() + 'b' : note.toUpperCase());
                setTuning(normalized);
              }}
              numFrets={numFrets}
              startingFret={startingFret}
              selectedNotes={selectedNotes}
              activeNoteKey={lastClickedKey}
              onToggleNote={handleInteraction}
              accidentalMode={accidentalMode}
           />
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <section className="bg-white p-6 rounded-2xl shadow-xl border border-slate-200">
            <h3 className="text-lg font-semibold mb-4 flex items-center">🎵 Intervals</h3>
            <div className="grid grid-cols-4 gap-2">
              {degrees.map(d => (
                <button key={d} onClick={() => handleAssignDegree(d)} disabled={!lastClickedKey} className={`py-2 rounded-lg text-xs font-bold transition-all ${!lastClickedKey ? 'opacity-20 bg-slate-100' : currentActiveDegree === d ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {d}
                </button>
              ))}
            </div>
          </section>

          <section className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="sm:col-span-2 mb-2 flex justify-between items-center">
               <h3 className="text-lg font-semibold flex items-center">⚙️ Configuration</h3>
               <div className="flex bg-slate-100 rounded-lg p-1 text-[10px] font-bold">
                 <button onClick={() => setAccidentalMode('flat')} className={`px-3 py-1 rounded-md ${accidentalMode === 'flat' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Flat (b)</button>
                 <button onClick={() => setAccidentalMode('sharp')} className={`px-3 py-1 rounded-md ${accidentalMode === 'sharp' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Sharp (#)</button>
               </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">Frets</label>
              <div className="flex gap-2">
                {[3, 4, 5].map(n => <button key={n} onClick={() => setNumFrets(n)} className={`flex-1 py-2 rounded-lg ${numFrets === n ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{n}</button>)}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">Starting Fret</label>
              <input type="number" min="0" max="24" value={startingFret === null ? '' : startingFret} onChange={(e) => setStartingFret(e.target.value === '' ? null : parseInt(e.target.value))} placeholder="Relative" className="w-full bg-slate-100 border border-slate-200 rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </section>
        </div>
      </main>

      {/* Hidden SVG Export Container */}
      <div id="export-svg-container" style={{ 
        position: 'fixed', 
        left: '-9999px', 
        top: '0', 
        visibility: 'hidden',
        pointerEvents: 'none'
      }}>
        {exportParams && (
          <ChordSVG 
            title={exportTitle}
            tuning={tuning}
            numFrets={exportParams.numFrets}
            startingFret={exportParams.startingFret}
            selectedNotes={exportParams.selectedNotes}
            accidentalMode={accidentalMode}
          />
        )}
      </div>
    </div>
  )
}

export default App
