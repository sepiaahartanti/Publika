import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { DottedSwirlCorner, PUBLIKA_LOGO_PATH, WroughtIronBorder } from './WhimsyDecorations';

export function SplashScreen({ onContinue }: { onContinue: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onContinue();
    }, 2400);
    return () => clearTimeout(timer);
  }, [onContinue]);

  return (
    <div
      onClick={onContinue}
      className="min-h-screen w-full bg-[#FCFFE0] relative flex flex-col justify-between overflow-hidden cursor-pointer select-none"
    >
      {/* Top Bar Area with consistent top-left logo & corner flourishes */}
      <div className="relative z-10 flex items-start justify-between px-4 pt-4">
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-2.5"
        >
          <img
            src={PUBLIKA_LOGO_PATH}
            alt="Logo Publika"
            className="w-12 h-12 rounded-full object-cover shadow-md border-2 border-[#B5175E]/20"
          />
        </motion.div>
      </div>

      {/* Top Corner Pink Dotted Swirl Ornaments matching mockup */}
      <DottedSwirlCorner
        color="#E84C98"
        className="w-36 sm:w-44 absolute top-0 left-0 opacity-85"
      />
      <DottedSwirlCorner
        color="#E84C98"
        flip
        className="w-36 sm:w-44 absolute top-0 right-0 opacity-85"
      />

      {/* Center Typography matching mockup */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center -mt-8">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center"
        >
          <p className="font-welcome text-4xl sm:text-5xl text-[#B5175E] leading-tight mb-1">
            Selamat Datang!
          </p>
          <h1 className="font-hellprint text-5xl sm:text-7xl tracking-wider text-[#B5175E] drop-shadow-sm">
            PUBLIKA
          </h1>
          <p className="font-silverstone text-sm sm:text-base text-[#7A3155] mt-4 max-w-xs">
            Atur jadwal, kolaborasi tim, dan publikasikan kontenmu dengan ceria.
          </p>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation();
              onContinue();
            }}
            className="mt-7 font-bwp text-lg px-7 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] shadow-lg shadow-[#B5175E]/25 hover:bg-[#9E1251] transition-colors cursor-pointer"
          >
            Ketuk untuk Mulai
          </motion.button>
        </motion.div>
      </div>

      {/* Bottom Ornamental Wrought-Iron Border */}
      <div className="relative z-10 w-full">
        <WroughtIronBorder color="#B5175E" />
      </div>
    </div>
  );
}
