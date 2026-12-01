import { AdventDay, Motif, Palette } from './types';

const colors: Record<Palette, [string, string, string]> = {
  coral: ['#0e6670', '#f5f1e9', '#ccdfcc'],
  teal: ['#ccdfcc', '#ff6860', '#f5f1e9'],
  mint: ['#0e6670', '#ff6860', '#f5f1e9'],
  cream: ['#ff6860', '#0e6670', '#ccdfcc'],
};

function Shapes({ motif, palette }: { motif: Motif; palette: Palette }) {
  const [a, b, c] = colors[palette];
  switch (motif) {
    case 'tree': return (
      <g>
        <path d="M166 270h28v58h-28z" fill={b} />
        <path d="m180 40 76 100h-34l62 88h-43l64 77H55l64-77H76l62-88h-34z" fill={a} />
        <circle cx="178" cy="143" r="11" fill={b} />
        <circle cx="151" cy="209" r="11" fill={c} />
        <circle cx="219" cy="252" r="11" fill={b} />
        <path d="m180 19 5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z" fill={b} />
      </g>
    );
    case 'star': return (
      <g>
        <path
          d="m180 29 23 78 71-40-40 71 78 23-78 23 40 71-71-40-23 78
            -23-78-71 40 40-71-78-23 78-23-40-71 71 40z"
          fill={a}
        />
        <circle cx="180" cy="161" r="45" fill={b} />
        <circle cx="180" cy="161" r="15" fill={c} />
        <path
          d="M180 307v24m-12-12h24M62 73v20m-10-10h20m219 194v20m-10-10h20"
          stroke={b}
          strokeWidth="4"
        />
      </g>
    );
    case 'gift': return (
      <g>
        <path d="M75 153h210v158H75z" fill={a} />
        <path d="M63 129h234v47H63z" fill={b} />
        <path d="M163 129h34v182h-34z" fill={c} />
        <path
          d="M178 129C61 125 96 38 143 66c24 15 35 63 35 63Z
            m4 0c117-4 82-91 35-63-24 15-35 63-35 63Z"
          fill="none"
          stroke={b}
          strokeWidth="17"
        />
        <path d="m89 226 13-13 13 13-13 13zm142 47 12-12 12 12-12 12z" fill={c} />
      </g>
    );
    case 'record': return (
      <g>
        <circle cx="180" cy="180" r="139" fill={a} />
        <g fill="none" stroke={c} strokeWidth="2" opacity=".45">
          <circle cx="180" cy="180" r="119" />
          <circle cx="180" cy="180" r="108" />
          <circle cx="180" cy="180" r="95" />
          <circle cx="180" cy="180" r="83" />
        </g>
        <circle cx="180" cy="180" r="56" fill={b} />
        <circle cx="180" cy="180" r="9" fill={c} />
        <path d="m76 79 24 27m160 147 23 26" stroke={c} strokeWidth="5" />
      </g>
    );
    case 'ornament': return (
      <g>
        <path d="M180 0v71" stroke={a} strokeWidth="3" />
        <path d="M162 63h36v30h-36z" fill={b} />
        <circle cx="180" cy="196" r="110" fill={a} />
        <path
          d="M70 196h220M180 86c-72 53-72 167 0 220m0-220c72 53 72 167 0 220"
          fill="none"
          stroke={b}
          strokeWidth="17"
        />
        <path d="M93 137h174M93 255h174" stroke={c} strokeWidth="9" />
      </g>
    );
    default: return (
      <g>
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            cx="180"
            cy="108"
            rx="42"
            ry="78"
            fill={a}
            transform={`rotate(${angle} 180 180)`}
          />
        ))}
        <circle cx="180" cy="180" r="54" fill={b} />
        <path d="m180 151 8 20 21 9-21 8-8 21-8-21-21-8 21-9z" fill={c} />
      </g>
    );
  }
}

export default function Illustration({ day, decorative = false }: {
  day: AdventDay;
  decorative?: boolean;
}) {
  const motifs = ['tree', 'star', 'gift', 'record', 'ornament', 'flower'];
  if (!motifs.includes(day.illustration)) {
    return <img src={day.illustration} alt={decorative ? '' : day.illustrationAlt} />;
  }
  return (
    <svg
      viewBox="0 0 360 360"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : day.illustrationAlt}
      aria-hidden={decorative || undefined}
    >
      <Shapes motif={day.illustration as Motif} palette={day.palette} />
    </svg>
  );
}
