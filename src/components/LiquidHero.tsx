import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { FINAL_REVEAL, PRODUCTS, ProductSlide, TIMELINE } from '../data/products';
import {
  DecorativeLayer,
  HandArrow,
  ScallopedSticker,
  ScrollDownArrow,
} from './Decorations';

gsap.registerPlugin(ScrollTrigger);

/**
 * Clamp helper
 */
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Linear interpolation helper
 */
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Smoothstep easing helper for natural velocity & reveal curves
 */
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/**
 * Pure GPU-friendly organic liquid drip wave edge SVG that travels
 * seamlessly beneath the incoming curtain wipe without software clip-path repaints.
 */
const LiquidDripEdge: React.FC<{ color: string; forwardRef: React.RefObject<HTMLDivElement | null>; zIndex: number }> = ({
  color,
  forwardRef,
  zIndex,
}) => (
  <div
    ref={forwardRef}
    aria-hidden="true"
    className="pointer-events-none absolute left-0 right-0 top-0 origin-top will-change-transform"
    style={{
      zIndex,
      transform: 'translate3d(0, -180px, 0) scaleY(0.1)',
      opacity: 0,
    }}
  >
    <svg
      viewBox="0 0 1440 180"
      preserveAspectRatio="none"
      className="block h-[145px] w-full md:h-[185px]"
    >
      {/* Generous top overlap so it merges invisibly into the curtain background */}
      <path
        fill={color}
        d="M0,-20 L1440,-20 L1440,62 C1390,62 1372,138 1318,138 C1264,138 1252,52 1188,52 C1124,52 1104,162 1032,162 C960,162 940,56 872,56 C804,56 782,174 708,174 C634,174 614,48 544,48 C474,48 456,156 390,156 C324,156 300,60 232,60 C164,60 144,144 84,144 C38,144 22,76 0,76 Z"
      />
    </svg>
  </div>
);

interface SceneContentProps {
  product: ProductSlide;
  productRef: React.RefObject<HTMLDivElement | null>;
  headlineRef?: React.RefObject<HTMLDivElement | null>;
  annotationRef?: React.RefObject<HTMLDivElement | null>;
  stickerId: string;
  isFirst?: boolean;
  /** When true, omits the product inside the curtain so it renders cleanly ABOVE the seam with full reveal + motion blur */
  omitProduct?: boolean;
}

const SceneContent: React.FC<SceneContentProps> = ({
  product,
  productRef,
  headlineRef,
  annotationRef,
  stickerId,
  isFirst = false,
  omitProduct = false,
}) => (
  <div
    className="relative h-full w-full overflow-hidden"
    style={{ backgroundColor: product.bgColor }}
  >
    {/* Subtle architectural botanical backdrop rings */}
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 h-[72vmin] w-[72vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border"
      style={{ borderColor: product.textColor, opacity: 0.08 }}
    />
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 h-[94vmin] w-[94vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed"
      style={{ borderColor: product.textColor, opacity: 0.06 }}
    />

    {/* Hand-drawn decorative inline SVGs */}
    <DecorativeLayer textColor={product.textColor} accentColor={product.accentColor} />

    {/* Oversized playful headline split upper-left & lower-right */}
    <div
      ref={headlineRef}
      className="pointer-events-none absolute inset-0 flex flex-col justify-center px-[5vw] will-change-transform"
    >
      <div className="relative mx-auto flex h-[68svh] w-full max-w-[1440px] flex-col justify-between md:h-[64svh]">
        <div className="flex justify-start pt-4 md:pt-0">
          <h2
            className="font-display hero-intro-word select-none uppercase leading-[0.86] tracking-[-0.02em]"
            style={{
              color: product.textColor,
              fontSize: 'clamp(3.3rem, 11.2vw, 9.6rem)',
            }}
          >
            {product.topWord}
          </h2>
        </div>

        <div className="flex justify-end pb-6 md:pb-2">
          <h2
            className="font-display hero-intro-word select-none uppercase leading-[0.86] tracking-[-0.02em]"
            style={{
              color: product.textColor,
              fontSize: 'clamp(3.3rem, 11.2vw, 9.6rem)',
            }}
          >
            {product.bottomWord}
          </h2>
        </div>
      </div>
    </div>

    {/* Handwritten annotation + curved arrow */}
    <div
      ref={annotationRef}
      className="pointer-events-none absolute left-[6%] top-[44%] z-20 hidden max-w-[205px] will-change-transform sm:block md:left-[10%] md:top-[48%]"
      style={{ color: product.textColor }}
    >
      <p className="font-script -rotate-6 text-[1.9rem] font-bold leading-none md:text-[2.45rem]">
        {product.annotation}
      </p>
      <HandArrow
        color={product.textColor}
        className="ml-6 -mt-1 w-20 md:w-28"
        delay={isFirst ? 0.5 : 0.08}
      />
      <p
        className="mt-2 font-body text-xs font-semibold uppercase tracking-[0.14em] opacity-75"
        style={{ color: product.textColor }}
      >
        {product.subtitle}
      </p>
      <p
        className="font-body text-[11px] font-medium opacity-60"
        style={{ color: product.textColor }}
      >
        {product.volume}
      </p>
    </div>

    {/* Scalloped circular sticker near upper right of product */}
    <div className="pointer-events-none absolute right-[7%] top-[16%] z-30 md:right-[19%] md:top-[15%]">
      <ScallopedSticker
        topText={product.stickerTop}
        bottomText={product.stickerBottom}
        bgColor={product.bgColor}
        textColor={product.textColor}
        accentColor={product.accentColor}
        uniqueId={stickerId}
      />
    </div>

    {/* Base product inside Scene 1 */}
    {!omitProduct && (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <div
          className="relative flex items-center justify-center"
          style={{
            width: 'min(62svh, 80vw, 560px)',
            height: 'min(62svh, 80vw, 560px)',
          }}
        >
          <div
            className="product-shadow absolute -bottom-[3%] left-1/2 h-[8%] w-[52%] -translate-x-1/2 rounded-full"
            aria-hidden="true"
          />
          <div
            ref={productRef}
            className="relative h-full w-full will-change-[transform,filter,opacity]"
            style={{ transform: `rotate(${product.rotation}deg)` }}
          >
            <div className="animate-float-idle h-full w-full">
              <img
                src={product.image}
                alt={product.name}
                draggable={false}
                className="hero-intro-product h-full w-full select-none object-contain"
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Mobile concise subtitle badge */}
    <div className="pointer-events-none absolute bottom-[17%] left-1/2 z-20 -translate-x-1/2 text-center sm:hidden">
      <p
        className="font-script text-2xl font-bold leading-none"
        style={{ color: product.textColor }}
      >
        {product.annotation}
      </p>
      <p
        className="mt-1 whitespace-nowrap font-body text-[11px] font-semibold uppercase tracking-[0.14em] opacity-75"
        style={{ color: product.textColor }}
      >
        {product.subtitle} · {product.volume}
      </p>
    </div>
  </div>
);

/**
 * Floating product stage rendered ABOVE the liquid curtain seam so incoming
 * bottles reveal with crisp motion blur, scale, vertical rise & unblur — ZERO flat horizontal slicing!
 */
const RevealProductStage: React.FC<{
  product: ProductSlide;
  productRef: React.RefObject<HTMLDivElement | null>;
  shadowRef: React.RefObject<HTMLDivElement | null>;
  zIndex: number;
}> = ({ product, productRef, shadowRef, zIndex }) => (
  <div
    className="pointer-events-none absolute inset-0 flex items-center justify-center"
    style={{ zIndex }}
  >
    <div
      className="relative flex items-center justify-center"
      style={{
        width: 'min(62svh, 80vw, 560px)',
        height: 'min(62svh, 80vw, 560px)',
      }}
    >
      <div
        ref={shadowRef}
        className="product-shadow absolute -bottom-[3%] left-1/2 h-[8%] w-[52%] -translate-x-1/2 rounded-full will-change-[opacity,transform]"
        style={{ opacity: 0 }}
        aria-hidden="true"
      />
      <div
        ref={productRef}
        className="relative h-full w-full will-change-[transform,filter,opacity]"
        style={{
          opacity: 0,
          transform: `translate3d(0, 56px, 0) scale(0.84) rotate(${product.rotation + 8}deg)`,
        }}
      >
        <div className="animate-float-idle h-full w-full">
          <img
            src={product.image}
            alt={product.name}
            draggable={false}
            className="h-full w-full select-none object-contain"
            loading="eager"
            decoding="async"
          />
        </div>
      </div>
    </div>
  </div>
);

export const LiquidHero: React.FC = () => {
  const containerRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Curtain layers (pure GPU translate3d counter-translation!)
  const curtain12OuterRef = useRef<HTMLDivElement>(null);
  const curtain12InnerRef = useRef<HTMLDivElement>(null);
  const drip12Ref = useRef<HTMLDivElement>(null);

  const curtain23OuterRef = useRef<HTMLDivElement>(null);
  const curtain23InnerRef = useRef<HTMLDivElement>(null);
  const drip23Ref = useRef<HTMLDivElement>(null);

  // Shared product wrappers + shadows + annotations
  const prod1Ref = useRef<HTMLDivElement>(null);
  const prod2Ref = useRef<HTMLDivElement>(null);
  const prod3Ref = useRef<HTMLDivElement>(null);
  const shadow2Ref = useRef<HTMLDivElement>(null);
  const shadow3Ref = useRef<HTMLDivElement>(null);
  const annot1Ref = useRef<HTMLDivElement>(null);
  const annot2Ref = useRef<HTMLDivElement>(null);
  const annot3Ref = useRef<HTMLDivElement>(null);

  // Final collection fan reveal refs
  const revealRef = useRef<HTMLDivElement>(null);
  const revealHeadRef = useRef<HTMLDivElement>(null);
  const revealCtaRef = useRef<HTMLDivElement>(null);
  const fanLeftRef = useRef<HTMLDivElement>(null);
  const fanRightRef = useRef<HTMLDivElement>(null);
  const fanCenterRef = useRef<HTMLDivElement>(null);

  // Parallax refs
  const head1Ref = useRef<HTMLDivElement>(null);
  const head2Ref = useRef<HTMLDivElement>(null);
  const head3Ref = useRef<HTMLDivElement>(null);

  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const [activeIndex, setActiveIndex] = useState(0);
  const [showScrollHint, setShowScrollHint] = useState(true);
  const [isCollectionPhase, setIsCollectionPhase] = useState(false);

  const activeIdxRef = useRef(0);
  const hintRef = useRef(true);
  const colRef = useRef(false);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Preload all cutout images immediately
  useEffect(() => {
    PRODUCTS.forEach((p) => {
      const img = new Image();
      img.src = p.image;
    });
  }, []);

  // Lenis + GSAP ScrollTrigger unified 120fps ticker
  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Crisp GSAP intro animation (< 1.1s)
    const ctx = gsap.context(() => {
      gsap.from('.hero-intro-word', {
        y: 42,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.from('.hero-intro-product', {
        y: 52,
        scale: 0.9,
        opacity: 0,
        duration: 0.85,
        delay: 0.08,
        ease: 'back.out(1.25)',
        clearProps: 'transform,opacity',
      });

      const vh = () => window.innerHeight;

      // Single unified ScrollTrigger driving EVERY transform directly on the DOM (zero React re-renders!)
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.25,
        onUpdate: (self) => {
          const p = self.progress;
          const height = vh();

          // Transition progress 1 -> 2 (Serum -> Cream)
          const t12 = clamp01((p - TIMELINE.t12Start) / (TIMELINE.t12End - TIMELINE.t12Start));
          // Transition progress 2 -> 3 (Cream -> Oil)
          const t23 = clamp01((p - TIMELINE.t23Start) / (TIMELINE.t23End - TIMELINE.t23Start));
          // Final fan reveal progress
          const tr = clamp01((p - TIMELINE.revealStart) / (TIMELINE.revealEnd - TIMELINE.revealStart));

          // 1) Pure GPU counter-translated curtain 1->2 (background, headline, decorations)
          if (curtain12OuterRef.current && curtain12InnerRef.current) {
            const pct = (t12 - 1) * 100;
            curtain12OuterRef.current.style.transform = `translate3d(0, ${pct.toFixed(3)}%, 0)`;
            curtain12InnerRef.current.style.transform = `translate3d(0, ${(-pct).toFixed(3)}%, 0)`;
          }
          if (drip12Ref.current) {
            const droop = Math.sin(t12 * Math.PI);
            // Offset slightly upward so the generous -20 overlap seals the seam invisibly
            const yPx = t12 * height - 18;
            drip12Ref.current.style.opacity = t12 > 0.002 && t12 < 0.998 ? '1' : '0';
            drip12Ref.current.style.transform = `translate3d(0, ${yPx.toFixed(1)}px, 0) scaleY(${(0.12 + droop * 1.15).toFixed(3)})`;
          }

          // 2) Pure GPU counter-translated curtain 2->3
          if (curtain23OuterRef.current && curtain23InnerRef.current) {
            const pct = (t23 - 1) * 100;
            curtain23OuterRef.current.style.transform = `translate3d(0, ${pct.toFixed(3)}%, 0)`;
            curtain23InnerRef.current.style.transform = `translate3d(0, ${(-pct).toFixed(3)}%, 0)`;
          }
          if (drip23Ref.current) {
            const droop = Math.sin(t23 * Math.PI);
            const yPx = t23 * height - 18;
            drip23Ref.current.style.opacity = t23 > 0.002 && t23 < 0.998 ? '1' : '0';
            drip23Ref.current.style.transform = `translate3d(0, ${yPx.toFixed(1)}px, 0) scaleY(${(0.12 + droop * 1.15).toFixed(3)})`;
          }

          // 3) Product Depth Motion Blur & Silky Reveal (ZERO flat horizontal slicing!)
          // Product 1 (Serum): sharp at rest, blurs/scales down/fades gracefully as Cream pours in
          if (prod1Ref.current) {
            const out1 = smoothstep(0.08, 0.72, t12);
            const s1 = lerp(1, 0.88, out1);
            const y1 = out1 * 28;
            const r1 = lerp(PRODUCTS[0].rotation, PRODUCTS[0].rotation - 7, out1);
            const blur1 = out1 * 12;
            const op1 = 1 - smoothstep(0.28, 0.82, t12);
            prod1Ref.current.style.transform = `translate3d(0, ${y1.toFixed(1)}px, 0) scale(${s1.toFixed(4)}) rotate(${r1.toFixed(2)}deg)`;
            prod1Ref.current.style.opacity = op1.toFixed(3);
            prod1Ref.current.style.filter = blur1 > 0.25 ? `blur(${blur1.toFixed(1)}px)` : 'none';
          }
          if (annot1Ref.current) {
            annot1Ref.current.style.opacity = (1 - smoothstep(0.05, 0.45, t12)).toFixed(3);
          }

          // Product 2 (Cream): enters with motion blur -> sharp focus, rises from +60px, scales 0.82 -> 1, then recedes for Oil
          if (prod2Ref.current) {
            const in2 = smoothstep(0.16, 0.86, t12);
            const out2 = smoothstep(0.08, 0.72, t23);
            const s2 = lerp(0.82, 1, in2) * lerp(1, 0.88, out2);
            const y2 = (1 - in2) * 60 + out2 * 28;
            const r2 = lerp(PRODUCTS[1].rotation + 8, PRODUCTS[1].rotation, in2) + out2 * 6;
            const blur2 = (1 - in2) * 16 + out2 * 12;
            const op2 = smoothstep(0.14, 0.58, t12) * (1 - smoothstep(0.28, 0.82, t23));
            prod2Ref.current.style.transform = `translate3d(0, ${y2.toFixed(1)}px, 0) scale(${s2.toFixed(4)}) rotate(${r2.toFixed(2)}deg)`;
            prod2Ref.current.style.opacity = op2.toFixed(3);
            prod2Ref.current.style.filter = blur2 > 0.25 && op2 > 0.01 ? `blur(${blur2.toFixed(1)}px)` : 'none';
          }
          if (shadow2Ref.current) {
            const sh2 = smoothstep(0.32, 0.84, t12) * (1 - smoothstep(0.18, 0.7, t23));
            shadow2Ref.current.style.opacity = sh2.toFixed(3);
          }
          if (annot2Ref.current) {
            const a2 = smoothstep(0.45, 0.92, t12) * (1 - smoothstep(0.05, 0.45, t23));
            annot2Ref.current.style.opacity = a2.toFixed(3);
            annot2Ref.current.style.transform = `translate3d(0, ${((1 - smoothstep(0.45, 0.92, t12)) * 18).toFixed(1)}px, 0)`;
          }

          // Product 3 (Oil): enters with motion blur -> sharp focus, then scales smoothly into final fan center
          if (prod3Ref.current) {
            const in3 = smoothstep(0.16, 0.86, t23);
            const s3 = lerp(0.82, 1, in3) * lerp(1, 0.84, tr);
            const y3 = (1 - in3) * 60;
            const r3 = lerp(PRODUCTS[2].rotation - 8, PRODUCTS[2].rotation, in3) * (1 - tr);
            const blur3 = (1 - in3) * 16;
            const op3 = smoothstep(0.14, 0.58, t23) * (1 - smoothstep(0.05, 0.45, tr));
            prod3Ref.current.style.transform = `translate3d(0, ${y3.toFixed(1)}px, 0) scale(${s3.toFixed(4)}) rotate(${r3.toFixed(2)}deg)`;
            prod3Ref.current.style.opacity = op3.toFixed(3);
            prod3Ref.current.style.filter = blur3 > 0.25 && op3 > 0.01 ? `blur(${blur3.toFixed(1)}px)` : 'none';
          }
          if (shadow3Ref.current) {
            const sh3 = smoothstep(0.32, 0.84, t23) * (1 - smoothstep(0.0, 0.35, tr));
            shadow3Ref.current.style.opacity = sh3.toFixed(3);
          }
          if (annot3Ref.current) {
            const a3 = smoothstep(0.45, 0.92, t23) * (1 - smoothstep(0.0, 0.25, tr));
            annot3Ref.current.style.opacity = a3.toFixed(3);
            annot3Ref.current.style.transform = `translate3d(0, ${((1 - smoothstep(0.45, 0.92, t23)) * 18).toFixed(1)}px, 0)`;
          }

          // 4) Final collection fan reveal
          if (revealRef.current) {
            const revOp = clamp01(tr / 0.35);
            revealRef.current.style.opacity = revOp.toFixed(3);
            revealRef.current.style.pointerEvents = tr > 0.25 ? 'auto' : 'none';
          }
          if (revealHeadRef.current) {
            const hy = (1 - clamp01(tr / 0.65)) * 42;
            revealHeadRef.current.style.transform = `translate3d(0, ${hy.toFixed(1)}px, 0)`;
          }
          if (revealCtaRef.current) {
            const cp = clamp01((tr - 0.25) / 0.6);
            revealCtaRef.current.style.opacity = cp.toFixed(3);
            revealCtaRef.current.style.transform = `translate3d(0, ${((1 - cp) * 28).toFixed(1)}px, 0)`;
          }
          if (fanLeftRef.current) {
            fanLeftRef.current.style.transform = `translate3d(${(-tr * 74).toFixed(2)}%, ${(tr * 8).toFixed(2)}%, 0) rotate(${(-tr * 16).toFixed(2)}deg) scale(${lerp(0.7, 0.88, tr).toFixed(3)})`;
          }
          if (fanRightRef.current) {
            fanRightRef.current.style.transform = `translate3d(${(tr * 74).toFixed(2)}%, ${(tr * 8).toFixed(2)}%, 0) rotate(${(tr * 16).toFixed(2)}deg) scale(${lerp(0.7, 0.84, tr).toFixed(3)})`;
          }
          if (fanCenterRef.current) {
            fanCenterRef.current.style.transform = `translate3d(0, ${(tr * 2).toFixed(2)}%, 0) scale(${lerp(0.9, 1.03, tr).toFixed(3)})`;
          }

          // 5) Discrete UI state updates ONLY on boundary crossings
          const nextHint = p < 0.08;
          if (nextHint !== hintRef.current) {
            hintRef.current = nextHint;
            setShowScrollHint(nextHint);
          }

          const nextCol = p >= 0.86;
          if (nextCol !== colRef.current) {
            colRef.current = nextCol;
            setIsCollectionPhase(nextCol);
          }

          let nextIdx = 0;
          if (t23 >= 0.5) nextIdx = 2;
          else if (t12 >= 0.5) nextIdx = 1;
          if (nextIdx !== activeIdxRef.current) {
            activeIdxRef.current = nextIdx;
            setActiveIndex(nextIdx);
          }
        },
      });
    }, containerRef);

    // Subtle pointer parallax via GSAP quickTo (desktop mouse only)
    const setHeadX1 = head1Ref.current ? gsap.quickTo(head1Ref.current, 'x', { duration: 0.6, ease: 'power2.out' }) : null;
    const setHeadY1 = head1Ref.current ? gsap.quickTo(head1Ref.current, 'y', { duration: 0.6, ease: 'power2.out' }) : null;
    const setHeadX2 = head2Ref.current ? gsap.quickTo(head2Ref.current, 'x', { duration: 0.6, ease: 'power2.out' }) : null;
    const setHeadY2 = head2Ref.current ? gsap.quickTo(head2Ref.current, 'y', { duration: 0.6, ease: 'power2.out' }) : null;
    const setHeadX3 = head3Ref.current ? gsap.quickTo(head3Ref.current, 'x', { duration: 0.6, ease: 'power2.out' }) : null;
    const setHeadY3 = head3Ref.current ? gsap.quickTo(head3Ref.current, 'y', { duration: 0.6, ease: 'power2.out' }) : null;

    const handlePointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth - 0.5) * -14;
      const ny = (e.clientY / window.innerHeight - 0.5) * -10;
      setHeadX1?.(nx); setHeadY1?.(ny);
      setHeadX2?.(nx); setHeadY2?.(ny);
      setHeadX3?.(nx); setHeadY3?.(ny);
    };
    window.addEventListener('pointermove', handlePointer, { passive: true });

    // Smooth anchor links via Lenis
    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!target) return;
      const id = target.getAttribute('href');
      if (!id || id === '#') return;
      const el = document.querySelector(id);
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el as HTMLElement, { duration: 1.1 });
      }
    };
    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      window.removeEventListener('pointermove', handlePointer);
      ctx.revert();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToProgress = (targetProgress: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = containerRef.current.offsetHeight - window.innerHeight;
    const targetY = docTop + scrollable * targetProgress;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.15 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const activeTheme = useMemo(() => {
    if (isCollectionPhase) {
      return {
        text: FINAL_REVEAL.textColor,
        accent: FINAL_REVEAL.accentColor,
        bg: FINAL_REVEAL.bgColor,
      };
    }
    const p = PRODUCTS[activeIndex];
    return { text: p.textColor, accent: p.accentColor, bg: p.bgColor };
  }, [activeIndex, isCollectionPhase]);

  if (reducedMotion) {
    const p = PRODUCTS[activeIndex];
    return (
      <section
        className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden px-[5vw] py-6"
        style={{ backgroundColor: p.bgColor, color: p.textColor }}
      >
        <header className="relative z-40 flex items-center justify-between">
          <a href="#top" className="font-display text-2xl tracking-tight">
            Dr Monalis
          </a>
          <a
            href="#collection"
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 font-body text-sm font-semibold text-white"
            style={{ backgroundColor: p.textColor }}
          >
            Shop Now <ArrowUpRight className="h-4 w-4" />
          </a>
        </header>

        <div className="relative flex flex-1 flex-col items-center justify-center py-8 text-center">
          <h1 className="font-display text-5xl uppercase leading-none sm:text-7xl">
            {p.topWord} {p.bottomWord}
          </h1>
          <img
            src={p.image}
            alt={p.name}
            className="my-6 h-[46svh] max-h-[440px] w-auto object-contain"
          />
          <p className="font-body text-sm font-medium opacity-80">
            {p.subtitle} · {p.volume}
          </p>
        </div>

        <div className="relative z-40 flex items-center justify-between">
          <span className="font-body text-sm font-semibold tabular-nums">
            {p.indexLabel} / 03
          </span>
          <div className="flex items-center gap-3">
            {PRODUCTS.map((prod, idx) => (
              <button
                key={prod.id}
                type="button"
                aria-label={`View ${prod.name}`}
                onClick={() => setActiveIndex(idx)}
                className="h-6 w-6 rounded-full border-2"
                style={{
                  backgroundColor: prod.accentColor,
                  borderColor: idx === activeIndex ? prod.textColor : 'transparent',
                }}
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="top"
      ref={containerRef}
      className="relative w-full"
      style={{ height: '460svh' }}
      aria-label="Dr Monalis Product Showcase"
    >
      {/* Sticky 100svh viewport stage */}
      <div
        ref={stickyRef}
        className="sticky top-0 h-[100svh] w-full overflow-hidden"
        style={{ contain: 'layout paint style' }}
      >
        {/* Scene 1: Blemish Defense Serum (Base layer) */}
        <div className="absolute inset-0 z-10">
          <SceneContent
            product={PRODUCTS[0]}
            productRef={prod1Ref}
            headlineRef={head1Ref}
            annotationRef={annot1Ref}
            stickerId={`${uid}-s1`}
            isFirst
          />
        </div>

        {/* Scene 2: Ceramide Barrier Cream (GPU counter-translated curtain — product floats ABOVE the seam!) */}
        <div
          ref={curtain12OuterRef}
          className="absolute inset-0 z-20 overflow-hidden will-change-transform"
          style={{ transform: 'translate3d(0, -100%, 0)' }}
        >
          <div
            ref={curtain12InnerRef}
            className="absolute inset-0 will-change-transform"
            style={{ transform: 'translate3d(0, 100%, 0)' }}
          >
            <SceneContent
              product={PRODUCTS[1]}
              productRef={prod2Ref}
              headlineRef={head2Ref}
              annotationRef={annot2Ref}
              stickerId={`${uid}-s2`}
              omitProduct
            />
          </div>
        </div>
        <LiquidDripEdge color={PRODUCTS[1].bgColor} forwardRef={drip12Ref} zIndex={21} />
        <RevealProductStage
          product={PRODUCTS[1]}
          productRef={prod2Ref}
          shadowRef={shadow2Ref}
          zIndex={22}
        />

        {/* Scene 3: Botanical Scalp Oil (GPU counter-translated curtain — product floats ABOVE the seam!) */}
        <div
          ref={curtain23OuterRef}
          className="absolute inset-0 z-30 overflow-hidden will-change-transform"
          style={{ transform: 'translate3d(0, -100%, 0)' }}
        >
          <div
            ref={curtain23InnerRef}
            className="absolute inset-0 will-change-transform"
            style={{ transform: 'translate3d(0, 100%, 0)' }}
          >
            <SceneContent
              product={PRODUCTS[2]}
              productRef={prod3Ref}
              headlineRef={head3Ref}
              annotationRef={annot3Ref}
              stickerId={`${uid}-s3`}
              omitProduct
            />
          </div>
        </div>
        <LiquidDripEdge color={PRODUCTS[2].bgColor} forwardRef={drip23Ref} zIndex={31} />
        <RevealProductStage
          product={PRODUCTS[2]}
          productRef={prod3Ref}
          shadowRef={shadow3Ref}
          zIndex={32}
        />

        {/* Scene 4: Final Collection Fan Reveal */}
        <div
          ref={revealRef}
          className="absolute inset-0 z-40 flex flex-col items-center justify-between overflow-hidden px-[5vw] py-20 will-change-[opacity] md:py-24"
          style={{
            backgroundColor: FINAL_REVEAL.bgColor,
            opacity: 0,
            pointerEvents: 'none',
          }}
        >
          <DecorativeLayer
            textColor={FINAL_REVEAL.textColor}
            accentColor={FINAL_REVEAL.accentColor}
            compact
          />

          <div ref={revealHeadRef} className="relative z-20 text-center will-change-transform">
            <p className="font-script text-2xl font-bold text-[#9C7A54] md:text-3xl">
              The Complete Trio
            </p>
            <h2
              className="font-display mt-1 uppercase leading-[0.88] tracking-[-0.02em]"
              style={{
                color: FINAL_REVEAL.textColor,
                fontSize: 'clamp(2.8rem, 7.6vw, 6.8rem)',
              }}
            >
              {FINAL_REVEAL.headline}
            </h2>
          </div>

          {/* Symmetrical 3-product fan arrangement */}
          <div className="relative z-10 flex w-full max-w-[980px] flex-1 items-center justify-center">
            <div className="relative h-[44svh] w-[min(44svh,360px)] md:h-[50svh] md:w-[min(50svh,420px)]">
              <div
                ref={fanLeftRef}
                className="absolute inset-0 flex items-center justify-center will-change-transform"
                style={{ zIndex: 10 }}
              >
                <img
                  src={PRODUCTS[0].image}
                  alt={PRODUCTS[0].name}
                  className="h-full w-full select-none object-contain"
                  draggable={false}
                />
              </div>

              <div
                ref={fanRightRef}
                className="absolute inset-0 flex items-center justify-center will-change-transform"
                style={{ zIndex: 15 }}
              >
                <img
                  src={PRODUCTS[1].image}
                  alt={PRODUCTS[1].name}
                  className="h-full w-full select-none object-contain"
                  draggable={false}
                />
              </div>

              <div
                ref={fanCenterRef}
                className="absolute inset-0 flex items-center justify-center will-change-transform"
                style={{ zIndex: 25 }}
              >
                <img
                  src={PRODUCTS[2].image}
                  alt={PRODUCTS[2].name}
                  className="h-full w-full select-none object-contain"
                  draggable={false}
                />
              </div>

              <div
                className="product-shadow absolute -bottom-[2%] left-1/2 h-[7%] w-[150%] -translate-x-1/2 rounded-full"
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            ref={revealCtaRef}
            className="relative z-20 flex flex-col items-center gap-3 text-center will-change-transform"
            style={{ opacity: 0 }}
          >
            <p className="max-w-md font-body text-sm font-medium text-[#5A4F44] md:text-[15px]">
              {FINAL_REVEAL.subline}
            </p>
            <a
              href="#collection"
              className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#2D2620] px-7 py-3.5 font-body text-sm font-semibold text-[#FAF6F0] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#433930]"
            >
              {FINAL_REVEAL.ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Minimal Transparent Persistent Navigation Bar */}
        <header className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between px-[5vw] py-5 md:py-6">
          <a
            href="#top"
            className="font-display text-[1.45rem] tracking-tight transition-colors duration-300 md:text-[1.7rem]"
            style={{ color: activeTheme.text }}
          >
            Dr Monalis
          </a>

          <nav className="hidden items-center gap-9 md:flex" aria-label="Primary navigation">
            {[
              { label: 'Formulas', href: '#collection' },
              { label: 'Our Story', href: '#story' },
              { label: 'Find Us', href: '#stockists' },
            ].map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="font-body text-sm font-semibold transition-opacity hover:opacity-65"
                style={{ color: activeTheme.text }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <a
            href="#collection"
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 font-body text-xs font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 md:px-6 md:py-3 md:text-sm"
            style={{ backgroundColor: activeTheme.text }}
          >
            Shop Now
            <ArrowUpRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
          </a>
        </header>

        {/* Bottom Chrome Controls */}
        <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-50 flex items-end justify-between px-[5vw] pb-6 md:pb-8">
          <div className="flex items-center gap-2">
            <span
              className="font-body text-sm font-bold tabular-nums transition-colors duration-200 md:text-[15px]"
              style={{ color: activeTheme.text }}
            >
              {isCollectionPhase ? 'ALL' : PRODUCTS[activeIndex].indexLabel}
            </span>
            <span
              className="font-body text-xs font-medium opacity-55 md:text-sm"
              style={{ color: activeTheme.text }}
            >
              / 03
            </span>
          </div>

          <button
            type="button"
            onClick={() => scrollToProgress(PRODUCTS[1].restProgress)}
            className="pointer-events-auto flex flex-col items-center gap-0.5 transition-opacity duration-300 hover:opacity-75"
            style={{
              color: activeTheme.text,
              opacity: showScrollHint ? 1 : 0,
              pointerEvents: showScrollHint ? 'auto' : 'none',
            }}
            aria-label="Scroll to next product"
          >
            <span className="font-script text-xl font-bold leading-none md:text-2xl">
              Scroll to discover
            </span>
            <ScrollDownArrow color={activeTheme.text} />
          </button>

          <div
            className="pointer-events-auto flex items-center gap-2.5 md:gap-3"
            role="tablist"
            aria-label="Select product"
          >
            {PRODUCTS.map((prod, idx) => {
              const isSelected = !isCollectionPhase && idx === activeIndex;
              return (
                <button
                  key={prod.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Jump to ${prod.name}`}
                  title={prod.name}
                  onClick={() => scrollToProgress(prod.restProgress)}
                  className="relative flex h-7 w-7 items-center justify-center rounded-full border transition-transform duration-200 hover:scale-110"
                  style={{
                    borderColor: isSelected ? activeTheme.text : 'transparent',
                  }}
                >
                  <span
                    className="h-4.5 w-4.5 rounded-full border"
                    style={{
                      backgroundColor: prod.accentColor,
                      borderColor: 'rgba(0,0,0,0.14)',
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
