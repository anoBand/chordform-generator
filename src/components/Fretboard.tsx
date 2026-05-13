import React from 'react';

type Degree = '1' | 'b2' | '2' | 'b3' | '3' | '4' | 'b5' | '5' | 'b6' | '6' | 'b7' | '7' | '#1' | '#2' | '#4' | '#5' | '#6';

const DEGREE_LABELS_FLAT: Degree[] = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const DEGREE_LABELS_SHARP: Degree[] = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'];

const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

interface FretboardProps {
  tuning: string[];
  onTuningChange: (newTuning: string[]) => void;
  numFrets: number;
  startingFret: number | null;
  selectedNotes: Record<string, Degree | null>;
  activeNoteKey: string | null;
  onToggleNote: (stringIdx: number, fretIdx: number) => void;
  accidentalMode: 'flat' | 'sharp';
}

const Fretboard: React.FC<FretboardProps> = ({
  tuning,
  onTuningChange,
  numFrets,
  startingFret,
  selectedNotes,
  activeNoteKey,
  onToggleNote,
  accidentalMode
}) => {
  const DEGREE_LABELS = accidentalMode === 'flat' ? DEGREE_LABELS_FLAT : DEGREE_LABELS_SHARP;
  const NOTE_NAMES = accidentalMode === 'flat' ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;

  // Find the lowest and highest strings that have selected notes
  const getNoteStats = () => {
    const keys = Object.keys(selectedNotes);
    if (keys.length === 0) return { lowestKey: null, highestKey: null };

    let lowestKey = null;
    let highestKey = null;
    let maxSIdx = -1; // Highest string index (Lower pitch, e.g., 5 for Low E)
    let minSIdx = 100; // Lowest string index (Higher pitch, e.g., 0 for High E)

    keys.forEach(key => {
      const [sIdx] = key.split('-').map(Number);
      if (sIdx > maxSIdx) {
        maxSIdx = sIdx;
        lowestKey = key;
      }
      if (sIdx < minSIdx) {
        minSIdx = sIdx;
        highestKey = key;
      }
    });

    return { lowestKey, highestKey };
  };

  const { lowestKey, highestKey } = getNoteStats();

  // Calculate pitch of a point
  const getPitch = (stringIdx: number, fretIdx: number) => {
    const openNoteName = tuning[stringIdx];
    // Normalize input tuning to match MIDI indices (C=0)
    const normalizedName = openNoteName.replace('b', 'b').replace('#', '#');
    // Simple lookup that handles both sharp and flat inputs for tuning
    const openPitch = [...NOTE_NAMES_SHARP, ...NOTE_NAMES_FLAT].indexOf(normalizedName) % 12;
    const absoluteFret = (startingFret || 0) + fretIdx;
    return openPitch + absoluteFret;
  };

  const findRootPitch = () => {
    for (const key in selectedNotes) {
      const degree = selectedNotes[key];
      if (degree) {
        const [sIdx, fIdx] = key.split('-').map(Number);
        const pitch = getPitch(sIdx, fIdx);
        const semitonesFromRoot = DEGREE_LABELS.indexOf(degree);
        return (pitch - semitonesFromRoot + 120) % 12;
      }
    }
    return null;
  };

  const rootPitch = findRootPitch();

  const getDegreeLabel = (stringIdx: number, fretIdx: number): string | null => {
    const key = `${stringIdx}-${fretIdx}`;
    if (selectedNotes[key]) return selectedNotes[key];
    if (rootPitch === null) return null;
    const pitch = getPitch(stringIdx, fretIdx);
    const diff = (pitch - rootPitch + 120) % 12;
    return DEGREE_LABELS[diff];
  };

  const getAbsoluteNoteName = (stringIdx: number, fretIdx: number): string | null => {
    if (startingFret === null) return null;
    const pitch = getPitch(stringIdx, fretIdx);
    return NOTE_NAMES[pitch % 12];
  };

  return (
    <div className="w-full">
      {/* 1. Fret Numbers Header */}
      <div className="flex mb-2">
        {/* Spacer for Tuning Column */}
        <div className="w-16" /> 
        <div className="flex-1 flex ml-4">
          {Array.from({ length: numFrets }).map((_, i) => (
            <div key={i} className="flex-1 text-center text-[10px] text-slate-400 font-mono uppercase tracking-widest">
              {startingFret !== null ? `Fret ${startingFret + i}` : `+${i}`}
            </div>
          ))}
        </div>
      </div>

      {/* 2. String Rows Container */}
      <div className="relative bg-slate-50/50 rounded-2xl border border-slate-200 p-6 flex flex-col justify-between h-80">
        {tuning.map((note, sIdx) => {
          // String thickness: tuning[0] is High E (thin), tuning[5] is Low E (thick)
          const thickness = 1 + (sIdx * 0.5);
          
          return (
            <div key={sIdx} className="flex items-center gap-6 h-10 relative">
              {/* Tuning Input */}
              <input
                type="text"
                value={note}
                onChange={(e) => {
                  const newTuning = [...tuning];
                  newTuning[sIdx] = e.target.value.toUpperCase();
                  onTuningChange(newTuning);
                }}
                className="w-10 h-8 bg-white border border-slate-200 rounded-lg text-center text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm uppercase z-30 transition-all hover:border-blue-300"
              />

              {/* String & Interaction Area */}
              <div className="flex-1 flex relative h-full">
                {/* The String Line (Visual) */}
                <div 
                  className="absolute left-0 right-0 top-1/2 -translate-y-1/2 bg-slate-300 shadow-sm z-0 pointer-events-none rounded-full"
                  style={{ height: `${thickness}px`, opacity: 0.8 }}
                />

                {/* Fret Segments & Interaction Points */}
                <div className="flex-1 flex z-10">
                  {Array.from({ length: numFrets }).map((_, fIdx) => {
                    const key = `${sIdx}-${fIdx}`;
                    const isSelected = selectedNotes.hasOwnProperty(key);
                    const degree = getDegreeLabel(sIdx, fIdx);
                    const noteName = getAbsoluteNoteName(sIdx, fIdx);

                    return (
                      <div 
                        key={fIdx}
                        onClick={() => onToggleNote(sIdx, fIdx)}
                        className="flex-1 flex items-center justify-center cursor-pointer group relative"
                      >
                        <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-slate-200 group-last:hidden" />

                        {isSelected ? (
                          <div className={`
                            w-8 h-8 rounded-full flex flex-col items-center justify-center font-bold shadow-xl transition-all scale-110 z-20
                            ${key === lowestKey 
                              ? 'bg-blue-600 text-white ring-2 ring-white' 
                              : key === highestKey
                                ? 'bg-blue-300 text-blue-900 ring-2 ring-white'
                                : 'bg-white text-slate-900 border border-slate-200'}
                            ${activeNoteKey === key ? 'ring-2 ring-yellow-400 ring-offset-2' : ''}
                          `}>
                            {startingFret !== null ? (
                              <span className="text-xs">{noteName}</span>
                            ) : (
                              <>
                                <span className="text-[10px]">{degree}</span>
                                {noteName && <span className="text-[7px] opacity-80 -mt-1">{noteName}</span>}
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="w-1.5 h-1.5 rounded-full bg-white ring-2 ring-blue-400/20 shadow-sm opacity-0 group-hover:opacity-100 transition-all z-20 scale-125" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Fretboard;
