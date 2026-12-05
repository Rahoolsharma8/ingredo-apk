import React, { useEffect } from 'react';

/**
 * IngredoLogo - Crisp SVG emblem with the black circle/rect and stylized 'iN' mark
 */
export const IngredoLogo = ({ size = 36, className = "" }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 100 100" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg" 
    className={`inline-block shrink-0 ${className}`}
  >
    {/* 'i' Element */}
    <circle cx="28" cy="24" r="10" fill="#0f172a" />
    <rect x="20" y="42" width="16" height="42" rx="4" fill="#0f172a" />
    
    {/* 'N' in Filled Circle */}
    <circle cx="70" cy="50" r="34" fill="#0f172a" />
    <path 
      d="M54 74V26L74 58V26H86V74L66 42V74H54Z" 
      fill="white" 
    />
  </svg>
);

/**
 * IngredoFullLogo - Full lockup with SVG emblem + bold typographic wordmark
 */
export const IngredoFullLogo = ({ width = 260, className = "" }) => (
  <div className={`inline-flex flex-col items-center justify-center select-none ${className}`} style={{ width }}>
    {/* Top Emblem iN */}
    <svg viewBox="0 0 160 110" className="w-24 sm:w-28 h-auto overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* 'i' */}
      <circle cx="44" cy="22" r="14" fill="#0f172a" />
      <rect x="33" y="46" width="22" height="54" rx="5" fill="#0f172a" />
      
      {/* 'N' inside Circle */}
      <circle cx="106" cy="56" r="44" fill="#0f172a" />
      <path 
        d="M86 86V26L112 68V26H126V86L100 44V86H86Z" 
        fill="white" 
      />
    </svg>

    {/* Bottom Typographic Lockup INGREDO AI */}
    <div className="mt-3 flex items-center justify-center tracking-[0.14em] font-black text-slate-900 text-xl sm:text-2xl uppercase leading-none font-sans">
      <span className="font-extrabold tracking-tight">IN</span>
      <span className="font-black">GRE</span>
      <span className="relative inline-flex items-center justify-center mx-[0.5px]">
        <span>D</span>
      </span>
      <span className="relative inline-flex items-center justify-center mx-[1px]">
        <span>O</span>
        <span className="absolute w-1.5 h-1.5 bg-slate-900 rounded-full"></span>
      </span>
      <span className="ml-2 font-black text-emerald-600">AI</span>
    </div>
  </div>
);

/**
 * SplashScreen - Smooth launch screen with animated backdrop blur
 */
export const SplashScreen = ({ onFinish }) => {
  useEffect(() => {
    const timer = setTimeout(onFinish, 1800);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center overflow-hidden font-sans p-4 animate-in fade-in duration-300">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/10 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-500/10 rounded-full blur-[120px] animate-pulse delay-700"></div>
      <div className="relative flex flex-col items-center animate-in fade-in zoom-in duration-700">
        <IngredoFullLogo width={220} className="drop-shadow-sm mb-4" />
        <div className="text-center overflow-hidden">
          <p className="text-slate-900 font-black mt-2 tracking-widest text-xs uppercase animate-pulse">
            Smart Culinary Intelligence Engine
          </p>
        </div>
      </div>
    </div>
  );
};

export default IngredoLogo;
