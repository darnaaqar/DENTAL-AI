import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Mail,
  Globe,
  Copy,
  Check,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { submitContactMessage, validateAndNormalizeIraqPhone } from '../firebaseClient';

interface ContactProps {
  locale: 'ar' | 'en';
  settings: any;
}

export default function Contact({ locale, settings }: ContactProps) {
  const isAr = locale === 'ar';

  const [copiedKey, setCopiedKey] = useState<'phone' | 'address' | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentMessageId, setSentMessageId] = useState<string | null>(null);

  const clinicPhone = settings?.phone || '+964 750 123 4567';
  const clinicWhatsapp = settings?.whatsapp || '9647501234567';
  const clinicEmail = settings?.email || 'info@dr-mustafa-clinic.com';
  const clinicAddress = isAr
    ? settings?.address_ar || 'شارع ماجدي مول، عمارة sare المركزية، أربيل، إقليم كردستان، العراق'
    : settings?.address_en || 'Majidi Mall Street, Sare Pharmacy Tower, Erbil, Kurdistan Region, Iraq';
  const mapUrl = settings?.google_map || 'https://maps.google.com/?q=Erbil,Kurdistan,Iraq';

  const cleanTel = clinicPhone.replace(/\s+/g, '');
  const cleanWa = String(clinicWhatsapp).replace(/[^\d]/g, '');
  const waText = encodeURIComponent(
    isAr
      ? 'مرحباً عيادة د. مصطفى الرفاعي، أود الاستفسار عن الخدمات والمواعيد.'
      : 'Hello Dr. Mustafa Al-Rifaie Clinic, I would like to inquire about services and appointments.'
  );

  const rawHours = isAr
    ? settings?.working_hours_ar || 'السبت - الخميس: ٩:٠٠ صباحاً - ٨:٠٠ مساءً\nالجمعة: ٢:٠٠ مساءً - ٨:٠٠ مساءً'
    : settings?.working_hours_en || 'Sat - Thu: 9:00 AM - 8:00 PM\nFriday: 2:00 PM - 8:00 PM';

  const workingHoursList = String(rawHours)
    .split(/\r?\n|\|/)
    .map((line: string) => line.trim())
    .filter(Boolean)
    .map((line: string) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) return { day: line, time: '', closed: false };
      const day = line.slice(0, colonIdx).trim();
      const time = line.slice(colonIdx + 1).trim();
      const closed = time.includes('مغلق') || time.toLowerCase().includes('closed');
      return { day, time, closed };
    });

  // Real clinic open status check (Erbil local hours: Sat-Thu 9-20, Fri 14-20)
  const now = new Date();
  const hour = now.getHours();
  const isFriday = now.getDay() === 5;
  const isOpenNow = isFriday ? hour >= 14 && hour < 20 : hour >= 9 && hour < 20;

  const handleCopy = async (text: string, key: 'phone' | 'address') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleSendInquiry = async (e: FormEvent) => {
    e.preventDefault();
    setSendError(null);

    if (name.trim().length < 2) {
      setSendError(isAr ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your full name.');
      return;
    }
    const phoneCheck = validateAndNormalizeIraqPhone(phone);
    if (!phoneCheck.valid) {
      setSendError(isAr ? phoneCheck.errorAr : phoneCheck.errorEn);
      return;
    }
    if (message.trim().length < 5) {
      setSendError(isAr ? 'يرجى كتابة تفاصيل استفسارك.' : 'Please write your inquiry message.');
      return;
    }

    setIsSending(true);
    const { data, error } = await submitContactMessage({
      name,
      phone: phoneCheck.normalized,
      email,
      subject,
      message,
      preferred_language: locale,
    });
    setIsSending(false);

    if (error || !data) {
      setSendError(
        isAr
          ? 'تعذر إرسال الرسالة إلى الخادم. يرجى المحاولة مرة أخرى أو الاتصال بنا مباشرة.'
          : 'Could not send message to Firebase. Please try again or call us directly.'
      );
      return;
    }

    setSentMessageId(data.id);
    setName('');
    setPhone('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  const socialChannels = [
    { label: 'Instagram', url: settings?.instagram },
    { label: 'Facebook', url: settings?.facebook },
    { label: 'TikTok', url: settings?.tiktok },
    { label: 'YouTube', url: settings?.youtube },
  ].filter((item) => Boolean(item.url));

  return (
    <div
      className="flex-1 w-full max-w-4xl mx-auto px-5 py-6 space-y-6 overflow-y-auto no-scrollbar pb-10"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="text-xs text-accent font-bold tracking-wide">
            {isAr ? 'تواصل مباشر مع العيادة' : 'Direct Clinic Contact'}
          </p>
          <span className="text-xs font-semibold text-[#bbc9ce] flex items-center gap-1.5">
            <Clock size={14} className={isOpenNow ? 'text-emerald-400' : 'text-amber-400'} />
            <span>
              {isOpenNow
                ? isAr
                  ? 'مفتوح الآن لاستقبال الاستفسارات'
                  : 'Open now for inquiries'
                : isAr
                ? 'خارج ساعات العمل · يمكنك ترك رسالة'
                : 'After hours · Leave an inquiry'}
            </span>
          </span>
        </div>

        <h2 className="text-2xl font-extrabold text-white leading-snug">
          {isAr ? (
            <>
              نحن هنا للعناية <span className="text-accent">بابتسامتك المستقبلية</span>
            </>
          ) : (
            <>
              We are here for your <span className="text-accent">Future Smile</span>
            </>
          )}
        </h2>
        <p className="text-xs text-[#859398] leading-relaxed max-w-xl">
          {isAr
            ? 'اختر وسيلة التواصل المناسبة لك أو أرسل استفسارك الطبي مباشرة لفريق د. مصطفى الرفاعي.'
            : 'Reach Dr. Mustafa Al-Rifaie’s clinic instantly by phone, WhatsApp, email, or send an inquiry below.'}
        </p>
      </header>

      {/* Primary Grid: Location Card + Instant Channels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {/* Interactive Architectural Location Card (Zero external image dependency) */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden border border-white/10 min-h-[240px]">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 260"
            className="absolute inset-0 w-full h-full opacity-25 pointer-events-none text-[#14d8ff]"
            fill="none"
          >
            <defs>
              <pattern id="erbil-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
              </pattern>
            </defs>
            <rect width="400" height="260" fill="url(#erbil-grid)" />
            <path d="M 20 190 Q 130 130 220 150 T 390 80" stroke="currentColor" strokeWidth="1.5" />
            <path d="M 40 60 Q 180 95 260 195 T 380 220" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
            <circle cx="200" cy="128" r="56" stroke="currentColor" strokeWidth="0.8" opacity="0.5" />
            <circle cx="200" cy="128" r="28" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
          </svg>

          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-accent">
                <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center shrink-0">
                  <MapPin size={20} />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-accent">
                    {isAr ? 'موقع العيادة' : 'Clinic Location'}
                  </p>
                  <p className="text-xs text-[#859398]">
                    {isAr ? 'أربيل، إقليم كردستان' : 'Erbil, Kurdistan Region'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(clinicAddress, 'address')}
                className="min-h-[40px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#dde4e6] hover:border-accent/40 hover:text-accent transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copiedKey === 'address' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                <span>{copiedKey === 'address' ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
              </button>
            </div>

            <p className="text-sm font-semibold text-[#dde4e6] leading-relaxed bg-[#0a1216]/80 p-3.5 rounded-xl border border-white/10">
              {clinicAddress}
            </p>
          </div>

          <div className="relative z-10 pt-4 flex items-center gap-2.5">
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] font-extrabold text-xs flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-[0_4px_16px_rgba(20,216,255,0.25)]"
            >
              <MapPin size={15} />
              <span>{isAr ? 'فتح الاتجاهات في خرائط Google' : 'Open Directions in Google Maps'}</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </div>

        {/* Instant Direct Channels */}
        <div className="flex flex-col gap-3">
          {/* Phone Call Row */}
          <div className="glass-card p-4 rounded-2xl border border-white/10 flex items-center justify-between gap-3">
            <a
              href={`tel:${cleanTel}`}
              className="flex items-center gap-3.5 flex-1 min-h-[48px] group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center text-accent group-hover:scale-105 transition-transform shrink-0">
                <Phone size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#859398] font-semibold">
                  {isAr ? 'اتصال هاتفي مباشر' : 'Direct Clinic Phone'}
                </p>
                <p className="text-base font-bold text-white truncate tabular-nums" dir="ltr">
                  {clinicPhone}
                </p>
              </div>
            </a>
            <button
              type="button"
              onClick={() => handleCopy(clinicPhone, 'phone')}
              aria-label={isAr ? 'نسخ رقم الهاتف' : 'Copy phone number'}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#bbc9ce] hover:text-accent hover:border-accent/40 transition-colors cursor-pointer shrink-0"
            >
              {copiedKey === 'phone' ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
            </button>
          </div>

          {/* WhatsApp Consult */}
          <a
            href={`https://wa.me/${cleanWa}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-card p-4 rounded-2xl border border-white/10 hover:border-emerald-400/40 transition-colors flex items-center justify-between gap-3 min-h-[72px] cursor-pointer group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform shrink-0">
                <MessageCircle size={20} />
              </div>
              <div>
                <p className="text-[11px] text-[#859398] font-semibold">
                  {isAr ? 'واتساب الاستشارات الفوري' : 'Instant WhatsApp Consult'}
                </p>
                <p className="text-base font-bold text-white tabular-nums" dir="ltr">
                  +{cleanWa}
                </p>
              </div>
            </div>
            <ExternalLink size={16} className="text-[#859398] group-hover:text-emerald-400 shrink-0" />
          </a>

          {/* Email */}
          <a
            href={`mailto:${clinicEmail}?subject=${encodeURIComponent(
              isAr ? 'استفسار طبي - عيادة د. مصطفى الرفاعي' : 'Dental Inquiry - Dr. Mustafa Clinic'
            )}`}
            className="glass-card p-4 rounded-2xl border border-white/10 hover:border-accent/40 transition-colors flex items-center justify-between gap-3 min-h-[72px] cursor-pointer group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center text-accent group-hover:scale-105 transition-transform shrink-0">
                <Mail size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#859398] font-semibold">
                  {isAr ? 'البريد الإلكتروني الرسمي' : 'Official Clinic Email'}
                </p>
                <p className="text-sm font-bold text-white truncate" dir="ltr">
                  {clinicEmail}
                </p>
              </div>
            </div>
            <ExternalLink size={16} className="text-[#859398] group-hover:text-accent shrink-0" />
          </a>
        </div>
      </div>

      {/* Direct Firebase Inquiry Form + Working Hours */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
        {/* Direct Inquiry Form -> Saves directly to Firestore contact_messages */}
        <div className="md:col-span-3 glass-card rounded-2xl p-5 border border-white/10 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">
              {isAr ? 'أرسل استفساراً مباشراً للعيادة' : 'Send a Direct Inquiry'}
            </h3>
            <p className="text-xs text-[#859398]">
              {isAr
                ? 'تصلك استجابتنا من منسق العيادة خلال ساعات العمل.'
                : 'Your message is saved directly to the clinic inbox for prompt follow-up.'}
            </p>
          </div>

          {sentMessageId ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3 text-center"
            >
              <CheckCircle2 className="mx-auto text-emerald-400" size={34} />
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-white">
                  {isAr ? 'تم استلام رسالتك بنجاح!' : 'Inquiry Sent Successfully!'}
                </h4>
                <p className="text-xs text-[#bbc9ce]">
                  {isAr
                    ? 'شكراً لتواصلك مع عيادة د. مصطفى الرفاعي. سيتواصل معك فريقنا قريباً.'
                    : 'Thank you for reaching out. Our clinic coordinator will contact you shortly.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSentMessageId(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                {isAr ? 'إرسال رسالة أخرى' : 'Send Another Message'}
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSendInquiry} className="space-y-3">
              {sendError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-300">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{sendError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isAr ? 'الاسم الكامل *' : 'Full Name *'}
                  className="w-full min-h-[46px] bg-[#0e161a] border border-white/10 rounded-xl px-3.5 text-xs text-white placeholder:text-[#859398]/60 focus:border-accent focus:outline-none"
                />
                <div className="flex items-center bg-[#0e161a] border border-white/10 rounded-xl focus-within:border-accent overflow-hidden" dir="ltr">
                  <span className="px-2.5 py-2 text-[11px] font-bold text-[#14d8ff] bg-[#14d8ff]/10 border-r border-white/10 shrink-0 select-none">
                    🇮🇶 +964
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="750 123 4567"
                    className="flex-1 min-w-0 min-h-[46px] bg-transparent px-3 text-sm sm:text-xs text-white placeholder:text-[#859398]/60 focus:outline-none"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isAr ? 'البريد الإلكتروني (اختياري)' : 'Email (Optional)'}
                  className="w-full min-h-[46px] bg-[#0e161a] border border-white/10 rounded-xl px-3.5 text-xs text-white placeholder:text-[#859398]/60 focus:border-accent focus:outline-none"
                  dir="ltr"
                />
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={isAr ? 'الموضوع (مثل: استشارة زراعة)' : 'Subject (e.g., Implant Consult)'}
                  className="w-full min-h-[46px] bg-[#0e161a] border border-white/10 rounded-xl px-3.5 text-xs text-white placeholder:text-[#859398]/60 focus:border-accent focus:outline-none"
                />
              </div>

              <textarea
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                placeholder={isAr ? 'اكتب سؤالك أو تفاصيل حالتك هنا... *' : 'Write your question or symptoms here... *'}
                className="w-full bg-[#0e161a] border border-white/10 rounded-xl p-3.5 text-xs text-white placeholder:text-[#859398]/60 focus:border-accent focus:outline-none resize-none"
              />

              <button
                type="submit"
                disabled={isSending}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] font-extrabold text-xs flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
              >
                <Send size={15} />
                <span>
                  {isSending
                    ? isAr
                      ? 'جاري الإرسال...'
                      : 'Sending...'
                    : isAr
                    ? 'إرسال الاستفسار'
                    : 'Send Inquiry'}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Working Hours + Social Links */}
        <div className="md:col-span-2 space-y-4">
          <div className="glass-card p-5 rounded-2xl space-y-4 border border-white/10">
            <div className="flex items-center gap-2 pb-2.5 border-b border-white/10">
              <Clock className="text-accent shrink-0" size={18} />
              <h3 className="text-sm font-bold text-white">
                {isAr ? 'ساعات العمل الرسمية' : 'Clinic Operating Hours'}
              </h3>
            </div>
            <ul className="space-y-3">
              {workingHoursList.map((item, i) => (
                <li key={i} className="flex justify-between items-center gap-2 text-xs">
                  <span className="text-[#859398] font-medium">{item.day}</span>
                  <span className={`font-bold tabular-nums ${item.closed ? 'text-amber-400' : 'text-[#dde4e6]'}`}>
                    {item.time}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {(socialChannels.length > 0 || settings?.website) && (
            <div className="glass-card p-5 rounded-2xl space-y-3 border border-white/10">
              <div className="flex items-center gap-2">
                <Globe className="text-accent shrink-0" size={16} />
                <h3 className="text-sm font-bold text-white">
                  {isAr ? 'الحسابات الرسمية' : 'Official Channels'}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {settings?.website && (
                  <a
                    href={settings.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 hover:border-accent/40 text-xs font-semibold text-[#dde4e6] flex items-center justify-between transition-colors"
                  >
                    <span>{isAr ? 'الموقع' : 'Website'}</span>
                    <ExternalLink size={13} className="text-accent" />
                  </a>
                )}
                {socialChannels.map((ch) => (
                  <a
                    key={ch.label}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 hover:border-accent/40 text-xs font-semibold text-[#dde4e6] flex items-center justify-between transition-colors"
                  >
                    <span>{ch.label}</span>
                    <ExternalLink size={13} className="text-accent" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
