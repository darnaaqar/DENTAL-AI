import {useState} from 'react';
import {motion, AnimatePresence} from 'motion/react';
import {X, ExternalLink, Globe, Shield, RefreshCw, MessageSquare, Phone, Calendar, MapPin} from 'lucide-react';
import {Tab} from '../types';
import doctorImage from '../assets/images/doctor_mustafa_uploaded.png';
import PWAInstallButton from './PWAInstallButton';

interface HomeProps {
  onNavigate: (tab: Tab, serviceId?: string) => void;
  locale: 'ar' | 'en';
  settings?: any;
  doctor?: any;
  services?: any[];
}

export default function Home({onNavigate, locale, settings, doctor, services}: HomeProps) {
  const isAr = locale === 'ar';
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // Helper to find service ID by keyword / icon in case Supabase has different UUIDs
  const findServiceId = (keywordEn: string, fallbackId: string) => {
    if (!services || services.length === 0) return fallbackId;
    const kw = keywordEn.toLowerCase();
    const found = services.find(s => 
      s.name_en?.toLowerCase().includes(kw) ||
      s.name_ar?.toLowerCase().includes(kw) ||
      s.icon?.toLowerCase().includes(kw) ||
      s.short_desc_en?.toLowerCase().includes(kw)
    ) || services.find(s => s.id === fallbackId);
    return found ? found.id : fallbackId;
  };


  return (
    <div className="relative flex-1 w-full px-4 sm:px-6 pt-4 pb-8 overflow-y-auto overflow-x-hidden no-scrollbar scroll-smooth bg-[radial-gradient(ellipse_at_top,rgba(20,216,255,0.11)_0%,rgba(2,19,30,0.45)_45%,transparent_80%)]">
      {/* Absolute high-tech vector waves and subtle architectural grid */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 opacity-25">
        <svg className="absolute w-full h-[760px] top-0 left-0 text-[#14d8ff]" fill="none" viewBox="0 0 375 760" preserveAspectRatio="none">
          <path d="M-50,120 Q80,20 187,150 T425,90" stroke="currentColor" strokeWidth="1" />
          <path d="M-50,135 Q80,35 187,165 T425,105" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 4" />
          <path d="M-50,105 Q80,5 187,135 T425,75" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />

          <path d="M-50,360 C80,260 137,430 425,300" stroke="currentColor" strokeWidth="0.8" />
          <path d="M-50,375 C80,275 137,445 425,315" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" />

          <pattern id="home-bg-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.25" opacity="0.3" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#home-bg-grid)" />
        </svg>
      </div>

      <div className="relative z-10 max-w-lg mx-auto space-y-6">
        {/* Hero Header */}
        <motion.section
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45}}
          className="text-center space-y-2"
        >
          {/* Top-Center Stylized Outline Logo with radial halo */}
          <div className="relative flex justify-center mb-1">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-[#14d8ff]/15 blur-xl pointer-events-none"></div>
            <svg viewBox="0 0 100 100" className="relative w-[74px] h-[74px] drop-shadow-[0_0_14px_rgba(20,216,255,0.75)]">
              <path d="M 50 15 C 32 15, 23 20, 23 35 C 23 48, 30 55, 33 74 C 34 81, 41 83, 45 80 C 47 78, 50 76, 50 70 C 50 76, 53 78, 55 80 C 59 83, 66 81, 67 74 C 70 55, 77 48, 77 35 C 77 20, 68 15, 50 15 Z" fill="none" stroke="#14d8ff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 68 15 L 70 19 L 74 21 L 70 23 L 68 27 L 66 23 L 62 21 L 66 19 Z" fill="#14d8ff" />
              <path d="M 74 28 L 75 30 L 77 31 L 75 32 L 74 34 L 73 32 L 71 31 L 73 30 Z" fill="#14d8ff" />
              <path d="M 22 68 A 32 12 0 0 0 78 68" fill="none" stroke="#14d8ff" strokeWidth="1.5" strokeDasharray="3,3" className="opacity-70" />
            </svg>
          </div>

          <h1 className="text-[26px] leading-tight font-extrabold text-white tracking-wide">
            {doctor?.full_name_ar || 'د. مصطفى الرفاعي'}
          </h1>
          <h2 className="text-lg font-extrabold bg-gradient-to-r from-[#83ecff] via-[#14d8ff] to-[#aeecff] bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(20,216,255,0.45)]">
            {doctor?.full_name_en || 'Dr. Mustafa Al-Rifaie'}
          </h2>

          {/* Symmetric subtitle rows with refined hairline dividers */}
          <div className="flex flex-col items-center gap-1 pt-0.5">
            <div className="flex items-center justify-center gap-3">
              <span className="w-8 h-[1px] bg-gradient-to-r from-transparent to-[#14d8ff]/70"></span>
              <span className="text-xs sm:text-sm font-bold text-[#e6f6fa] tracking-wide">
                {doctor?.title_ar || 'طب وتجميل الأسنان'}
              </span>
              <span className="w-8 h-[1px] bg-gradient-to-l from-transparent to-[#14d8ff]/70"></span>
            </div>
            <div className="flex items-center justify-center gap-2 text-[10px] text-[#8ea0a6] font-semibold tracking-[0.18em] uppercase">
              <span className="w-5 h-[1px] bg-gradient-to-r from-transparent to-[#14d8ff]/35"></span>
              <span>{doctor?.title_en || 'Dental Care & Aesthetics'}</span>
              <span className="w-5 h-[1px] bg-gradient-to-l from-transparent to-[#14d8ff]/35"></span>
            </div>
          </div>
        </motion.section>

        {/* Interactive 3D Holographic Stage */}
        <section className="relative h-[358px] w-full flex items-center justify-center overflow-hidden rounded-3xl">
          {/* HUD Scan Effect Container - Interactive Trigger Layer */}
          <motion.div
            id="hud-trigger-layer"
            onClick={() => setIsPopupOpen(true)}
            animate={{
              boxShadow: [
                'inset 0 0 24px rgba(20,216,255,0.08), 0 0 14px rgba(20,216,255,0.12)',
                'inset 0 0 44px rgba(20,216,255,0.22), 0 0 30px rgba(20,216,255,0.32)',
                'inset 0 0 24px rgba(20,216,255,0.08), 0 0 14px rgba(20,216,255,0.12)'
              ],
              borderColor: [
                'rgba(20,216,255,0.2)',
                'rgba(20,216,255,0.52)',
                'rgba(20,216,255,0.2)'
              ]
            }}
            transition={{duration: 3.2, repeat: Infinity, ease: "easeInOut"}}
            className="absolute inset-0 rounded-3xl border border-[#14d8ff]/20 bg-gradient-to-b from-[#041a26]/55 via-[#021018]/30 to-[#041a26]/65 hover:bg-[#14d8ff]/[0.06] active:bg-[#14d8ff]/10 cursor-pointer pointer-events-auto transition-colors duration-300 z-10 group overflow-hidden"
            title={isAr ? "اضغط لفتح البوابة الإلكترونية" : "Click to open digital portal"}
          >
            <div className="absolute inset-0 hud-scanline opacity-20 group-hover:opacity-40 transition-opacity duration-300 pointer-events-none"></div>
            <div className="scan-animation opacity-35 group-hover:opacity-65 rounded-3xl border border-[#14d8ff]/25 shadow-[inset_0_0_24px_rgba(20,216,255,0.14)] pointer-events-none transition-opacity duration-300">
              <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#14d8ff]/85 rounded-tl-lg"></span>
              <span className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#14d8ff]/85 rounded-tr-lg"></span>
              <span className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#14d8ff]/85 rounded-bl-lg"></span>
              <span className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#14d8ff]/85 rounded-br-lg"></span>
            </div>

            {/* Subtle Hover Tooltip */}
            <div className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-[#07151d]/95 border border-[#14d8ff]/45 px-3 py-1 rounded-full flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none shadow-[0_0_12px_rgba(20,216,255,0.3)] whitespace-nowrap">
              <Globe size={11} className="text-[#14d8ff] animate-spin-slow" />
              <span className="text-[10px] font-bold text-white tracking-wide">
                {isAr ? "زيارة موقع العيادة" : "Visit Clinical Website"}
              </span>
            </div>

            {/* Floating Quick Call Button */}
            <a
              href={`tel:${(settings?.phone || '+964661234567').replace(/\s+/g, '')}`}
              onClick={(e) => e.stopPropagation()}
              aria-label={isAr ? 'اتصال سريع بالعيادة' : 'Quick Call Clinic'}
              className="absolute bottom-3.5 right-3.5 z-40 pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] font-extrabold text-[11px] shadow-[0_4px_20px_rgba(20,216,255,0.5)] border border-white/45 hover:brightness-110 hover:scale-105 active:scale-95 transition-all duration-200"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#001f27]/50 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#001f27]"></span>
              </span>
              <Phone size={13} className="stroke-[2.5]" />
              <span>{isAr ? 'اتصال سريع' : 'Quick Call'}</span>
            </a>
          </motion.div>

          {/* Concentric glowing rings stage */}
          <div className="absolute bottom-5 w-full flex flex-col items-center justify-center pointer-events-none z-10">
            <div className="absolute w-[330px] h-14 rounded-full border border-[#14d8ff]/10"></div>
            <div className="absolute w-[280px] h-[34px] rounded-full border border-dashed border-[#14d8ff]/30"></div>
            <div className="absolute w-[240px] h-[30px] rounded-full border-2 border-[#14d8ff]/40 shadow-[0_0_20px_rgba(20,216,255,0.4)]"></div>
            <div className="absolute w-[190px] h-6 rounded-full bg-[#14d8ff]/25 blur-md"></div>

            {/* 3D Cylinder Platform */}
            <div className="relative w-[160px] h-10 flex flex-col items-center justify-start mt-4">
              <div className="absolute top-0 w-full h-5 rounded-full bg-gradient-to-b from-[#14d8ff] to-[#03d4ed]/40 border border-white/50 shadow-[0_0_25px_rgba(20,216,255,0.95),inset_0_1px_1px_rgba(255,255,255,0.5)] z-20">
                <div className="absolute inset-[3px] rounded-full bg-white/80 blur-[1px] shadow-[0_0_12px_rgba(20,216,255,0.9)]"></div>
              </div>
              <div className="absolute top-2 w-full h-5 bg-gradient-to-b from-[#03d4ed]/80 to-[#001f27]/90 border-x border-b border-[#14d8ff]/70 rounded-b-full shadow-[0_8px_16px_rgba(0,0,0,0.7)] z-10 flex items-center justify-around overflow-hidden px-5">
                <div className="w-[1.5px] h-2 bg-[#14d8ff] shadow-[0_0_4px_#14d8ff] opacity-80"></div>
                <div className="w-[1.5px] h-2 bg-[#14d8ff] shadow-[0_0_4px_#14d8ff] opacity-80"></div>
                <div className="w-[1.5px] h-2 bg-[#14d8ff] shadow-[0_0_4px_#14d8ff] opacity-80"></div>
                <div className="w-[1.5px] h-2 bg-[#14d8ff] shadow-[0_0_4px_#14d8ff] opacity-80"></div>
                <div className="w-[1.5px] h-2 bg-[#14d8ff] shadow-[0_0_4px_#14d8ff] opacity-80"></div>
              </div>
            </div>

            <div className="absolute bottom-5 w-36 h-24 bg-gradient-to-t from-[#14d8ff]/35 to-transparent blur-md rounded-full transform -translate-y-2"></div>
          </div>

          {/* Rotating Futuristic HUD Ring background */}
          <motion.div
            animate={{rotate: 360}}
            transition={{duration: 25, repeat: Infinity, ease: "linear"}}
            className="absolute w-[310px] h-[310px] flex items-center justify-center opacity-35 pointer-events-none z-0"
          >
            <svg viewBox="0 0 200 200" className="w-full h-full text-[#14d8ff] drop-shadow-[0_0_16px_rgba(20,216,255,0.45)]" fill="none">
              <circle cx="100" cy="100" r="94" stroke="currentColor" strokeWidth="1" strokeDasharray="8 6" />
              <circle cx="100" cy="100" r="82" stroke="currentColor" strokeWidth="1.5" strokeDasharray="36 14 10 14" />
              <circle cx="100" cy="100" r="68" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 5" opacity="0.75" />
              <path d="M100 2 V12 M100 188 V198 M2 100 H12 M188 100 H198" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </motion.div>

          {/* Part 5: Central Round Doctor Portrait -> About Screen */}
          <motion.button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate('about');
            }}
            animate={{
              y: [2, -6, 2],
              filter: [
                "drop-shadow(0 0 24px rgba(20,216,255,0.45))",
                "drop-shadow(0 0 42px rgba(20,216,255,0.75))",
                "drop-shadow(0 0 24px rgba(20,216,255,0.45))"
              ]
            }}
            transition={{duration: 4, repeat: Infinity, ease: "easeInOut"}}
            className="relative z-30 -mt-12 rounded-full cursor-pointer pointer-events-auto group hover:scale-105 active:scale-95 transition-transform duration-300 focus:outline-none"
            title={isAr ? "عن الدكتور مصطفى الرفاعي" : "About Dr. Mustafa Al-Rifaie"}
            aria-label={isAr ? "عن الدكتور مصطفى الرفاعي" : "About Dr. Mustafa Al-Rifaie"}
          >
            <img
              src={doctorImage}
              className="w-44 h-44 rounded-full border-4 border-[#14d8ff] shadow-[0_0_28px_rgba(20,216,255,0.7)] object-cover bg-[#14d8ff]/20 backdrop-blur-md group-hover:border-white transition-colors"
              alt={isAr ? "د. مصطفى الرفاعي" : "Dr. Mustafa Al-Rifaie"}
              referrerPolicy="no-referrer"
            />
            <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-[#001f27] bg-[#14d8ff] px-2.5 py-0.5 rounded-full shadow-[0_0_12px_rgba(20,216,255,0.65)] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              {isAr ? 'عن الدكتور' : 'About Doctor'}
            </span>
          </motion.button>

          {/* Parts 1-4: Floating Interactive Service Orbit Nodes */}
          <div className="absolute inset-0 pointer-events-none z-30">
            {/* Part 1 (Heart Tooth): Top Left -> Whitening */}
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('service-details', findServiceId('white', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea3'));
              }}
              animate={{y: [0, -6, 0]}}
              transition={{duration: 3.5, repeat: Infinity, delay: 0, ease: "easeInOut"}}
              className="absolute left-6 sm:left-8 top-[12%] w-[58px] h-[58px] bg-[#08151d]/90 border border-[#14d8ff]/55 rounded-full flex items-center justify-center shadow-[0_0_18px_rgba(20,216,255,0.38)] pointer-events-auto cursor-pointer hover:scale-110 hover:border-white/70 active:scale-95 transition-all duration-300 group"
              title={isAr ? "تبييض ورعاية الأسنان" : "Teeth Whitening"}
            >
              <svg viewBox="0 0 100 100" className="w-7 h-7 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="4">
                <path d="M 50 25 C 40 10, 15 10, 15 35 C 15 60, 50 85, 50 85 C 50 85, 85 60, 85 35 C 85 10, 60 10, 50 25 Z" strokeLinejoin="round" strokeLinecap="round" />
                <path d="M 50 35 C 43 35, 38 38, 38 45 C 38 52, 42 56, 44 64 C 44 67, 47 68, 49 67 C 50 66, 50 64, 50 62 C 50 64, 50 66, 51 67 C 53 68, 56 67, 56 64 C 58 56, 62 52, 62 45 C 62 38, 57 35, 50 35 Z" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <span className="absolute -bottom-5 text-[8px] font-bold text-[#14d8ff] bg-[#09151c]/95 px-2 py-0.5 rounded-full border border-[#14d8ff]/35 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {isAr ? 'تبييض' : 'Whitening'}
              </span>
            </motion.button>

            {/* Part 2 (Dental Implant): Bottom Left -> Implants */}
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('service-details', findServiceId('implant', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea1'));
              }}
              animate={{y: [0, 5, 0]}}
              transition={{duration: 4, repeat: Infinity, delay: 0.8, ease: "easeInOut"}}
              className="absolute left-4 sm:left-6 bottom-[27%] w-[58px] h-[58px] bg-[#08151d]/90 border border-[#14d8ff]/55 rounded-full flex items-center justify-center shadow-[0_0_18px_rgba(20,216,255,0.38)] pointer-events-auto cursor-pointer hover:scale-110 hover:border-white/70 active:scale-95 transition-all duration-300 group"
              title={isAr ? "زراعة الأسنان الرقمية" : "Dental Implants"}
            >
              <svg viewBox="0 0 100 100" className="w-7 h-7 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="4">
                <path d="M 50 20 C 38 20, 32 23, 32 35 C 32 45, 38 48, 42 56 C 45 56, 55 56, 58 56 C 62 48, 68 45, 68 35 C 68 23, 62 20, 50 20 Z" strokeLinejoin="round" />
                <path d="M 50 56 L 50 85" strokeWidth="5" strokeLinecap="round" />
                <path d="M 40 64 L 60 64" strokeWidth="4" strokeLinecap="round" />
                <path d="M 42 71 L 58 71" strokeWidth="4" strokeLinecap="round" />
                <path d="M 44 78 L 56 78" strokeWidth="4" strokeLinecap="round" />
              </svg>
              <span className="absolute -bottom-5 text-[8px] font-bold text-[#14d8ff] bg-[#09151c]/95 px-2 py-0.5 rounded-full border border-[#14d8ff]/35 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {isAr ? 'زراعة' : 'Implants'}
              </span>
            </motion.button>

            {/* Part 3 (Orthodontics Tooth): Top Right -> Aligners */}
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('service-details', findServiceId('aligner', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea4'));
              }}
              animate={{y: [0, -5, 0]}}
              transition={{duration: 3.8, repeat: Infinity, delay: 1.5, ease: "easeInOut"}}
              className="absolute right-6 sm:right-8 top-[12%] w-[58px] h-[58px] bg-[#08151d]/90 border border-[#14d8ff]/55 rounded-full flex items-center justify-center shadow-[0_0_18px_rgba(20,216,255,0.38)] pointer-events-auto cursor-pointer hover:scale-110 hover:border-white/70 active:scale-95 transition-all duration-300 group"
              title={isAr ? "تقويم الأسنان غير المرئي" : "Orthodontics"}
            >
              <svg viewBox="0 0 100 100" className="w-7 h-7 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="4">
                <path d="M 50 20 C 32 20, 23 25, 23 40 C 23 53, 30 60, 33 79 C 34 86, 41 88, 45 85 C 47 83, 50 81, 50 75 C 50 81, 53 81, 55 85 C 59 88, 66 86, 67 79 C 70 60, 77 53, 77 40 C 77 25, 68 20, 50 20 Z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M 23 44 C 35 46.5, 65 46.5, 77 44" stroke="#14d8ff" strokeWidth="3.5" strokeLinecap="round" />
                <rect x="44" y="40" width="12" height="10" rx="1.5" fill="#14d8ff" stroke="none" />
                <path d="M 50 36 L 50 54" stroke="#14d8ff" strokeWidth="2.5" />
                <rect x="31" y="39" width="8" height="8" rx="1" fill="#14d8ff" stroke="none" />
                <rect x="61" y="39" width="8" height="8" rx="1" fill="#14d8ff" stroke="none" />
              </svg>
              <span className="absolute -bottom-5 text-[8px] font-bold text-[#14d8ff] bg-[#09151c]/95 px-2 py-0.5 rounded-full border border-[#14d8ff]/35 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {isAr ? 'تقويم' : 'Aligners'}
              </span>
            </motion.button>

            {/* Part 4 (Sparkly Tooth): Bottom Right -> Veneers */}
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('service-details', findServiceId('veneer', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea2'));
              }}
              animate={{y: [0, 6, 0]}}
              transition={{duration: 4.2, repeat: Infinity, delay: 2.2, ease: "easeInOut"}}
              className="absolute right-4 sm:right-6 bottom-[27%] w-[58px] h-[58px] bg-[#08151d]/90 border border-[#14d8ff]/55 rounded-full flex items-center justify-center shadow-[0_0_18px_rgba(20,216,255,0.38)] pointer-events-auto cursor-pointer hover:scale-110 hover:border-white/70 active:scale-95 transition-all duration-300 group"
              title={isAr ? "الفينير وتصاميم الابتسامة" : "Veneers & Smile Design"}
            >
              <svg viewBox="0 0 100 100" className="w-7 h-7 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="4">
                <path d="M 50 20 C 32 20, 23 25, 23 40 C 23 53, 30 60, 33 79 C 34 86, 41 88, 45 85 C 47 83, 50 81, 50 75 C 50 81, 53 81, 55 85 C 59 88, 66 86, 67 79 C 70 60, 77 53, 77 40 C 77 25, 68 20, 50 20 Z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M 72 25 L 74 29 L 78 31 L 74 33 L 72 37 L 70 33 L 66 31 L 70 29 Z" fill="#14d8ff" stroke="none" />
              </svg>
              <span className="absolute -bottom-5 text-[8px] font-bold text-[#14d8ff] bg-[#09151c]/95 px-2 py-0.5 rounded-full border border-[#14d8ff]/35 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {isAr ? 'فينير' : 'Veneers'}
              </span>
            </motion.button>
          </div>
        </section>

        {/* Slogan */}
        <motion.section
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          transition={{delay: 0.25}}
          className="text-center space-y-1 px-2"
        >
          <p className="text-base sm:text-lg font-bold text-white tracking-wide">
            {settings?.slogan_ar || 'إبتسامة صحية.. مظهر أجمل.. حياة أفضل'}
          </p>
          <p className="text-xs sm:text-sm font-bold text-[#14d8ff] tracking-tight">
            {settings?.slogan_en || 'Healthy smile.. Beautiful look.. Better life'}
          </p>
          <div className="mx-auto w-24 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#14d8ff]/50 to-transparent pt-0.5"></div>
        </motion.section>

        {/* Category/Service Grid Section */}
        <section className="grid grid-cols-4 gap-2 sm:gap-3">
          {[
            {
              id: findServiceId('white', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea3'),
              labelAr: 'تبييض الأسنان',
              labelEn: 'Whitening',
              svg: (
                <svg viewBox="0 0 24 24" className="w-8 h-8 sm:w-9 sm:h-9 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 2C9 2 8 4 8 7c0 3 2 5 3 9.5.5 2.25 1 4.5 1 4.5s.5-2.25 1-4.5c1-4.5 3-6.5 3-9.5 0-3-1-5-4-5z" strokeLinejoin="round" />
                  <path d="M19 5l.5 1.5L21 7l-1.5.5L19 9l-.5-1.5L17 7l1.5-.5z" fill="#14d8ff" stroke="none" />
                  <path d="M5 12l.3.9.9.3-.9.3-.3.9-.3-.9-.9-.3.9-.3z" fill="#14d8ff" stroke="none" />
                </svg>
              )
            },
            {
              id: findServiceId('veneer', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea2'),
              labelAr: 'الفينير',
              labelEn: 'Veneers',
              svg: (
                <svg viewBox="0 0 24 24" className="w-8 h-8 sm:w-9 sm:h-9 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 2C9 2 8 4 8 7c0 3 2 5 3 9.5.5 2.25 1 4.5 1 4.5s.5-2.25 1-4.5c1-4.5 3-6.5 3-9.5 0-3-1-5-4-5z" strokeLinejoin="round" />
                  <path d="M9.5 3C7.5 5 7.5 9 8.5 12C9 13.5 10 15 11 16.5" stroke="#03d4ed" strokeWidth="1.2" strokeDasharray="2,2" />
                  <path d="M12 2.5 A 3.5 4.5 0 0 1 15.5 7 C 15.5 9 14.5 11 13.5 13" stroke="#14d8ff" strokeWidth={2} strokeLinecap="round" />
                </svg>
              )
            },
            {
              id: findServiceId('implant', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea1'),
              labelAr: 'زراعة الأسنان',
              labelEn: 'Implants',
              svg: (
                <svg viewBox="0 0 24 24" className="w-8 h-8 sm:w-9 sm:h-9 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 2C9 2 8 4 8 7c0 3 2 5 3 9.5l-.5.5" strokeLinejoin="round" />
                  <path d="M16 7c0-3-1-5-4-5" strokeLinejoin="round" />
                  <path d="M12 11v10M10 14h4M10 17h4M11 20h2" strokeLinecap="round" />
                </svg>
              )
            },
            {
              id: findServiceId('aligner', 'e18cb8f0-15cc-4cbe-b4db-996ff2505ea4'),
              labelAr: 'تقويم الأسنان',
              labelEn: 'Aligners',
              svg: (
                <svg viewBox="0 0 24 24" className="w-8 h-8 sm:w-9 sm:h-9 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 2C9 2 8 4 8 7c0 3 2 5 3 9.5.5 2.25 1 4.5 1 4.5s.5-2.25 1-4.5c1-4.5 3-6.5 3-9.5 0-3-1-5-4-5z" strokeLinejoin="round" />
                  <path d="M6 10c3 1.5 9 1.5 12 0" stroke="#14d8ff" strokeWidth={2} strokeLinecap="round" />
                  <rect x="11" y="9" width="2" height="3" fill="#14d8ff" stroke="none" />
                  <rect x="7.5" y="8" width="1.5" height="2.5" fill="#14d8ff" stroke="none" />
                  <rect x="15" y="8" width="1.5" height="2.5" fill="#14d8ff" stroke="none" />
                </svg>
              )
            }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate('service-details', item.id)}
              className="relative overflow-hidden flex flex-col items-center justify-between min-h-[108px] px-2 py-3.5 border border-[#14d8ff]/25 bg-gradient-to-b from-[#062233]/90 to-[#010d15]/95 rounded-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),0_8px_18px_rgba(0,0,0,0.65)] hover:border-[#14d8ff]/60 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(20,216,255,0.18)] active:scale-95 transition-all duration-300 cursor-pointer group"
            >
              <span className="absolute top-0 inset-x-3 h-[1px] bg-gradient-to-r from-transparent via-[#14d8ff]/60 to-transparent opacity-60 group-hover:opacity-100 transition-opacity"></span>
              <div className="w-11 h-11 rounded-xl bg-[#14d8ff]/[0.08] border border-[#14d8ff]/20 flex items-center justify-center filter drop-shadow-[0_0_8px_rgba(20,216,255,0.35)] group-hover:scale-105 transition-transform">
                {item.svg}
              </div>
              <div className="mt-2.5 text-center space-y-0.5">
                <span className="block text-[10.5px] sm:text-[11px] font-bold text-white leading-tight tracking-wide">
                  {item.labelAr}
                </span>
                <span className="block text-[8px] text-[#8fa2a8] uppercase leading-none font-semibold tracking-wider">
                  {item.labelEn}
                </span>
              </div>
            </button>
          ))}
        </section>

        {/* Quick Access Portals connecting Home to Services & Gallery */}
        <section className="grid grid-cols-2 gap-3">
          {/* Portal 1: All Services */}
          <button
            onClick={() => onNavigate('services')}
            className="relative overflow-hidden p-4 rounded-2xl border border-[#14d8ff]/25 bg-gradient-to-br from-[#081d29]/95 to-[#020c12]/95 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_20px_rgba(0,0,0,0.55)] hover:border-[#14d8ff]/60 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer flex flex-col justify-between text-start group"
          >
            <div className="flex items-center justify-between w-full mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#14d8ff]/12 border border-[#14d8ff]/35 flex items-center justify-center text-[#14d8ff] group-hover:scale-110 transition-transform shadow-[0_0_12px_rgba(20,216,255,0.18)]">
                <Globe size={19} />
              </div>
              <span className="text-[10px] font-bold text-[#14d8ff] bg-[#14d8ff]/10 px-2.5 py-0.5 rounded-full border border-[#14d8ff]/25">
                {services?.length || 4}+ {isAr ? 'خدمات' : 'Services'}
              </span>
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white group-hover:text-[#14d8ff] transition-colors">
                {isAr ? 'جميع الخدمات الطبية' : 'All Clinical Services'}
              </h3>
              <p className="text-[10.5px] text-[#8fa2a8] mt-1 leading-snug">
                {isAr ? 'تصفح التقنيات والعلاجات' : 'Explore treatments & tech'}
              </p>
            </div>
          </button>

          {/* Portal 2: Gallery & Transformations */}
          <button
            onClick={() => onNavigate('gallery')}
            className="relative overflow-hidden p-4 rounded-2xl border border-purple-400/25 bg-gradient-to-br from-[#121629]/95 to-[#040912]/95 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06),0_8px_20px_rgba(0,0,0,0.55)] hover:border-purple-400/60 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer flex flex-col justify-between text-start group"
          >
            <div className="flex items-center justify-between w-full mb-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/12 border border-purple-400/35 flex items-center justify-center text-purple-300 group-hover:scale-110 transition-transform shadow-[0_0_12px_rgba(168,85,247,0.2)]">
                <Shield size={19} />
              </div>
              <span className="text-[10px] font-bold text-purple-300 bg-purple-500/12 px-2.5 py-0.5 rounded-full border border-purple-400/25">
                {isAr ? 'قبل وبعد' : 'Before & After'}
              </span>
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white group-hover:text-purple-300 transition-colors">
                {isAr ? 'معرض الصور والحالات' : 'Cases Gallery'}
              </h3>
              <p className="text-[10.5px] text-[#8fa2a8] mt-1 leading-snug">
                {isAr ? 'شاهد نتائج العلاج الواقعية' : 'View real treatment cases'}
              </p>
            </div>
          </button>
        </section>

        {/* Call to Action Booking Button */}
        <section className="space-y-4 pt-1">
          <button
            onClick={() => onNavigate('booking')}
            className="w-full bg-gradient-to-r from-[#03d4ed] via-[#14d8ff] to-[#3fe3ff] h-[68px] rounded-2xl flex items-center justify-between px-5 sm:px-6 border border-white/35 shadow-[0_8px_28px_rgba(20,216,255,0.38)] hover:shadow-[0_10px_36px_rgba(20,216,255,0.58)] hover:brightness-105 active:scale-[0.98] transition-all relative overflow-hidden group cursor-pointer"
          >
            {/* Accent light shine across button */}
            <div className="absolute inset-0 w-1/2 h-full bg-white/15 skew-x-12 -translate-x-full group-hover:translate-x-[220%] transition-transform duration-1000 ease-out"></div>

            <div className={`flex-1 flex flex-col ${isAr ? 'text-right' : 'text-left'} justify-center relative z-10`}>
              <p className="text-base font-black text-[#001a22] leading-tight">
                احجز موعدك الآن
              </p>
              <p className="text-xs text-[#002833] font-extrabold tracking-wide mt-0.5">
                Book Your Appointment
              </p>
            </div>

            <div className="w-11 h-11 bg-[#001f27]/12 rounded-xl flex items-center justify-center border border-[#001f27]/20 ml-3 relative z-10 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#001a22]" fill="none" stroke="currentColor" strokeWidth="2.3">
                <rect x="3" y="4" width="18" height="18" rx="4" />
                <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
                <circle cx="8" cy="14" r="1.2" fill="currentColor" />
                <circle cx="12" cy="14" r="1.2" fill="currentColor" />
                <circle cx="16" cy="14" r="1.2" fill="currentColor" />
                <circle cx="8" cy="18" r="1.2" fill="currentColor" />
                <circle cx="12" cy="18" r="1.2" fill="currentColor" />
                <circle cx="16" cy="18" r="1.2" fill="currentColor" />
              </svg>
            </div>
          </button>

          <PWAInstallButton locale={locale} variant="banner" />

          {/* Elegant Design Footer */}
          <div className="flex flex-col items-center justify-center pt-4 pb-1 text-center select-none">
            <div className="flex items-center gap-3">
              <span className="text-[#14d8ff] text-base animate-pulse">✦</span>
              <div className="flex items-center gap-2 text-white font-bold text-sm tracking-wide">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#14d8ff]" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinejoin="round" />
                  <path d="M12 6c-1.5 0-2 1-2 2s.5 1.5 1 2.5c.2.4.5.8.5 1.5s-.2 1.5-.5 2h2c-.3-.5-.5-1.3-.5-2s.3-1.1.5-1.5c.5-1 1-1.5 1-2.5s-.5-2-2-2z" fill="currentColor" stroke="none" />
                </svg>
                <span>نهتم بابتسامتك</span>
              </div>
              <span className="text-[#14d8ff] text-base animate-pulse">✦</span>
            </div>
            <p className="text-[11px] text-[#859398] font-bold mt-1 uppercase tracking-widest">
              We care about your smile
            </p>
          </div>
        </section>
      </div>

      {/* In-App Browser & Info Link Popup Modal */}
      <AnimatePresence>
        {isPopupOpen && (
          <>
            {/* Backdrop filter overlay */}
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={() => setIsPopupOpen(false)}
              className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 cursor-pointer"
            />
            
            {/* Modal Browser Container */}
            <motion.div
              initial={{opacity: 0, scale: 0.95, y: 30}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.95, y: 30}}
              transition={{type: "spring", damping: 25, stiffness: 210}}
              className="fixed inset-x-4 top-[8%] bottom-[8%] md:inset-x-12 md:top-[12%] md:bottom-[12%] bg-[#080f12]/95 border border-[#14d8ff]/30 rounded-[28px] shadow-[0_0_50px_rgba(20,216,255,0.25)] z-50 flex flex-col overflow-hidden text-right"
              dir={isAr ? "rtl" : "ltr"}
            >
              {/* Sleek Browser-style Top Navigation Bar */}
              <div className="h-14 bg-[#0c161a] border-b border-white/5 px-4 flex items-center justify-between gap-3 shrink-0" dir="ltr">
                {/* Simulated Window Control Dots (always left-aligned) */}
                <div className="flex items-center gap-1.5 order-first">
                  <div className="w-3.5 h-3.5 rounded-full bg-red-500/85 shadow-[0_0_6px_rgba(239,68,68,0.4)] cursor-pointer" onClick={() => setIsPopupOpen(false)}></div>
                  <div className="w-3.5 h-3.5 rounded-full bg-yellow-500/85"></div>
                  <div className="w-3.5 h-3.5 rounded-full bg-green-500/85"></div>
                </div>

                {/* Secure SSL Address Bar Mockup */}
                <div className="flex-1 max-w-sm md:max-w-md mx-auto h-8 bg-[#04080a] border border-[#14d8ff]/15 rounded-lg flex items-center justify-between px-3 gap-2">
                  <div className="flex items-center gap-1.5 opacity-80">
                    <Shield size={11} className="text-green-400" />
                    <span className="text-[10px] font-mono text-green-400/90 tracking-wider">HTTPS</span>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-[#859398] select-all truncate">
                    {settings?.website ? settings.website.replace(/^https?:\/\//, '') : 'rifai-dental.com'}
                  </span>
                  <div className="w-3.5 h-3.5 flex items-center justify-center opacity-40 hover:opacity-80 cursor-pointer transition-opacity">
                    <RefreshCw size={10} className="text-white" />
                  </div>
                </div>

                {/* Close Button & Actions */}
                <div className="flex items-center gap-2">
                  <a 
                    href={settings?.website || 'https://rifai-dental.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#859398] hover:text-[#14d8ff] transition-all"
                    title={isAr ? "فتح في علامة تبويب جديدة" : "Open in New Tab"}
                  >
                    <ExternalLink size={13} />
                  </a>
                  <button
                    onClick={() => setIsPopupOpen(false)}
                    className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#859398] hover:text-white transition-all cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              {/* Dynamic Content Split Pane */}
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Left side / Main Pane: Iframe with direct-load check */}
                <div className="flex-1 h-full bg-[#030608] relative flex flex-col items-center justify-center p-6 text-center">
                  
                  {/* Embedded Iframe */}
                  <iframe 
                    src={settings?.website || 'https://rifai-dental.com'} 
                    className="absolute inset-0 w-full h-full border-none z-10 opacity-90 hover:opacity-100 transition-opacity bg-transparent"
                    title="Clinical Website"
                  />
                  
                  {/* High Fidelity Beautiful Fallback Frame behind the iframe (visible if iframe is blocked or slow) */}
                  <div className="relative z-0 max-w-md space-y-6 px-4">
                    <div className="w-16 h-16 rounded-full bg-[#14d8ff]/10 border border-[#14d8ff]/30 flex items-center justify-center text-[#14d8ff] mx-auto shadow-[0_0_24px_rgba(20,216,255,0.25)] animate-pulse">
                      <Globe size={28} />
                    </div>
                    
                    <div className="space-y-2">
                      <h3 className="text-lg font-black text-white">
                        {isAr ? "موقع عيادتنا المتكامل" : "Our Official Website"}
                      </h3>
                      <p className="text-xs text-[#859398] leading-relaxed">
                        {isAr 
                          ? "لحمايتك وخصوصيتك، تمنع بعض المواقع التصفح المباشر داخل التطبيقات المصغرة. اضغط على الزر أدناه لفتح موقعنا الفاخر في نافذة تصفح خارجية آمنة."
                          : "For security and privacy, some websites restrict inside-app viewing. Click below to launch our premium web portal in a secure, full browser window."}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5 max-w-xs mx-auto">
                      <a 
                        href={settings?.website || 'https://rifai-dental.com'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] py-3.5 px-6 rounded-xl font-bold text-xs uppercase tracking-widest text-[#001f27] hover:shadow-[0_0_20px_rgba(20,216,255,0.4)] active:scale-95 transition-all text-center flex items-center justify-center gap-2"
                      >
                        <Globe size={14} />
                        <span>{isAr ? "فتح الموقع الرسمي" : "Open Live Website"}</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right side / Sidebar Pane: Smart Navigation and clinic actions */}
                <div className="w-full md:w-80 bg-[#0c161a]/95 border-t md:border-t-0 md:border-r border-white/5 p-5 flex flex-col justify-between shrink-0 space-y-5">
                  <div className="space-y-4">
                    <div className="pb-3 border-b border-white/5">
                      <span className="text-[9px] font-bold text-accent uppercase tracking-wider block mb-1">
                        {isAr ? "بوابة الخدمات الرقمية" : "Digital Service Center"}
                      </span>
                      <h4 className="text-sm font-black text-white">
                        {isAr ? "د. مصطفى الرفاعي" : "Dr. Mustafa Al-Rifaie"}
                      </h4>
                      <p className="text-[11px] text-[#859398] mt-0.5">
                        {isAr ? "تكنولوجيا المستقبل لرعاية ابتسامتك" : "Future dentistry for your smile"}
                      </p>
                    </div>

                    {/* Fast links */}
                    <div className="space-y-2.5">
                      {/* WhatsApp */}
                      <a 
                        href={`https://wa.me/${(settings?.whatsapp || '964661234567').toString().replace(/\+/g, '').replace(/\s/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-green-500/30 hover:bg-green-500/5 transition-all"
                      >
                        <MessageSquare size={15} className="text-green-400 shrink-0" />
                        <div className="text-start">
                          <p className="text-[9px] text-[#859398] leading-none mb-0.5">{isAr ? "واتساب سريع" : "Fast WhatsApp"}</p>
                          <p className="text-xs font-bold text-[#dde4e6]">{settings?.whatsapp || '+964 66 123 4567'}</p>
                        </div>
                      </a>

                      {/* Phone */}
                      <a 
                        href={`tel:${(settings?.phone || '+964661234567').toString().replace(/\s/g, '')}`}
                        className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-accent/30 hover:bg-accent/5 transition-all"
                      >
                        <Phone size={15} className="text-accent shrink-0" />
                        <div className="text-start">
                          <p className="text-[9px] text-[#859398] leading-none mb-0.5">{isAr ? "اتصال فوري" : "Call Clinic"}</p>
                          <p className="text-xs font-bold text-[#dde4e6]">{settings?.phone || '+964 66 123 4567'}</p>
                        </div>
                      </a>

                      {/* Map */}
                      <a 
                        href={settings?.google_map || 'https://maps.google.com/?q=Dr.+Mustafa+Alrifaie+Clinic+Erbil+Iraq'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-accent/30 hover:bg-accent/5 transition-all"
                      >
                        <MapPin size={15} className="text-accent shrink-0" />
                        <div className="text-start">
                          <p className="text-[9px] text-[#859398] leading-none mb-0.5">{isAr ? "الموقع الجغرافي" : "Maps Location"}</p>
                          <p className="text-xs font-bold text-[#dde4e6] truncate max-w-[180px]">{isAr ? (settings?.address_ar || "أربيل، إقليم كردستان، العراق") : (settings?.address_en || "Erbil, Kurdistan Region, Iraq")}</p>
                        </div>
                      </a>

                      {/* Booking Instant navigation */}
                      <button 
                        onClick={() => {
                          setIsPopupOpen(false);
                          onNavigate('booking');
                        }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl bg-accent/10 border border-accent/20 hover:border-accent/40 hover:bg-accent/15 transition-all cursor-pointer text-start"
                      >
                        <Calendar size={15} className="text-accent shrink-0" />
                        <div className="text-start">
                          <p className="text-[9px] text-[#859398] leading-none mb-0.5">{isAr ? "احجز موعداً" : "Appointment"}</p>
                          <p className="text-xs font-bold text-accent">{isAr ? "تأكيد فوري" : "Instant Booking"}</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Trust Footer */}
                  <div className="pt-3 border-t border-white/5 flex items-center justify-center gap-1.5 opacity-60" dir="ltr">
                    <Shield size={12} className="text-accent" />
                    <span className="text-[8px] font-mono text-[#859398] tracking-widest">SECURED GATEWAY</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

