import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Heart } from 'lucide-react';
import { FalxLogo } from './FalxLogo';

const SLIDES = [
  {
    title: 'Share Everything.',
    description: 'Create beautiful memories and share special moments together.',
    image: '/src/assets/images/onboarding_share_moments_1796850850648.jpg',
    fallbackAccent: 'from-[#FF477E]/30 to-[#211638]',
  },
  {
    title: 'Discover Each Other.',
    description: 'Play fun games, answer questions and discover how well you know your partner.',
    image: '/src/assets/images/onboarding_discover_each_other_1796850849736.jpg',
    fallbackAccent: 'from-[#8D4DE8]/30 to-[#211638]',
  },
  {
    title: 'Your Private World.',
    description: 'A special space designed for two people.',
    image: '/src/assets/images/onboarding_private_world_1796850850682.jpg',
    fallbackAccent: 'from-[#FF477E]/25 via-[#8D4DE8]/25 to-[#101022]',
  },
];

export const OnboardingScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const current = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) onComplete();
    else setStep((s) => s + 1);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (delta < -45 && step < SLIDES.length - 1) setStep((s) => s + 1);
    if (delta > 45 && step > 0) setStep((s) => s - 1);
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="min-h-dvh bg-gradient-to-b from-[#101022] via-[#15112B] to-[#211638] text-[#FFF7FA] flex flex-col justify-between p-5 sm:p-8"
    >
      {/* Top Bar */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between pt-safe">
        <FalxLogo size="sm" />
        <button
          type="button"
          onClick={onComplete}
          className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#AAA6B7] hover:text-[#FFF7FA] transition-colors"
        >
          Skip
        </button>
      </div>

      {/* Main Slide Area */}
      <div className="max-w-3xl w-full mx-auto my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-[4/3] w-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#181330]"
            >
              {!failedImages[step] ? (
                <img
                  src={current.image}
                  alt={current.title}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, [step]: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className={`w-full h-full bg-gradient-to-br ${current.fallbackAccent} flex flex-col items-center justify-center p-6 text-center`}
                >
                  <Heart className="w-12 h-12 text-[#FF477E] mb-3" />
                  <p className="font-display text-lg text-[#FFF7FA]">{current.title}</p>
                </div>
              )}
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#101022]/65 via-transparent to-transparent pointer-events-none"
                aria-hidden="true"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left">
          <AnimatePresence mode="wait">
            <motion.div
              key={`copy-${step}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24 }}
            >
              <p className="text-xs font-medium tracking-widest uppercase text-[#FF477E]">
                0{step + 1} / 03
              </p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#FFF7FA] leading-tight">
                {current.title}
              </h1>
              <p className="mt-3 text-base text-[#AAA6B7] leading-relaxed max-w-md">
                {current.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Progress Dots */}
          <div className="mt-6 flex items-center gap-2" role="tablist" aria-label="Onboarding steps">
            {SLIDES.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                aria-selected={idx === step}
                onClick={() => setStep(idx)}
                className="min-h-[40px] px-1 flex items-center justify-center"
              >
                <span
                  className={`h-2 rounded-full transition-all duration-200 ${
                    idx === step
                      ? 'w-7 bg-gradient-to-r from-[#FF477E] to-[#8D4DE8]'
                      : 'w-2 bg-white/20 hover:bg-white/35'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="max-w-3xl w-full mx-auto pb-safe flex items-center justify-between gap-4">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="min-h-[48px] px-5 rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-[#FFF7FA] hover:bg-white/10 transition-colors"
          >
            Back
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handleNext}
          className="flex-1 sm:flex-initial sm:min-w-[210px] min-h-[50px] px-6 rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] shadow-lg shadow-[#FF477E]/25 inline-flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all"
        >
          <span>{isLast ? 'Get Started' : 'Next'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
