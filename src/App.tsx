import { useState } from 'react'
import Fretboard from './components/Fretboard'

type Degree = '1' | 'b2' | '2' | 'b3' | '3' | '4' | 'b5' | '5' | 'b6' | '6' | 'b7' | '7' | '#1' | '#2' | '#4' | '#5' | '#6';

const DEGREE_LABELS_FLAT: Degree[] = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const DEGREE_LABELS_SHARP: Degree[] = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'];

const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

function App() {
  // Global Settings
  const [accidentalMode, setAccidentalMode] = useState<'flat' | 'sharp'>('flat');
  const [interactionMode, setInteractionMode] = useState<'edit' | 'assign'>('edit');
  const [tuning, setTuning] = useState<string[]>(['E', 'A', 'D', 'G', 'B', 'E'].reverse());
  const [numFrets, setNumFrets] = useState<number>(3);
  const [startingFret, setStartingFret] = useState<number | null>(null);
  
  // Note Selections: map of "stringIndex-fretIndex" to Degree (if manually assigned) or null
  const [selectedNotes, setSelectedNotes] = useState<Record<string, Degree | null>>({});
  const [lastClickedKey, setLastClickedKey] = useState<string | null>(null);

  const degrees = accidentalMode === 'flat' ? DEGREE_LABELS_FLAT : DEGREE_LABELS_SHARP;

  // Helper to get the degree of a specific key
  const getDegreeForKey = (key: string) => {
    if (selectedNotes[key]) return selectedNotes[key];
    
    // Calculate if root exists
    const getPitch = (sIdx: number, fIdx: number) => {
      const openNoteName = tuning[sIdx];
      const openPitch = [...NOTE_NAMES_SHARP, ...NOTE_NAMES_FLAT].indexOf(openNoteName) % 12;
      return openPitch + (startingFret || 0) + fIdx;
    };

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
    
    // Auto-switch to edit mode if clicking an empty spot in assign mode
    let currentMode = interactionMode;
    if (currentMode === 'assign' && !selectedNotes.hasOwnProperty(key)) {
      setInteractionMode('edit');
      currentMode = 'edit';
    }

    if (currentMode === 'edit') {
      setSelectedNotes(prev => {
        const next = { ...prev };
        
        // If the specific key is already there, toggle it off
        if (next.hasOwnProperty(key)) {
          delete next[key];
          if (lastClickedKey === key) setLastClickedKey(null);
        } else {
          // One note per string: remove any other note on the same string index
          Object.keys(next).forEach(existingKey => {
            const [existingSIdx] = existingKey.split('-').map(Number);
            if (existingSIdx === sIdx) {
              delete next[existingKey];
            }
          });
          
          next[key] = null;
          setLastClickedKey(key);
        }
        return next;
      });
    } else {
      // Assign Mode (only reached if note exists due to auto-switch above)
      if (selectedNotes.hasOwnProperty(key)) {
        setLastClickedKey(key);
      }
    }
  };

  const handleAssignDegree = (degree: Degree) => {
    if (!lastClickedKey) return;
    
    // Automatically switch back to Relative mode when assigning a degree
    setStartingFret(null);
    
    setSelectedNotes(prev => {
      const next: Record<string, Degree | null> = {};
      for (const key in prev) {
        next[key] = (key === lastClickedKey) ? degree : null;
      }
      return next;
    });
  };

  return (
    <div className="bg-slate-50 text-slate-900 min-h-screen p-4 md:p-8 font-sans transition-colors duration-300">
      <header className="max-w-5xl mx-auto mb-8 flex justify-between items-end">
        <div className="text-left">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-emerald-500">
            Guitar Chord Form Generator
          </h1>
          <p className="text-slate-500 text-sm md:text-base">Interactive guitar chord visualization for high-fret voicings.</p>
        </div>

        {/* Interaction Mode Toggle */}
        <div className="flex bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
          <button
            onClick={() => setInteractionMode('edit')}
            className={`p-2 rounded-lg transition-all ${interactionMode === 'edit' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}
            title="Edit Mode: Add/Remove Notes"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="8" />
            </svg>
          </button>
          <button
            onClick={() => setInteractionMode('assign')}
            className={`p-2 rounded-lg transition-all ${interactionMode === 'assign' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}
            title="Assign Mode: Set Reference"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="8" />
            </svg>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto space-y-8">
        {/* Fretboard Workspace */}
        <section className="bg-white p-6 md:p-8 rounded-2xl shadow-2xl border border-slate-200">
           <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-semibold">Chord Box</h2>
              <button 
                onClick={() => {
                  setSelectedNotes({});
                  setLastClickedKey(null);
                }}
                className="px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 rounded-lg transition-colors border border-transparent hover:border-red-500/30"
              >
                Clear All
              </button>
           </div>
           
           <div className="flex flex-col md:flex-row gap-4 items-start">
             <div className="flex-1 w-full">
               <Fretboard 
                  tuning={tuning}
                  onTuningChange={(newTuning) => {
                    const normalized = newTuning.map(note => {
                      if (note.length > 1 && note[1].toLowerCase() === 'b') {
                        return note[0].toUpperCase() + 'b';
                      }
                      return note.toUpperCase();
                    });
                    setTuning(normalized);
                  }}
                  numFrets={numFrets}
                  startingFret={startingFret}
                  selectedNotes={selectedNotes}
                  activeNoteKey={lastClickedKey}
                  onToggleNote={handleInteraction}
                  accidentalMode={accidentalMode}
               />
             </div>
           </div>
        </section>

        {/* Settings & Degree Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Degree Assignment UI */}
          <section className="bg-white p-6 rounded-2xl shadow-xl border border-slate-200">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <span className="mr-2">🎵</span> Intervals
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {degrees.map(d => {
                const isSelected = currentActiveDegree === d;
                return (
                  <button
                    key={d}
                    onClick={() => handleAssignDegree(d)}
                    disabled={!lastClickedKey}
                    className={`
                      py-2 rounded-lg text-xs font-bold transition-all
                      ${!lastClickedKey 
                        ? 'opacity-20 cursor-not-allowed bg-slate-100' 
                        : isSelected
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}
                    `}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
            {!lastClickedKey && (
              <p className="mt-4 text-[10px] text-slate-400 italic text-center">Click a note on the fretboard to assign a degree.</p>
            )}
          </section>

          {/* Settings Panel */}
          <section className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="sm:col-span-2 mb-2 flex justify-between items-center">
               <h3 className="text-lg font-semibold flex items-center">
                <span className="mr-2">⚙️</span> Configuration
               </h3>
               {/* Accidental Toggle */}
               <div className="flex bg-slate-100 rounded-lg p-1 text-[10px] font-bold">
                 <button 
                  onClick={() => setAccidentalMode('flat')}
                  className={`px-3 py-1 rounded-md transition-all ${accidentalMode === 'flat' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400'}`}
                 >Flat (b)</button>
                 <button 
                  onClick={() => setAccidentalMode('sharp')}
                  className={`px-3 py-1 rounded-md transition-all ${accidentalMode === 'sharp' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400'}`}
                 >Sharp (#)</button>
               </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Frets</label>
              <div className="flex gap-2">
                {[3, 4, 5].map(n => (
                  <button
                    key={n}
                    onClick={() => setNumFrets(n)}
                    className={`flex-1 py-2 rounded-lg transition-all ${numFrets === n ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Starting Fret</label>
              <input
                type="number"
                min="0"
                max="24"
                value={startingFret === null ? '' : startingFret}
                onChange={(e) => setStartingFret(e.target.value === '' ? null : parseInt(e.target.value))}
                placeholder="Relative"
                className="w-full bg-slate-100 border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-inner"
              />
            </div>
          </section>
        </div>

        <footer className="p-4 bg-blue-50 rounded-xl border border-blue-100 text-sm text-slate-500 flex items-start space-x-3">
          <span className="text-blue-500">💡</span>
          <div>
            <p><strong className="text-slate-700">Tip:</strong> Click any intersection on the grid to add a note.</p>
            <p>Select a note and use the <strong className="text-slate-700">Intervals</strong> buttons to set a reference. Degrees for other notes will update automatically.</p>
          </div>
        </footer>
      </main>
    </div>
  )
}

export default App
