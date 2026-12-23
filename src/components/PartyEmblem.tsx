/**
 * United Pakistan party emblem — original vector artwork (drawn as SVG paths).
 * Circle seal: Urdu crown, red/white inner disc with a contrasting raised fist,
 * two stars and the UNITED PAKISTAN wordmark on the bottom arc.
 */
export function PartyEmblem({
  className = "",
  title = "United Pakistan party emblem",
}: {
  className?: string;
  title?: string;
}) {
  const RED = "#E11B22";
  const WHITE = "#FFFFFF";
  const KEY = "#1A0A0A";

  // Raised fist (front view), drawn in a 200 x 200 local coordinate box.
  const fingers = [
    "M52 62 L52 92 Q52 96 56 96 L70 96 Q74 96 74 92 L74 62 Q74 44 63 44 Q52 44 52 62 Z",
    "M76 62 L76 92 Q76 96 80 96 L94 96 Q98 96 98 92 L98 62 Q98 38 87 38 Q76 38 76 62 Z",
    "M100 62 L100 92 Q100 96 104 96 L118 96 Q122 96 122 92 L122 62 Q122 42 111 42 Q100 42 100 62 Z",
    "M124 62 L124 92 Q124 96 128 96 L142 96 Q146 96 146 92 L146 66 Q146 50 135 50 Q124 50 124 62 Z",
  ];
  const palm =
    "M50 112 Q50 88 74 88 L126 88 Q150 88 150 112 L150 152 Q150 176 126 176 L74 176 Q50 176 50 152 Z";
  const wrist = "M74 172 L126 172 L126 196 Q126 204 118 204 L82 204 Q74 204 74 196 Z";
  const thumb =
    "M50 106 L116 96 Q132 94 134 106 Q136 118 120 121 L54 131 Q38 133 36 121 Q34 109 50 106 Z";

  const star =
    "M0 -11 L2.6 -3.4 L10.6 -3.4 L4.1 1.5 L6.6 9.2 L0 4.3 L-6.6 9.2 L-4.1 1.5 L-10.6 -3.4 L-2.6 -3.4 Z";

  // Urdu crown words, arranged right-to-left along the top arc.
  const crownWords = [
    { text: "پاکستان", theta: 42 },
    { text: "قوم", theta: 14 },
    { text: "عمل", theta: -14 },
    { text: "ترقی", theta: -42 },
  ];

  return (
    <svg
      viewBox="0 0 512 512"
      className={className}
      role="img"
      aria-label={title}
      data-no-translate
    >
      <defs>
        <clipPath id="up-seal-inner">
          <circle cx="256" cy="256" r="172" />
        </clipPath>
        {/* Upper-left triangle: the red half of the inner disc */}
        <clipPath id="up-half-red">
          <polygon points="0,0 512,0 0,512" />
        </clipPath>
        {/* Lower-right triangle: the white half of the inner disc */}
        <clipPath id="up-half-white">
          <polygon points="512,0 512,512 0,512" />
        </clipPath>
        <path
          id="up-arc-bottom"
          d="M 66 256 A 190 190 0 0 0 446 256"
          fill="none"
        />
        <g id="up-fist">
          {fingers.map((d) => (
            <path key={d} d={d} strokeWidth="2.4" strokeLinejoin="round" />
          ))}
          <path d={palm} strokeWidth="2.4" strokeLinejoin="round" />
          <path d={wrist} strokeWidth="2.4" strokeLinejoin="round" />
          <path d={thumb} strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      </defs>

      {/* Outer seal */}
      <circle cx="256" cy="256" r="252" fill={RED} />
      <circle cx="256" cy="256" r="238" fill={WHITE} />

      {/* Stars flanking the band */}
      <path d={star} fill={RED} stroke={KEY} strokeWidth="1" transform="translate(58 256)" />
      <path d={star} fill={RED} stroke={KEY} strokeWidth="1" transform="translate(454 256)" />

      {/* Bottom wordmark along the arc */}
      <text
        fill={RED}
        fontFamily="'Anton', Impact, 'Arial Narrow', sans-serif"
        fontSize="46"
        letterSpacing="2.2"
        aria-hidden="true"
      >
        <textPath href="#up-arc-bottom" startOffset="50%" textAnchor="middle">
          UNITED PAKISTAN
        </textPath>
      </text>

      {/* Inner disc with diagonal red/white split */}
      <circle cx="256" cy="256" r="172" fill={RED} />
      <g clipPath="url(#up-seal-inner)">
        <polygon points="512,0 512,512 0,512" fill={WHITE} />
      </g>

      {/* Fist, inverted across the split */}
      <g clipPath="url(#up-seal-inner)">
        <g clipPath="url(#up-half-red)">
          <use href="#up-fist" transform="translate(151 142) scale(1.05)" fill={WHITE} stroke={KEY} />
        </g>
        <g clipPath="url(#up-half-white)">
          <use href="#up-fist" transform="translate(151 142) scale(1.05)" fill={RED} stroke={KEY} />
        </g>
      </g>

      {/* Inner key-line rings */}
      <circle cx="256" cy="256" r="172" fill="none" stroke={WHITE} strokeWidth="4" />
      <circle cx="256" cy="256" r="182" fill="none" stroke={RED} strokeWidth="2" />

      {/* Urdu crown words, rotated tangentially around the top arc */}
      <g aria-hidden="true">
        {crownWords.map((word) => {
          const rad = (word.theta * Math.PI) / 180;
          const x = 256 + 208 * Math.sin(rad);
          const y = 256 - 208 * Math.cos(rad);
          return (
            <text
              key={word.text}
              x={x}
              y={y}
              transform={`rotate(${word.theta} ${x} ${y})`}
              textAnchor="middle"
              dominantBaseline="central"
              fill={RED}
              fontFamily="'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif"
              fontSize="30"
            >
              {word.text}
            </text>
          );
        })}
      </g>
    </svg>
  );
}
