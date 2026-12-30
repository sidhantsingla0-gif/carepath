export function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const iconSize = size === 'sm' ? 'size-8 rounded-lg' : 'size-9 rounded-[9px]'
  const textSize = size === 'sm' ? 'text-[17px]' : 'text-lg'

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid ${iconSize} shrink-0 place-items-center bg-[#0f766e] shadow-xs`}
        aria-hidden="true"
      >
        <svg className="size-5" viewBox="0 0 32 32" fill="none">
          <path
            d="M7.5 20.5c2.5 0 3.6-5 6.3-5s3.7 5 6.2 5c1.8 0 2.9-2.2 4.2-5.2"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="7.5" cy="20.5" r="2.1" fill="#99F6E4" />
          <circle cx="24.2" cy="14.8" r="2.1" fill="#FFFFFF" />
          <path
            d="M14 8.5h4M16 6.5v4"
            stroke="#99F6E4"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className={`${textSize} font-semibold tracking-tight text-slate-900`}>
        Carepath
      </span>
    </span>
  )
}
