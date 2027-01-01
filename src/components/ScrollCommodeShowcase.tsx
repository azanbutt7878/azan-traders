import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppRoute } from '../types.ts';

interface ScrollCommodeShowcaseProps {
  onNavigate: (route: AppRoute) => void;
}

const IMG_FRONT = '/src/assets/images/commode_angle_front_1798796750861.jpg';
const IMG_SIDE = '/src/assets/images/commode_angle_side_1798796751142.jpg';
const IMG_OPEN = '/src/assets/images/commode_angle_open_1798796750404.jpg';

const CHAPTERS = [
  {
    index: '01',
    kicker: 'Wall-Hung Form',
    title: 'Verona Rimless Series',
    body: 'Scroll to turn the Verona Wall-Hung Commode through studio angles. Sculpted in glazed vitreous china with brushed champagne brass hinge detail.',
  },
  {
    index: '02',
    kicker: 'Architectural Profile',
    title: 'Concealed. Clean. Effortless.',
    body: 'Its tapered floating silhouette keeps bathroom floors completely clear, bringing calm visual symmetry to modern Pakistani interiors.',
  },
  {
    index: '03',
    kicker: 'Rimless Hygiene',
    title: 'Open Rimless Interior',
    body: 'Soft-close quick-release lid reveals an unbroken glazed bowl engineered for quieter, water-saving tornado flushing and effortless care.',
  },
] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function ScrollCommodeShowcase({ onNavigate }: ScrollCommodeShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const img1Ref = useRef<HTMLImageElement>(null);
  const img2Ref = useRef<HTMLImageElement>(null);
  const img3Ref = useRef<HTMLImageElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const chapterRef = useRef(0);
  const [chapterIndex, setChapterIndex] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const img1 = img1Ref.current;
    const img2 = img2Ref.current;
    const img3 = img3Ref.current;
    const progressBar = progressBarRef.current;
    if (!section || !stage || !img1 || !img2 || !img3) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let current = 0;
    let target = 0;
    let running = false;

    const applyTransforms = (p: number) => {
      // Overall commode stage glide: subtly rotates, scales, and descends into next section
      const glideY = (p - 0.15) * 96 - 12; // glides smoothly downward as user scrolls
      const stageScale = p < 0.7 ? 0.96 + Math.sin(p * Math.PI * 0.7) * 0.08 : 1.03 - (p - 0.7) * 0.36;
      const stageRotateZ = Math.sin(p * Math.PI * 2) * 1.4;
      const stageShiftX = Math.sin(p * Math.PI) * 12;
      stage.style.transform = `translate3d(${stageShiftX.toFixed(1)}px, ${glideY.toFixed(1)}px, 0) scale(${stageScale.toFixed(4)}) rotateZ(${stageRotateZ.toFixed(2)}deg)`;

      // Frame 1: Front 3/4 view (0 -> 0.42)
      const out1 = smoothstep(0.24, 0.44, p);
      const op1 = 1 - out1;
      const ry1 = out1 * 22;
      img1.style.opacity = op1.toFixed(3);
      img1.style.transform = `perspective(1200px) rotateY(${ry1.toFixed(2)}deg) scale(${(1 - out1 * 0.04).toFixed(4)})`;

      // Frame 2: Clean side profile (0.24 -> 0.72)
      const in2 = smoothstep(0.22, 0.42, p);
      const out2 = smoothstep(0.56, 0.74, p);
      const op2 = in2 * (1 - out2);
      const ry2 = (1 - in2) * -22 + out2 * 20;
      img2.style.opacity = op2.toFixed(3);
      img2.style.transform = `perspective(1200px) rotateY(${ry2.toFixed(2)}deg) scale(${(0.96 + in2 * 0.04 - out2 * 0.04).toFixed(4)})`;

      // Frame 3: Elevated open-lid rimless interior (0.56 -> 1.0)
      const in3 = smoothstep(0.54, 0.74, p);
      const op3 = in3;
      const ry3 = (1 - in3) * -20;
      const rx3 = (1 - in3) * 6;
      img3.style.opacity = op3.toFixed(3);
      img3.style.transform = `perspective(1200px) rotateY(${ry3.toFixed(2)}deg) rotateX(${rx3.toFixed(2)}deg) scale(${(0.96 + in3 * 0.05).toFixed(4)})`;

      if (progressBar) {
        progressBar.style.transform = `scaleX(${clamp(p, 0, 1).toFixed(4)})`;
      }
    };

    const tick = () => {
      if (mq.matches) {
        current = target;
        applyTransforms(current);
        running = false;
        return;
      }
      const diff = target - current;
      current += diff * 0.14;
      if (Math.abs(diff) < 0.001) {
        current = target;
        applyTransforms(current);
        running = false;
        return;
      }
      applyTransforms(current);
      rafId = window.requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      target = mq.matches ? 0 : clamp(-rect.top / scrollable, 0, 1);

      const nextChapter = target < 0.34 ? 0 : target < 0.67 ? 1 : 2;
      if (nextChapter !== chapterRef.current) {
        chapterRef.current = nextChapter;
        setChapterIndex(nextChapter);
      }

      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const active = CHAPTERS[chapterIndex];

  return (
    <section
      ref={sectionRef}
      aria-label="Scroll showcase of Verona Rimless Wall-Hung Commode"
      className="relative w-full min-h-[190vh] sm:min-h-[220vh] bg-[#F5F3ED] border-b border-[#C7D0CF]/70"
    >
      {/* Sticky full-viewport stage */}
      <div className="sticky top-0 h-[calc(100vh-4rem)] sm:h-screen w-full overflow-hidden flex items-center justify-center bg-[#EFE8D9]">
        {/* Soft vertical gradient blends seamlessly into Warm Ivory above and below */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#F5F3ED] to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#F5F3ED] to-transparent z-10"
        />

        {/* Photorealistic Scroll-Animated Commode Stack (60fps GPU-composited) */}
        <div className="relative w-full max-w-[600px] sm:max-w-[640px] lg:max-w-[680px] aspect-square flex items-center justify-center pointer-events-none select-none">
          <div
            ref={stageRef}
            className="relative w-full h-full will-change-transform"
          >
            <img
              ref={img1Ref}
              src={IMG_FRONT}
              alt="Verona Rimless Wall-Hung Commode front three-quarter angle"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{
                maskImage: 'radial-gradient(circle at 50% 50%, black 56%, transparent 94%)',
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 56%, transparent 94%)',
              }}
              className="absolute inset-0 w-full h-full object-contain will-change-[transform,opacity]"
            />
            <img
              ref={img2Ref}
              src={IMG_SIDE}
              alt="Verona Rimless Wall-Hung Commode side profile angle"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{
                opacity: 0,
                maskImage: 'radial-gradient(circle at 50% 50%, black 56%, transparent 94%)',
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 56%, transparent 94%)',
              }}
              className="absolute inset-0 w-full h-full object-contain will-change-[transform,opacity]"
            />
            <img
              ref={img3Ref}
              src={IMG_OPEN}
              alt="Verona Rimless Wall-Hung Commode with open lid showing rimless interior"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{
                opacity: 0,
                maskImage: 'radial-gradient(circle at 50% 50%, black 56%, transparent 94%)',
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 56%, transparent 94%)',
              }}
              className="absolute inset-0 w-full h-full object-contain will-change-[transform,opacity]"
            />
          </div>
        </div>

        {/* Calm Editorial Overlay */}
        <div className="absolute inset-0 z-20 w-full px-6 sm:px-10 lg:px-16 pt-24 sm:pt-28 pb-8 sm:pb-10 flex flex-col justify-between pointer-events-none">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-md">
              <p className="text-xs text-[#52605C]">
                {active.index} · {active.kicker}
              </p>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl lg:text-[34px] leading-[1.2] font-bold text-[#172D29] text-balance">
                {active.title}
              </h2>
            </div>

            <div className="hidden sm:flex items-center gap-3 text-[11px] uppercase tracking-[0.1em] text-[#52605C] tabular-nums pt-2">
              {CHAPTERS.map((c, idx) => (
                <span
                  key={c.index}
                  className={`pb-0.5 border-b transition-colors ${
                    idx === chapterIndex
                      ? 'text-[#172D29] font-semibold border-[#172D29]'
                      : 'text-[#52605C]/55 border-transparent'
                  }`}
                >
                  {c.index}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-2 sm:pb-4">
            <div className="max-w-sm space-y-3">
              <p className="text-xs sm:text-sm leading-relaxed text-[#52605C]">
                {active.body}
              </p>
              <div className="w-36 h-[2px] bg-[#C7D0CF]/70 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full w-full bg-[#172D29] origin-left will-change-transform"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pointer-events-auto">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'product', slug: 'verona-rimless-wall-hung-commode' })}
                className="h-10 px-5 bg-[#172D29] text-white text-xs font-semibold tracking-[0.06em] uppercase hover:bg-[#263C4A] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>View Verona Commode</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: 'commodes' })}
                className="h-10 px-5 border border-[#172D29]/35 bg-[#F5F3ED] text-[#172D29] text-xs font-semibold tracking-[0.06em] uppercase hover:border-[#172D29] transition-colors whitespace-nowrap cursor-pointer"
              >
                Shop All Commodes
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
