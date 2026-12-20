/** The app's hexagon mark, drawn flat in the one accent. */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <defs>
        <mask id="brandmark-slits">
          <rect width="512" height="512" fill="#fff" />
          <g stroke="#000" strokeWidth="28" strokeLinecap="round">
            <line x1="150" y1="340" x2="280" y2="275" />
            <line x1="175" y1="380" x2="315" y2="310" />
            <line x1="215" y1="416" x2="320" y2="364" />
          </g>
        </mask>
      </defs>
      <path
        d="M256 68C264 68 272 73 276 80L396 150C404 155 408 164 408 174L408 338C408 348 404 357 396 362L276 432C268 437 260 442 256 442C252 442 244 437 236 432L116 362C108 357 104 348 104 338L104 174C104 164 108 155 116 150L236 80C240 73 248 68 256 68Z"
        fill="var(--accent)"
        mask="url(#brandmark-slits)"
      />
    </svg>
  );
}
