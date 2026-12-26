import React from 'react';
import { motion } from 'framer-motion';

interface StickerProps {
  topText: string;
  bottomText: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  uniqueId: string;
}

/**
 * Scalloped circular stamp sticker with slow rotation.
 * Zero glow, crisp flat matte aesthetic.
 */
export const ScallopedSticker: React.FC<StickerProps> = ({
  topText,
  bottomText,
  bgColor,
  textColor,
  accentColor,
  uniqueId,
}) => {
  // Generate 16-scallop SVG badge path
  const points = 16;
  const outerR = 54;
  const innerR = 45;
  const cx = 60;
  const cy = 60;
  const dParts: string[] = [];

  for (let i = 0; i < points; i++) {
    const a1 = (i / points) * Math.PI * 2;
    const aMid = ((i + 0.5) / points) * Math.PI * 2;
    const a2 = ((i + 1) / points) * Math.PI * 2;

    const x1 = cx + Math.cos(a1) * innerR;
    const y1 = cy + Math.sin(a1) * innerR;
    const xm = cx + Math.cos(aMid) * outerR;
    const ym = cy + Math.sin(aMid) * outerR;
    const x2 = cx + Math.cos(a2) * innerR;
    const y2 = cy + Math.sin(a2) * innerR;

    if (i === 0) {
      dParts.push(`M ${x1.toFixed(2)} ${y1.toFixed(2)}`);
    }
    dParts.push(`Q ${xm.toFixed(2)} ${ym.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`);
  }
  dParts.push('Z');

  return (
    <div
      className="animate-sticker-spin relative select-none"
      style={{ width: 'clamp(70px, 8.6vw, 124px)', height: 'clamp(70px, 8.6vw, 124px)' }}
    >
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full"
        aria-label={`${topText} ${bottomText}`}
      >
        <defs>
          <path
            id={`sticker-ring-${uniqueId}`}
            d="M 60, 60 m -32, 0 a 32,32 0 1,1 64,0 a 32,32 0 1,1 -64,0"
          />
        </defs>
        <path
          d={dParts.join(' ')}
          fill={accentColor}
          stroke={textColor}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle
          cx="60"
          cy="60"
          r="39"
          fill={bgColor}
          stroke={textColor}
          strokeWidth="1.25"
          strokeDasharray="3 3"
        />
        <text
          fill={textColor}
          fontSize="9.2"
          fontWeight="700"
          letterSpacing="1.6"
          className="font-body uppercase"
        >
          <textPath href={`#sticker-ring-${uniqueId}`} startOffset="0%">
            {`${topText.toUpperCase()}  •  ${bottomText.toUpperCase()}  •  `}
          </textPath>
        </text>
        <g transform="translate(60 60)">
          <path
            d="M0 -13 C3 -4 4 -3 13 0 C4 3 3 4 0 13 C-3 4 -4 3 -13 0 C-4 -3 -3 -4 0 -13 Z"
            fill={textColor}
          />
        </g>
      </svg>
    </div>
  );
};

/**
 * Hand-drawn curved arrow pointing toward the product.
 */
export const HandArrow: React.FC<{ color: string; className?: string; delay?: number }> = ({
  color,
  className = '',
  delay = 0.55,
}) => (
  <svg
    viewBox="0 0 120 70"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <motion.path
      d="M8 16 C 34 6, 72 16, 102 52"
      stroke={color}
      strokeWidth="2.6"
      strokeLinecap="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    />
    <motion.path
      d="M86 50 L104 54 L100 35"
      stroke={color}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.32, delay: delay + 0.45, ease: [0.22, 1, 0.36, 1] }}
    />
  </svg>
);

/**
 * Hand-drawn downward scroll arrow.
 */
export const ScrollDownArrow: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 28 38" fill="none" className="h-8 w-6" aria-hidden="true">
    <motion.path
      d="M14 3 C13 12, 15 22, 14 33"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.5, delay: 0.8 }}
    />
    <motion.path
      d="M7 26 L14 34 L21 25"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.35, delay: 1.05 }}
    />
  </svg>
);

interface FloatingDecorProps {
  textColor: string;
  accentColor: string;
  scatterX?: number;
  scatterY?: number;
  compact?: boolean;
}

/**
 * Hand-drawn botanical & playful inline SVG decorations distributed
 * intentionally around the viewport.
 */
export const DecorativeLayer: React.FC<FloatingDecorProps> = ({
  textColor,
  accentColor,
  scatterX = 0,
  scatterY = 0,
  compact = false,
}) => {
  const items: Array<{
    id: string;
    className: string;
    dirX: number;
    dirY: number;
    rot: number;
    desktopOnly?: boolean;
    svg: React.ReactNode;
  }> = [
    {
      id: 'star-tl',
      className: 'left-[5%] top-[27%] h-8 w-8 md:left-[3.5%] md:top-[13%] md:h-11 md:w-11',
      dirX: -1.1,
      dirY: -0.9,
      rot: -18,
      svg: (
        <svg viewBox="0 0 48 48" fill="none" className="h-full w-full">
          <path
            d="M24 3 C26.5 15, 33 21.5, 45 24 C33 26.5, 26.5 33, 24 45 C21.5 33, 15 26.5, 3 24 C15 21.5, 21.5 15, 24 3 Z"
            fill={accentColor}
            fillOpacity="0.32"
            stroke={textColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: 'leaf-tr',
      className: 'right-[7%] top-[24%] h-14 w-14 md:h-16 md:w-16',
      dirX: 1.2,
      dirY: -0.7,
      rot: 15,
      desktopOnly: true,
      svg: (
        <svg viewBox="0 0 64 64" fill="none" className="h-full w-full">
          <path
            d="M12 52 C14 26, 30 12, 52 10 C50 32, 36 48, 12 52 Z"
            fill={accentColor}
            fillOpacity="0.22"
            stroke={textColor}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 50 C25 39, 36 27, 48 14"
            stroke={textColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M26 38 L22 27 M34 30 L43 32"
            stroke={textColor}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    {
      id: 'drop-l',
      className: 'left-[5%] bottom-[29%] hidden h-9 w-7 sm:block md:left-[4.5%] md:bottom-[15%] md:h-12 md:w-10',
      dirX: -1.3,
      dirY: 0.7,
      rot: -12,
      svg: (
        <svg viewBox="0 0 40 50" fill="none" className="h-full w-full">
          <path
            d="M20 4 C20 4, 34 22, 34 32 C34 40, 28 46, 20 46 C12 46, 6 40, 6 32 C6 22, 20 4, 20 4 Z"
            fill={accentColor}
            fillOpacity="0.28"
            stroke={textColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 31 C14 35, 16 38, 19 39"
            stroke={textColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    {
      id: 'wave-bl',
      className: 'left-[22%] bottom-[21%] h-6 w-20',
      dirX: -0.9,
      dirY: 1.0,
      rot: -4,
      desktopOnly: true,
      svg: (
        <svg viewBox="0 0 96 24" fill="none" className="h-full w-full">
          <path
            d="M4 13 C14 4, 24 22, 36 12 C48 3, 58 21, 70 11 C80 4, 86 15, 92 10"
            stroke={textColor}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    {
      id: 'blob-r',
      className: 'right-[5%] bottom-[26%] h-9 w-9 md:right-[12%] md:bottom-[28%] md:h-12 md:w-12',
      dirX: 1.15,
      dirY: 0.9,
      rot: 22,
      svg: (
        <svg viewBox="0 0 56 56" fill="none" className="h-full w-full">
          <path
            d="M28 6 C40 4, 52 16, 49 29 C46 42, 33 52, 20 48 C8 44, 4 29, 10 18 C15 9, 20 7, 28 6 Z"
            fill={accentColor}
            fillOpacity="0.34"
          />
          <circle cx="28" cy="27" r="4.5" fill={textColor} fillOpacity="0.28" />
        </svg>
      ),
    },
    {
      id: 'heart-tr',
      className: 'right-[23%] top-[16%] h-8 w-8',
      dirX: 0.7,
      dirY: -1.1,
      rot: 14,
      desktopOnly: true,
      svg: (
        <svg viewBox="0 0 36 36" fill="none" className="h-full w-full">
          <path
            d="M18 30 C18 30, 5 22, 5 13 C5 8.5, 8.5 5, 13 5 C15.8 5, 17.5 6.8, 18 8.4 C18.5 6.8, 20.2 5, 23 5 C27.5 5, 31 8.5, 31 13 C31 22, 18 30, 18 30 Z"
            fill="none"
            stroke={textColor}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: 'sprig-l',
      className: 'left-[16%] top-[9.5%] h-11 w-11',
      dirX: -0.75,
      dirY: -1.0,
      rot: -26,
      desktopOnly: true,
      svg: (
        <svg viewBox="0 0 48 48" fill="none" className="h-full w-full">
          <path
            d="M10 42 C18 28, 28 16, 38 6"
            stroke={textColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M18 30 C11 26, 10 21, 14 19" stroke={textColor} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M22 25 C29 27, 32 32, 29 36" stroke={textColor} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M28 18 C22 14, 21 9, 25 7" stroke={textColor} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M31 14 C37 16, 40 20, 38 24" stroke={textColor} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: 'dots-br',
      className: 'right-[19%] bottom-[17%] h-10 w-16',
      dirX: 0.95,
      dirY: 1.1,
      rot: 8,
      desktopOnly: true,
      svg: (
        <svg viewBox="0 0 72 40" fill="none" className="h-full w-full">
          <rect x="8" y="10" width="16" height="6" rx="3" transform="rotate(-24 8 10)" fill={accentColor} />
          <rect x="34" y="22" width="18" height="6" rx="3" transform="rotate(18 34 22)" fill={textColor} fillOpacity="0.6" />
          <circle cx="58" cy="11" r="4" fill={accentColor} />
          <circle cx="19" cy="31" r="3" fill={textColor} fillOpacity="0.45" />
        </svg>
      ),
    },
    {
      id: 'star-r-mid',
      className: 'right-[5%] top-[54%] h-7 w-7',
      dirX: 1.25,
      dirY: 0.1,
      rot: -10,
      svg: (
        <svg viewBox="0 0 36 36" fill="none" className="h-full w-full">
          <path
            d="M18 3 L20.5 14.5 L33 18 L20.5 21.5 L18 33 L15.5 21.5 L3 18 L15.5 14.5 Z"
            stroke={textColor}
            strokeWidth="2"
            strokeLinejoin="round"
            fill={accentColor}
            fillOpacity="0.22"
          />
        </svg>
      ),
    },
    {
      id: 'wave-tr',
      className: 'right-[34%] top-[12%] h-5 w-14',
      dirX: 0.4,
      dirY: -1.1,
      rot: 6,
      desktopOnly: true,
      svg: (
        <svg viewBox="0 0 64 20" fill="none" className="h-full w-full">
          <path
            d="M4 11 C12 3, 20 18, 28 10 C36 3, 44 17, 52 9 C56 6, 58 9, 60 8"
            stroke={accentColor}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map((item, idx) => {
        if (compact && item.desktopOnly) return null;
        return (
          <motion.div
            key={item.id}
            className={`absolute ${item.className} ${item.desktopOnly ? 'hidden md:block' : ''}`}
            initial={{ scale: 0.5, opacity: 0, rotate: item.rot - 12 }}
            animate={{
              scale: 1,
              opacity: 1,
              rotate: item.rot,
            }}
            transition={{
              type: 'spring',
              stiffness: 220,
              damping: 18,
              delay: 0.28 + idx * 0.04,
            }}
            style={{
              x: scatterX * item.dirX,
              y: scatterY * item.dirY,
            }}
          >
            {item.svg}
          </motion.div>
        );
      })}
    </div>
  );
};
