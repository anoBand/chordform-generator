import React from 'react';

type Degree = '1' | 'b2' | '2' | 'b3' | '3' | '4' | 'b5' | '5' | 'b6' | '6' | 'b7' | '7' | '#1' | '#2' | '#4' | '#5' | '#6';

interface ChordSVGProps {
  tuning: string[];
  numFrets: number;
  startingFret: number | null;
  selectedNotes: Record<string, Degree | null>;
  accidentalMode: 'flat' | 'sharp';
  title?: string;
}

const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const DEGREE_LABELS_FLAT: Degree[] = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const DEGREE_LABELS_SHARP: Degree[] = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'];

const ChordSVG: React.FC<ChordSVGProps> = ({
  tuning,
  numFrets,
  startingFret,
  selectedNotes,
  accidentalMode,
  title = "Chord Form"
}) => {
  const DEGREE_LABELS = accidentalMode === 'flat' ? DEGREE_LABELS_FLAT : DEGREE_LABELS_SHARP;
  const NOTE_NAMES = accidentalMode === 'flat' ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;

  // Constants for layout - Adjusted to move UI down and remove footer space
  const fretWidth = 100;
  const stringSpacing = 50;
  const margin = { top: 110, right: 60, bottom: 40, left: 100 };
  
  const width = (numFrets * fretWidth) + margin.left + margin.right;
  const height = ((tuning.length - 1) * stringSpacing) + margin.top + margin.bottom;

  const getPitch = (stringIdx: number, fretIdx: number) => {
    const openNoteName = tuning[stringIdx];
    const openPitch = [...NOTE_NAMES_SHARP, ...NOTE_NAMES_FLAT].indexOf(openNoteName.toUpperCase()) % 12;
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

  // Find lowest and highest selected notes to apply different colors
  const getNoteStats = () => {
    const keys = Object.keys(selectedNotes);
    let maxSIdx = -1;
    let minSIdx = 100;
    keys.forEach(key => {
      const [sIdx] = key.split('-').map(Number);
      if (sIdx > maxSIdx) maxSIdx = sIdx;
      if (sIdx < minSIdx) minSIdx = sIdx;
    });
    return { maxSIdx, minSIdx };
  };

  const { maxSIdx, minSIdx } = getNoteStats();

  return (
    <svg 
      width={width} 
      height={height} 
      viewBox={`0 0 ${width} ${height}`} 
      xmlns="http://www.w3.org/2000/svg"
      style={{ backgroundColor: 'white', fontFamily: 'sans-serif' }}
    >
      {/* Title - Moved down */}
      <text 
        x={width / 2} 
        y={60} 
        textAnchor="middle" 
        style={{ fontSize: '28px', fontWeight: 'bold', fill: '#1e293b' }}
      >
        {title}
      </text>

      {/* Fretboard Background Area */}
      <rect 
        x={margin.left} 
        y={margin.top} 
        width={numFrets * fretWidth} 
        height={(tuning.length - 1) * stringSpacing} 
        fill="#f8fafc" 
        rx="8"
      />

      {/* Vertical Frets */}
      {Array.from({ length: numFrets + 1 }).map((_, i) => (
        <line 
          key={i} 
          x1={margin.left + (i * fretWidth)} 
          y1={margin.top} 
          x2={margin.left + (i * fretWidth)} 
          y2={margin.top + (tuning.length - 1) * stringSpacing} 
          stroke="#e2e8f0" 
          strokeWidth="1"
        />
      ))}

      {/* Fret Numbers - Moved to the bottom */}
      {Array.from({ length: numFrets }).map((_, i) => (
        <text 
          key={i} 
          x={margin.left + (i * fretWidth) + (fretWidth / 2)} 
          y={margin.top + (tuning.length - 1) * stringSpacing + 20} 
          textAnchor="middle" 
          style={{ fontSize: '10px', fill: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}
        >
          {startingFret !== null ? `Fret ${startingFret + i}` : `+${i}`}
        </text>
      ))}

      {/* Horizontal Strings */}
      {tuning.map((_, sIdx) => {
        const y = margin.top + (sIdx * stringSpacing);
        const thickness = 1 + (sIdx * 0.5);
        return (
          <g key={sIdx}>
            {/* Tuning Label */}
            <text 
              x={margin.left - 40} 
              y={y + 5} 
              textAnchor="middle" 
              style={{ fontSize: '14px', fontWeight: 'bold', fill: '#1e293b' }}
            >
              {tuning[sIdx]}
            </text>
            
            {/* String Line */}
            <line 
              x1={margin.left} 
              y1={y} 
              x2={margin.left + (numFrets * fretWidth)} 
              y2={y} 
              stroke="#cbd5e1" 
              strokeWidth={thickness}
              strokeLinecap="round"
            />

            {/* Selected Notes */}
            {Array.from({ length: numFrets }).map((_, fIdx) => {
              const key = `${sIdx}-${fIdx}`;
              if (!selectedNotes.hasOwnProperty(key)) return null;

              const x = margin.left + (fIdx * fretWidth) + (fretWidth / 2);
              const isLowest = sIdx === maxSIdx;
              const isHighest = sIdx === minSIdx;
              
              const degree = getDegreeLabel(sIdx, fIdx);
              const noteName = getAbsoluteNoteName(sIdx, fIdx);

              let circleFill = 'white';
              let textColor = '#0f172a';
              let stroke = '#e2e8f0';

              if (isLowest) {
                circleFill = '#2563eb'; // blue-600
                textColor = 'white';
                stroke = 'none';
              } else if (isHighest) {
                circleFill = '#93c5fd'; // blue-300
                textColor = '#1e3a8a'; // blue-900
                stroke = 'none';
              }

              return (
                <g key={fIdx}>
                  <circle cx={x} cy={y} r="18" fill={circleFill} stroke={stroke} strokeWidth="1" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.1))" />
                  {startingFret !== null ? (
                    <text x={x} y={y} dominantBaseline="central" textAnchor="middle" style={{ fontSize: '13px', fontWeight: 'bold', fill: textColor }}>
                      {noteName}
                    </text>
                  ) : (
                    <>
                      <text x={x} y={noteName ? y - 2 : y} dominantBaseline="central" textAnchor="middle" style={{ fontSize: '12px', fontWeight: 'bold', fill: textColor }}>
                        {degree}
                      </text>
                      {noteName && (
                        <text x={x} y={y + 11} textAnchor="middle" style={{ fontSize: '8px', fill: textColor, opacity: 0.8 }}>
                          {noteName}
                        </text>
                      )}
                    </>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};

export default ChordSVG;
