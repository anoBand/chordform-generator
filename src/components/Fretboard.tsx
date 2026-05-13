import React from 'react';

type Degree = '1' | 'b2' | '2' | 'b3' | '3' | '4' | 'b5' | '5' | 'b6' | '6' | 'b7' | '7';

const DEGREE_LABELS: Degree[] = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

interface FretboardProps {
  tuning: string[];
  onTuningChange: (newTuning: string[]) => void;
  numFrets: number;
  startingFret: number | null;
  selectedNotes: Record<string, Degree | null>;
  activeNoteKey: string | null;
  onToggleNote: (stringIdx: number, fretIdx: number) => void;
}

const Fretboard: React.FC<FretboardProps> = ({
  tuning,
  onTuningChange,
  numFrets,
  startingFret,
  selectedNotes,
  activeNoteKey,
  onToggleNote
}) => {
  // ... (getPitch, findRootPitch, getDegreeLabel, getAbsoluteNoteName logic stays same)
  
  // Calculate pitch of a point
  const getPitch = (stringIdx: number, fretIdx: number) => {
    const openNoteName = tuning[stringIdx];
    const openPitch = NOTE_NAMES.indexOf(openNoteName.replace('b', '#'));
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
          // i=0 -> 1px, i=5 -> 3.5px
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
                        {/* Fret Wire (Vertical) - only for the first row to draw across all? 
                            Actually better to draw it in a separate layer or as a border.
                            Using border-r on segments. */}
                        <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-slate-200 group-last:hidden" />

                        {isSelected ? (
                          <div className={`
                            w-8 h-8 rounded-full flex flex-col items-center justify-center text-[10px] font-bold shadow-xl transition-all scale-110 z-20
                            ${selectedNotes[key] 
                              ? 'bg-blue-600 text-white ring-2 ring-white' 
                              : 'bg-slate-800 text-white'}
                            ${activeNoteKey === key ? 'ring-2 ring-yellow-400 ring-offset-2' : ''}
                          `}>
                            <span>{degree}</span>
                            {noteName && <span className="text-[7px] opacity-80 -mt-1 uppercase">{noteName}</span>}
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

      {/* Tip */}
      <div className="mt-6 flex justify-center items-center gap-2 text-slate-400 italic">
         <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.6)]" />
         <p className="text-[11px]">Yellow ring indicates the active reference for intervals.</p>
      </div>
    </div>
  );
};

export default Fretboard;
