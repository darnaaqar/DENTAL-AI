import {useState} from 'react';
import {Download, Share, PlusSquare, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  locale: 'ar' | 'en';
  variant?: 'card' | 'banner';
}

export default function PWAInstallButton({locale, variant = 'card'}: PWAInstallButtonProps) {
  const {canInstall, isInstalled, isIOS, hasNativePrompt, promptInstall} = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);
  const isAr = locale === 'ar';

  if (isInstalled || !canInstall) return null;

  const handleClick = async () => {
    if (hasNativePrompt) {
      await promptInstall();
    } else if (isIOS) {
      setShowInstructions(true);
    }
  };

  return (
    <>
      {variant === 'banner' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#072633]/90 border border-[#14d8ff]/35 hover:border-[#14d8ff]/70 shadow-[0_0_20px_rgba(20,216,255,0.12)] active:scale-[0.98] transition-all cursor-pointer text-start"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#14d8ff]/15 border border-[#14d8ff]/35 flex items-center justify-center shrink-0 overflow-hidden">
              <img src="/app-icon.png" alt="App Icon" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-white">
                {isAr ? 'تثبيت التطبيق على جهازك' : 'Install Clinic App'}
              </p>
              <p className="text-[10px] text-[#859398]">
                {isAr
                  ? 'وصول سريع بأيقونة د. مصطفى من الشاشة الرئيسية'
                  : 'Add to your home screen for a native app experience'}
              </p>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] font-extrabold text-[11px] flex items-center gap-1.5 shrink-0">
            <Download size={13} />
            <span>{isAr ? 'تثبيت' : 'Install'}</span>
          </div>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-gradient-to-r from-[#03d4ed]/15 to-[#14d8ff]/10 border border-[#14d8ff]/40 hover:border-[#14d8ff]/75 text-[#dde4e6] transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-3 text-start">
            <div className="w-9 h-9 rounded-lg bg-[#14d8ff]/15 border border-[#14d8ff]/30 flex items-center justify-center text-[#14d8ff] shrink-0">
              <Smartphone size={17} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-white group-hover:text-[#14d8ff] transition-colors">
                {isAr ? 'تثبيت التطبيق' : 'Install App'}
              </p>
              <p className="text-[10px] text-[#859398]">
                {isAr ? 'إضافة إلى الشاشة الرئيسية' : 'Add to Home Screen'}
              </p>
            </div>
          </div>
          <Download size={16} className="text-[#14d8ff] shrink-0" />
        </button>
      )}

      {showInstructions && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-5"
          dir={isAr ? 'rtl' : 'ltr'}
          onClick={() => setShowInstructions(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#0b1418] border border-[#14d8ff]/35 p-5 shadow-[0_0_35px_rgba(20,216,255,0.22)] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src="/app-icon.png" alt="App Icon" className="w-9 h-9 rounded-xl border border-[#14d8ff]/40 object-cover" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    {isAr ? 'تثبيت على iOS' : 'Install on iPhone / iPad'}
                  </h3>
                  <p className="text-[10px] text-[#859398]">Dr. Mustafa Al-Rifaie</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#859398] hover:text-white cursor-pointer"
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X size={15} />
              </button>
            </div>

            <ol className="space-y-3 text-xs text-[#dde4e6]">
              <li className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                <Share size={18} className="text-[#14d8ff] shrink-0" />
                <span>
                  {isAr
                    ? '1. اضغط على زر المشاركة (Share) في شريط سفاري.'
                    : '1. Tap the Share button in the Safari browser toolbar.'}
                </span>
              </li>
              <li className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                <PlusSquare size={18} className="text-[#14d8ff] shrink-0" />
                <span>
                  {isAr
                    ? '2. مرر للأسفل واختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).'
                    : '2. Scroll down and select "Add to Home Screen".'}
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] font-extrabold text-xs cursor-pointer"
            >
              {isAr ? 'فهمت' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
