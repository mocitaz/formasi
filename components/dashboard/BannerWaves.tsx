export function BannerWaves() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 260"
      preserveAspectRatio="none"
      className="dashboard-waves pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-[70%] max-sm:opacity-60"
      fill="none"
    >
      <path d="M0 275C300 290 295 -65 635 -35V280H0Z" fill="#ed8188" opacity=".28" />
      <g className="dashboard-waves-flow">
        <path d="M-50 255C220 80 355 385 670 15V350H-50Z" fill="#ffad86" opacity=".24" />
        <path d="M-50 315C250 265 285 25 670 100V350H-50Z" fill="#f6b0a8" opacity=".25" />
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M-40 ${240 + i * 9} C240 ${-30 + i * 19} 355 ${415 - i * 21} 660 ${-70 + i * 10}`}
            stroke="#ffe3cd" strokeWidth="1.2" opacity=".42" />
        ))}
      </g>
    </svg>
  );
}
