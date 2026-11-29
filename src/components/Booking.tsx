import { useState, useEffect, useRef, FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Phone,
  User,
  FileText,
  CheckCircle2,
  Calendar as CalendarIcon,
  Clock,
  Stethoscope,
  Trash2,
  Edit3,
  X,
  AlertCircle,
  Search,
  Mail,
  Bell,
} from 'lucide-react';
import {
  createAppointment,
  updateAppointment,
  cancelAppointment,
  getActiveAppointmentByDevice,
  findActiveAppointmentByPhone,
  getBookedSlotsForDate,
  getOrCreateDeviceId,
  subscribeToAppointment,
  validateAndNormalizeIraqPhone,
  toAsciiDigits,
} from '../firebaseClient';
import doctorImage from '../assets/images/doctor_mustafa_uploaded.png';

interface BookingProps {
  locale: 'ar' | 'en';
  doctor: any;
  services: any[];
  preselectedServiceId?: string;
}

function formatDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildUpcomingDays(count = 21) {
  const days: { iso: string; dayNum: number; weekdayAr: string; weekdayEn: string; monthLabelAr: string; monthLabelEn: string }[] = [];
  const base = new Date();
  const weekdaysAr = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < count; i++) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    days.push({
      iso: formatDateIso(dt),
      dayNum: dt.getDate(),
      weekdayAr: i === 0 ? 'اليوم' : weekdaysAr[dt.getDay()],
      weekdayEn: i === 0 ? 'Today' : weekdaysEn[dt.getDay()],
      monthLabelAr: `${monthsAr[dt.getMonth()]} ${dt.getFullYear()}`,
      monthLabelEn: `${monthsEn[dt.getMonth()]} ${dt.getFullYear()}`,
    });
  }
  return days;
}

function BookingConfetti({ onComplete }: { onComplete?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onComplete?.();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#14d8ff', '#03d4ed', '#34d399', '#feba29', '#a855f7', '#ffffff'];
    const width = window.innerWidth;
    const height = window.innerHeight;

    const particles = Array.from({ length: 110 }, (_, idx) => {
      const fromLeft = idx % 2 === 0;
      const originX = width * (fromLeft ? 0.25 : 0.75) + (Math.random() - 0.5) * width * 0.25;
      const originY = height * 0.18 + (Math.random() - 0.5) * 40;
      const angle = (fromLeft ? -Math.PI / 3 : (-2 * Math.PI) / 3) + (Math.random() - 0.5) * 0.9;
      const speed = 4 + Math.random() * 7;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 2.5,
        vy: Math.sin(angle) * speed - Math.random() * 2,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        color: colors[idx % colors.length],
        alpha: 1,
        isCircle: idx % 5 === 0,
      };
    });

    const startTime = performance.now();
    const duration = 3200;
    let rafId = 0;

    const frame = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (const p of particles) {
        p.vy += 0.18; // gravity
        p.vx *= 0.992; // air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.alpha = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.isCircle) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        onComplete?.();
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [onComplete]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-50"
    />
  );
}

export default function Booking({ locale, doctor, services, preselectedServiceId }: BookingProps) {
  const isAr = locale === 'ar';
  const upcomingDays = buildUpcomingDays(21);

  const timeSlots = [
    { value: '01:00 PM', label_ar: '٠١:٠٠ مساءً', label_en: '01:00 PM' },
    { value: '02:00 PM', label_ar: '٠٢:٠٠ مساءً', label_en: '02:00 PM' },
    { value: '03:00 PM', label_ar: '٠٣:٠٠ مساءً', label_en: '03:00 PM' },
    { value: '04:00 PM', label_ar: '٠٤:٠٠ مساءً', label_en: '04:00 PM' },
    { value: '06:00 PM', label_ar: '٠٦:٠٠ مساءً', label_en: '06:00 PM' },
    { value: '07:00 PM', label_ar: '٠٧:٠٠ مساءً', label_en: '07:00 PM' },
    { value: '08:00 PM', label_ar: '٠٨:٠٠ مساءً', label_en: '08:00 PM' },
    { value: '09:00 PM', label_ar: '٠٩:٠٠ مساءً', label_en: '09:00 PM' },
  ];

  // Live Firebase state only (no localStorage booking persistence)
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const [selectedDateIso, setSelectedDateIso] = useState(upcomingDays[1]?.iso || upcomingDays[0].iso);
  const [selectedSlot, setSelectedSlot] = useState('01:00 PM');
  const [selectedServiceId, setSelectedServiceId] = useState(preselectedServiceId || services[0]?.id || '');
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [isCheckingSlots, setIsCheckingSlots] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  // Optional lookup by phone to manage existing Firebase booking across devices
  const [lookupPhone, setLookupPhone] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const prevStatusRef = useRef<string | null>(null);

  useEffect(() => {
    if (preselectedServiceId) {
      setSelectedServiceId(preselectedServiceId);
    } else if (!selectedServiceId && services.length > 0) {
      setSelectedServiceId(services[0].id);
    }
  }, [preselectedServiceId, services]);

  // Load any active booking for this session/device directly from Firebase
  useEffect(() => {
    let cancelled = false;
    async function loadLiveBooking() {
      try {
        const found = await getActiveAppointmentByDevice(getOrCreateDeviceId());
        if (!cancelled && found) {
          setActiveBooking(found);
          setSelectedDateIso(found.appointment_date || upcomingDays[1].iso);
          setSelectedSlot(found.appointment_time || '01:00 PM');
          setSelectedServiceId(found.service_id || services[0]?.id || '');
          setNotes(found.notes || '');
        }
      } catch (err) {
        console.warn('Could not load active booking from Firebase:', err);
      } finally {
        if (!cancelled) setIsLoadingInitial(false);
      }
    }
    loadLiveBooking();
    return () => {
      cancelled = true;
    };
  }, []);

  // Real-time Firestore listener on active booking so pending -> approved updates live
  useEffect(() => {
    const bookingId = activeBooking?.id;
    if (!bookingId) {
      prevStatusRef.current = null;
      return;
    }
    prevStatusRef.current = activeBooking?.status || 'pending';

    const unsubscribe = subscribeToAppointment(bookingId, (updated) => {
      if (!updated) return;
      const oldStatus = prevStatusRef.current;
      const newStatus = updated.status || 'pending';

      setActiveBooking(updated);
      prevStatusRef.current = newStatus;

      if (oldStatus && oldStatus !== newStatus && newStatus === 'approved') {
        setShowConfetti(true);
        setActionMessage(
          isAr
            ? 'تمت الموافقة على موعدك وتأكيده من العيادة!'
            : 'Your appointment has been approved and confirmed by the clinic!'
        );
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(
              isAr ? 'تمت الموافقة على موعدك!' : 'Appointment Approved!',
              {
                body: isAr
                  ? `تم تأكيد موعدك في عيادة د. مصطفى الرفاعي بتاريخ ${updated.appointment_date} الساعة ${updated.appointment_time}.`
                  : `Your visit at Dr. Mustafa Al-Rifaie Clinic on ${updated.appointment_date} at ${updated.appointment_time} is approved.`,
                icon: '/app-icon.png',
              }
            );
          } catch {
            // Browser notification unavailable in embedded context
          }
        }
      }
    });

    return () => unsubscribe();
  }, [activeBooking?.id, isAr]);

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
    } catch {
      // Permission prompt blocked
    }
  };

  // Load booked slots for the currently selected date directly from Firebase
  useEffect(() => {
    let cancelled = false;
    async function loadSlots() {
      setIsCheckingSlots(true);
      try {
        const taken = await getBookedSlotsForDate(selectedDateIso);
        if (!cancelled) {
          // Exclude current booking's own slot when editing
          const filtered =
            isEditing && activeBooking?.appointment_date === selectedDateIso
              ? taken.filter((s) => s !== activeBooking.appointment_time)
              : taken;
          setBookedSlots(filtered);
          setSelectedSlot((prev) => {
            if (!filtered.includes(prev)) return prev;
            const firstAvailable = timeSlots.find((t) => !filtered.includes(t.value));
            return firstAvailable ? firstAvailable.value : prev;
          });
        }
      } catch {
        if (!cancelled) setBookedSlots([]);
      } finally {
        if (!cancelled) setIsCheckingSlots(false);
      }
    }
    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [selectedDateIso, isEditing, activeBooking]);

  const handlePhoneLookup = async () => {
    setLookupFeedback(null);
    const phoneCheck = validateAndNormalizeIraqPhone(lookupPhone);
    if (!phoneCheck.valid) {
      setLookupFeedback(isAr ? phoneCheck.errorAr : phoneCheck.errorEn);
      return;
    }
    setIsLookingUp(true);
    try {
      const found = await findActiveAppointmentByPhone(phoneCheck.normalized);
      if (found) {
        setActiveBooking(found);
        setSelectedDateIso(found.appointment_date || upcomingDays[1].iso);
        setSelectedSlot(found.appointment_time || '01:00 PM');
        setSelectedServiceId(found.service_id || services[0]?.id || '');
        setNotes(found.notes || '');
        setLookupPhone('');
      } else {
        setLookupFeedback(isAr ? 'لا يوجد حجز نشط مسجل بهذا الرقم.' : 'No active booking found for this phone number.');
      }
    } catch {
      setLookupFeedback(isAr ? 'تعذر البحث في Firebase حالياً.' : 'Unable to query Firebase right now.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionMessage(null);

    if (name.trim().length < 2) {
      setFormError(isAr ? 'الرجاء إدخال الاسم الكامل للمريض.' : 'Please enter the patient full name.');
      return;
    }
    const phoneCheck = validateAndNormalizeIraqPhone(phone);
    if (!phoneCheck.valid) {
      setFormError(isAr ? phoneCheck.errorAr : phoneCheck.errorEn);
      return;
    }
    if (bookedSlots.includes(selectedSlot)) {
      setFormError(isAr ? 'هذا التوقيت محجوز مسبقاً، يرجى اختيار وقت آخر.' : 'This time slot is already booked. Please choose another.');
      return;
    }

    const svcObj = services.find((s) => s.id === selectedServiceId);
    setIsSubmitting(true);
    const { data, error, existingDuplicate } = await createAppointment({
      patient_name: name,
      phone: phoneCheck.normalized,
      email: email || undefined,
      service_id: selectedServiceId || null,
      service_name: svcObj ? (isAr ? svcObj.name_ar : svcObj.name_en) : '',
      preferred_language: locale,
      appointment_date: selectedDateIso,
      appointment_time: selectedSlot,
      notes,
    });
    setIsSubmitting(false);

    if (!error && data) {
      setActiveBooking(data);
      setIsSuccess(true);
      if (existingDuplicate) {
        setShowConfetti(false);
        setActionMessage(
          isAr
            ? 'تم العثور على حجز نشط مسبق بنفس رقم الهاتف وتم عرضه لك.'
            : 'An active booking already exists for this phone number and has been loaded.'
        );
      } else {
        setShowConfetti(true);
      }
    } else {
      setFormError(
        isAr
          ? 'حدث خطأ أثناء حفظ الموعد في Firebase. يرجى المحاولة مرة أخرى.'
          : 'An error occurred while saving your booking to Firebase. Please try again.'
      );
    }
  };

  const handleUpdate = async () => {
    if (!activeBooking?.id) return;
    setFormError(null);
    if (bookedSlots.includes(selectedSlot)) {
      setFormError(isAr ? 'هذا التوقيت محجوز مسبقاً، يرجى اختيار وقت آخر.' : 'This time slot is already booked. Please choose another.');
      return;
    }
    const svcObj = services.find((s) => s.id === selectedServiceId);
    setIsSubmitting(true);
    const { data, error } = await updateAppointment(activeBooking.id, {
      appointment_date: selectedDateIso,
      appointment_time: selectedSlot,
      service_id: selectedServiceId || null,
      service_name: svcObj ? (isAr ? svcObj.name_ar : svcObj.name_en) : '',
      notes,
    });
    setIsSubmitting(false);

    if (!error && data) {
      setActiveBooking({
        ...activeBooking,
        appointment_date: selectedDateIso,
        appointment_time: selectedSlot,
        service_id: selectedServiceId || null,
        notes,
      });
      setIsEditing(false);
      setActionMessage(
        isAr ? 'تم تحديث بيانات وتوقيت الموعد في Firebase بنجاح.' : 'Your appointment was updated in Firebase successfully.'
      );
    } else {
      setFormError(isAr ? 'فشل تحديث الموعد. يرجى المحاولة لاحقاً.' : 'Failed to reschedule appointment. Please try again.');
    }
  };

  const handleCancel = async () => {
    if (!activeBooking?.id) return;
    setFormError(null);
    setIsSubmitting(true);
    const { error } = await cancelAppointment(activeBooking.id);
    setIsSubmitting(false);

    if (!error) {
      setActiveBooking(null);
      setIsEditing(false);
      setConfirmCancelOpen(false);
      setIsSuccess(false);
      setName('');
      setPhone('');
      setEmail('');
      setNotes('');
      setActionMessage(isAr ? 'تم إلغاء الموعد وحذفه من النظام.' : 'Your appointment has been cancelled.');
    } else {
      setFormError(isAr ? 'فشل إلغاء الحجز. يرجى المحاولة لاحقاً.' : 'Failed to cancel appointment. Please try again.');
    }
  };

  const selectedService = services.find((s) => s.id === (activeBooking?.service_id || selectedServiceId));
  const serviceName = selectedService
    ? isAr
      ? selectedService.name_ar
      : selectedService.name_en
    : activeBooking?.service_name || '';

  const formatReadableDate = (iso: string) => {
    const match = upcomingDays.find((d) => d.iso === iso);
    if (match) {
      return isAr
        ? `${match.weekdayAr} ${match.dayNum} ${match.monthLabelAr}`
        : `${match.weekdayEn}, ${match.monthLabelEn.split(' ')[0]} ${match.dayNum}, ${match.monthLabelEn.split(' ')[1]}`;
    }
    return iso;
  };

  const getStatusLabel = (status?: string) => {
    switch (status) {
      case 'approved':
        return isAr ? 'مؤكد من العيادة' : 'Confirmed by Clinic';
      case 'completed':
        return isAr ? 'مكتمل' : 'Completed';
      case 'cancelled':
        return isAr ? 'ملغي' : 'Cancelled';
      default:
        return isAr ? 'بانتظار التأكيد' : 'Pending Confirmation';
    }
  };

  if (isLoadingInitial) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-accent/20 border-t-accent animate-spin" />
        <p className="text-xs text-[#859398]">
          {isAr ? 'جاري التحقق من المواعيد المباشرة...' : 'Checking live appointments...'}
        </p>
      </div>
    );
  }

  // SUCCESS BOOKING STATE
  if (isSuccess && activeBooking) {
    return (
      <div
        className="relative flex-1 w-full max-w-2xl mx-auto px-5 py-10 flex flex-col items-center justify-center text-center space-y-6 overflow-y-auto no-scrollbar"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {showConfetti && <BookingConfetti onComplete={() => setShowConfetti(false)} />}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-20 h-20 bg-accent/15 border-2 border-accent rounded-full flex items-center justify-center text-accent shadow-[0_0_24px_rgba(20,216,255,0.35)]"
        >
          <CheckCircle2 size={38} />
        </motion.div>

        <div className="space-y-2 max-w-sm">
          <h2 className="text-2xl font-extrabold text-white">
            {isAr ? 'تم تسجيل الحجز بنجاح!' : 'Booking Confirmed!'}
          </h2>
          <p className="text-xs text-[#859398] leading-relaxed">
            {actionMessage ||
              (isAr
                ? 'تم حفظ موعدك مباشرة في نظام العيادة. سيتصل بك فريقنا لتأكيد الحضور.'
                : 'Your appointment is saved directly in our clinic system. Our coordinator will confirm with you shortly.')}
          </p>
        </div>

        <div className="glass-card p-5 rounded-2xl w-full max-w-sm text-xs space-y-3 border border-white/10">
          <div className="flex justify-between gap-2">
            <span className="text-[#859398]">{isAr ? 'المريض' : 'Patient'}</span>
            <span className="font-bold text-white">{activeBooking.patient_name}</span>
          </div>
          {serviceName && (
            <div className="flex justify-between gap-2">
              <span className="text-[#859398]">{isAr ? 'الخدمة' : 'Service'}</span>
              <span className="font-bold text-white">{serviceName}</span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span className="text-[#859398]">{isAr ? 'التاريخ' : 'Date'}</span>
            <span className="font-bold text-accent tabular-nums">
              {formatReadableDate(activeBooking.appointment_date)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#859398]">{isAr ? 'الوقت' : 'Time'}</span>
            <span className="font-bold text-accent tabular-nums">
              {isAr
                ? timeSlots.find((t) => t.value === activeBooking.appointment_time)?.label_ar ||
                  activeBooking.appointment_time
                : activeBooking.appointment_time}
            </span>
          </div>
          <div className="flex justify-between gap-2 pt-2 border-t border-white/10">
            <span className="text-[#859398]">{isAr ? 'الحالة' : 'Status'}</span>
            <span
              className={`font-bold ${
                activeBooking.status === 'approved'
                  ? 'text-emerald-400'
                  : activeBooking.status === 'cancelled'
                  ? 'text-red-400'
                  : 'text-amber-300'
              }`}
            >
              {getStatusLabel(activeBooking.status)}
            </span>
          </div>
        </div>

        {activeBooking.status === 'pending' && notifPermission === 'default' && (
          <button
            type="button"
            onClick={requestNotificationPermission}
            className="min-h-[42px] bg-white/5 border border-[#14d8ff]/30 text-[#14d8ff] px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-[#14d8ff]/10 flex items-center gap-2 cursor-pointer transition-all"
          >
            <Bell size={14} />
            <span>{isAr ? 'تفعيل تنبيه موافقة العيادة' : 'Enable Approval Notification Alert'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsSuccess(false)}
          className="min-h-[46px] bg-accent/15 border border-accent/40 text-accent px-6 py-3 rounded-xl font-bold text-xs hover:bg-accent/25 cursor-pointer transition-all active:scale-95"
        >
          {isAr ? 'إدارة حجزي الحالي' : 'Manage My Active Booking'}
        </button>
      </div>
    );
  }

  // ACTIVE BOOKING CONTROL PANEL
  if (activeBooking && !isEditing) {
    return (
      <div
        className="flex-1 w-full max-w-2xl mx-auto px-5 py-6 flex flex-col justify-start space-y-6 overflow-y-auto no-scrollbar pb-10"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {actionMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}

        {formError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex items-center justify-center py-2">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center border shadow-[0_0_24px_rgba(20,216,255,0.2)] ${
              activeBooking.status === 'approved'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.28)]'
                : 'bg-accent/12 border-accent/40 text-accent'
            }`}
            aria-label={getStatusLabel(activeBooking.status)}
            title={getStatusLabel(activeBooking.status)}
          >
            {activeBooking.status === 'approved' ? (
              <CheckCircle2 size={32} />
            ) : (
              <CalendarIcon size={30} />
            )}
          </div>
        </div>

        <section className="space-y-3">
          <h3 className="text-xs font-bold text-[#859398]">
            {isAr ? 'تفاصيل الموعد الحالي' : 'Appointment Details'}
          </h3>
          <div className="glass-card p-5 rounded-2xl space-y-3.5 border border-white/10">
            <div className="flex justify-between items-center text-sm pb-2.5 border-b border-white/5">
              <span className="text-[#859398]">{isAr ? 'المريض' : 'Patient'}</span>
              <span className="font-bold text-white">{activeBooking.patient_name}</span>
            </div>
            <div className="flex justify-between items-center text-sm pb-2.5 border-b border-white/5">
              <span className="text-[#859398]">{isAr ? 'رقم الهاتف' : 'Phone'}</span>
              <span className="font-bold text-[#dde4e6] tabular-nums" dir="ltr">
                {activeBooking.phone}
              </span>
            </div>
            {serviceName && (
              <div className="flex justify-between items-center text-sm pb-2.5 border-b border-white/5">
                <span className="text-[#859398]">{isAr ? 'الخدمة الطبية' : 'Service'}</span>
                <span className="font-bold text-white text-end">{serviceName}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-sm pb-2.5 border-b border-white/5">
              <span className="text-[#859398]">{isAr ? 'التاريخ' : 'Visit Date'}</span>
              <span className="font-extrabold text-accent tabular-nums">
                {formatReadableDate(activeBooking.appointment_date)}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm pb-2.5 border-b border-white/5">
              <span className="text-[#859398]">{isAr ? 'التوقيت' : 'Time Slot'}</span>
              <span className="font-extrabold text-accent tabular-nums">
                {isAr
                  ? timeSlots.find((t) => t.value === activeBooking.appointment_time)?.label_ar ||
                    activeBooking.appointment_time
                  : activeBooking.appointment_time}
              </span>
            </div>
            {activeBooking.notes && (
              <div className="text-xs pb-2.5 border-b border-white/5 space-y-1">
                <span className="text-[#859398] block">{isAr ? 'ملاحظات' : 'Notes'}</span>
                <p className="text-[#dde4e6]">{activeBooking.notes}</p>
              </div>
            )}
            <div className="flex justify-between items-center text-sm">
              <span className="text-[#859398]">{isAr ? 'الحالة' : 'Status'}</span>
              <span
                className={`font-bold ${
                  activeBooking.status === 'approved'
                    ? 'text-emerald-400'
                    : activeBooking.status === 'cancelled'
                    ? 'text-red-400'
                    : 'text-amber-300'
                }`}
              >
                {getStatusLabel(activeBooking.status)}
              </span>
            </div>
          </div>

          {activeBooking.status === 'pending' && notifPermission === 'default' && (
            <button
              type="button"
              onClick={requestNotificationPermission}
              className="w-full min-h-[44px] rounded-xl bg-[#14d8ff]/10 border border-[#14d8ff]/30 text-[#14d8ff] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#14d8ff]/15 cursor-pointer transition-colors"
            >
              <Bell size={14} />
              <span>{isAr ? 'تنبيهي عند موافقة العيادة' : 'Notify me when clinic approves'}</span>
            </button>
          )}
        </section>

        {confirmCancelOpen ? (
          <div className="glass-card p-5 rounded-2xl border border-red-500/30 space-y-4">
            <p className="text-sm font-bold text-white text-center">
              {isAr ? 'هل أنت متأكد من رغبتك في إلغاء هذا الموعد؟' : 'Are you sure you want to cancel this appointment?'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(false)}
                disabled={isSubmitting}
                className="min-h-[46px] rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
              >
                {isAr ? 'الإبقاء على الموعد' : 'Keep Booking'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="min-h-[46px] rounded-xl bg-red-500/20 border border-red-500/40 text-xs font-bold text-red-300 hover:bg-red-500/30 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (isAr ? 'جاري الإلغاء...' : 'Cancelling...') : isAr ? 'نعم، إلغاء الموعد' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                setActionMessage(null);
                setFormError(null);
                setIsEditing(true);
              }}
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] py-3.5 px-5 rounded-xl font-extrabold text-xs text-[#001f27] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Edit3 size={15} />
              <span>{isAr ? 'تعديل الموعد أو الخدمة' : 'Reschedule / Edit'}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmCancelOpen(true)}
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] bg-[#1e1014] border border-red-500/25 text-red-300 py-3.5 px-5 rounded-xl font-bold text-xs hover:bg-red-500/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 size={15} />
              <span>{isAr ? 'إلغاء الموعد' : 'Cancel Appointment'}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // EDITING / RESCHEDULING VIEW
  if (activeBooking && isEditing) {
    const activeDayObj = upcomingDays.find((d) => d.iso === selectedDateIso) || upcomingDays[0];
    return (
      <div
        className="flex-1 w-full max-w-2xl mx-auto px-5 py-6 space-y-6 overflow-y-auto no-scrollbar pb-10"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="flex justify-between items-center pb-3 border-b border-white/10">
          <h2 className="text-base font-extrabold text-white">
            {isAr ? 'تعديل موعد الزيارة' : 'Reschedule Appointment'}
          </h2>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/5 flex items-center justify-center text-[#859398] hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {formError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {services.length > 0 && (
          <section className="space-y-2.5">
            <label className="text-xs font-bold text-accent block">
              {isAr ? 'الخدمة الطبية' : 'Treatment Service'}
            </label>
            <div className="relative">
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className={`w-full min-h-[48px] bg-[#0e161a] border border-white/10 rounded-xl text-xs text-white focus:border-accent focus:outline-none appearance-none cursor-pointer ${
                  isAr ? 'pr-10 pl-4' : 'pl-10 pr-4'
                }`}
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#0e161a] text-white">
                    {isAr ? s.name_ar : s.name_en}
                  </option>
                ))}
              </select>
              <Stethoscope
                className={`absolute top-1/2 -translate-y-1/2 text-[#859398] pointer-events-none ${
                  isAr ? 'right-3.5' : 'left-3.5'
                }`}
                size={16}
              />
            </div>
          </section>
        )}

        {/* Dynamic Horizontal Date Strip */}
        <section className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-accent">
              {isAr ? 'اختر التاريخ الجديد' : 'Choose New Date'}
            </h3>
            <span className="text-xs text-[#859398] font-semibold flex items-center gap-1.5">
              <CalendarIcon size={14} className="text-accent" />
              <span>{isAr ? activeDayObj.monthLabelAr : activeDayObj.monthLabelEn}</span>
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {upcomingDays.map((day) => {
              const isSelected = day.iso === selectedDateIso;
              return (
                <button
                  key={day.iso}
                  type="button"
                  onClick={() => setSelectedDateIso(day.iso)}
                  className={`min-w-[64px] min-h-[68px] px-3 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-accent text-[#001f27] border-accent font-extrabold shadow-[0_0_16px_rgba(20,216,255,0.35)]'
                      : 'bg-[#0e161a] border-white/10 text-[#dde4e6] hover:border-accent/40'
                  }`}
                >
                  <span className={`text-[10px] ${isSelected ? 'text-[#001f27]/80' : 'text-[#859398]'}`}>
                    {isAr ? day.weekdayAr : day.weekdayEn}
                  </span>
                  <span className="text-base font-bold tabular-nums">{day.dayNum}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Time Slots */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-accent">
              {isAr ? 'اختر التوقيت الجديد' : 'Select New Time Slot'}
            </h3>
            {isCheckingSlots && (
              <span className="text-[11px] text-[#859398]">
                {isAr ? 'التحقق من التوفر...' : 'Checking availability...'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {timeSlots.map((slot) => {
              const isTaken = bookedSlots.includes(slot.value);
              const isSelected = slot.value === selectedSlot && !isTaken;
              return (
                <button
                  key={slot.value}
                  type="button"
                  disabled={isTaken}
                  onClick={() => setSelectedSlot(slot.value)}
                  className={`min-h-[46px] flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                    isTaken
                      ? 'bg-white/[0.02] border-white/5 text-[#859398]/40 line-through cursor-not-allowed'
                      : isSelected
                      ? 'bg-accent/15 border-accent text-accent shadow-[0_0_12px_rgba(20,216,255,0.2)] cursor-pointer'
                      : 'bg-[#0e161a] border-white/10 text-[#dde4e6] hover:border-accent/40 cursor-pointer'
                  }`}
                >
                  <Clock size={13} />
                  <span className="tabular-nums">{isAr ? slot.label_ar : slot.label_en}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Notes */}
        <section className="space-y-2">
          <label className="text-xs font-bold text-[#859398]">
            {isAr ? 'ملاحظات إضافية' : 'Appointment Notes'}
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full bg-[#0e161a] border border-white/10 rounded-xl p-3.5 text-xs text-white focus:border-accent focus:outline-none resize-none"
          />
        </section>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={handleUpdate}
            disabled={isSubmitting}
            className="flex-1 min-h-[48px] bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] py-3.5 px-5 rounded-xl font-extrabold text-xs text-[#001f27] cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (isAr ? 'جاري التعديل...' : 'Updating...') : isAr ? 'حفظ التغييرات' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            disabled={isSubmitting}
            className="min-h-[48px] bg-white/5 border border-white/10 text-[#dde4e6] py-3.5 px-6 rounded-xl font-bold text-xs hover:bg-white/10 cursor-pointer"
          >
            {isAr ? 'رجوع' : 'Back'}
          </button>
        </div>
      </div>
    );
  }

  // STANDARD BOOKING FORM
  const activeDayObj = upcomingDays.find((d) => d.iso === selectedDateIso) || upcomingDays[0];

  return (
    <form
      onSubmit={handleSubmit}
      className="flex-1 w-full max-w-2xl mx-auto px-5 py-6 space-y-6 overflow-y-auto no-scrollbar pb-12"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {actionMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {formError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Retrieve existing appointment by Phone */}
      <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-2.5">
        <p className="text-xs font-bold text-[#bbc9ce]">
          {isAr ? 'هل لديك حجز سابق؟ ابحث برقم هاتفك لإدارته' : 'Already booked? Look up your appointment by phone'}
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 min-w-0 flex items-center bg-[#0e161a] border border-white/10 rounded-xl focus-within:border-accent overflow-hidden" dir="ltr">
            <span className="px-2.5 py-2 text-[11px] font-bold text-[#14d8ff] bg-[#14d8ff]/10 border-r border-white/10 shrink-0 select-none">
              🇮🇶 +964
            </span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={lookupPhone}
              onChange={(e) => {
                let val = toAsciiDigits(e.target.value);
                val = val.replace(/^\+964/, '').replace(/^00964/, '').replace(/^964/, '');
                if (val.startsWith('0')) val = val.slice(1);
                setLookupPhone(val);
              }}
              placeholder="750 123 4567"
              className="flex-1 min-w-0 min-h-[44px] bg-transparent px-3 text-sm sm:text-xs text-white placeholder:text-[#859398]/50 focus:outline-none"
              dir="ltr"
            />
          </div>
          <button
            type="button"
            onClick={handlePhoneLookup}
            disabled={isLookingUp}
            className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-accent/20 hover:text-accent border border-white/10 text-xs font-bold text-white flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Search size={14} />
            <span>{isLookingUp ? (isAr ? 'بحث...' : 'Searching...') : isAr ? 'بحث' : 'Find'}</span>
          </button>
        </div>
        {lookupFeedback && <p className="text-[11px] text-amber-300">{lookupFeedback}</p>}
      </div>

      {/* Appointed Doctor */}
      <section className="glass-card rounded-2xl p-4 flex items-center justify-between border border-white/10 gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-accent/60 shrink-0">
            <img
              src={doctorImage}
              className="w-full h-full object-cover"
              alt={isAr ? 'د. مصطفى الرفاعي' : 'Dr. Mustafa Al-Rifaie'}
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <p className="text-[11px] text-accent font-bold">
              {isAr ? 'الطبيب المعالج' : 'Appointed Doctor'}
            </p>
            <h3 className="font-bold text-white text-sm">
              {isAr ? doctor?.full_name_ar || 'د. مصطفى الرفاعي' : doctor?.full_name_en || 'Dr. Mustafa Al-Rifaie'}
            </h3>
            <p className="text-xs text-[#859398]">
              {isAr ? doctor?.title_ar || 'استشاري زراعة وتجميل الأسنان' : doctor?.title_en || 'Dental Care & Aesthetics'}
            </p>
          </div>
        </div>
        <CheckCircle2 className="text-accent shrink-0" size={20} />
      </section>

      {/* Service Selector */}
      {services && services.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-accent">
            {isAr ? '١. اختر الخدمة الطبية' : '1. Select Treatment Service'}
          </h2>
          <div className="relative">
            <select
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className={`w-full min-h-[48px] bg-[#0e161a] border border-white/10 rounded-xl text-xs text-white focus:border-accent focus:outline-none appearance-none cursor-pointer ${
                isAr ? 'pr-10 pl-4' : 'pl-10 pr-4'
              }`}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#0e161a] text-white">
                  {isAr ? s.name_ar : s.name_en}
                </option>
              ))}
            </select>
            <Stethoscope
              className={`absolute top-1/2 -translate-y-1/2 text-[#859398] pointer-events-none ${
                isAr ? 'right-3.5' : 'left-3.5'
              }`}
              size={16}
            />
          </div>
        </section>
      )}

      {/* Dynamic Date Picker */}
      <section className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-bold text-accent">
            {isAr ? '٢. اختر تاريخ الزيارة' : '2. Choose Visit Date'}
          </h2>
          <span className="flex items-center gap-1.5 text-xs text-[#859398] font-semibold">
            <span>{isAr ? activeDayObj.monthLabelAr : activeDayObj.monthLabelEn}</span>
            <CalendarIcon size={14} className="text-accent" />
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {upcomingDays.map((day) => {
            const isSelected = day.iso === selectedDateIso;
            return (
              <button
                key={day.iso}
                type="button"
                onClick={() => setSelectedDateIso(day.iso)}
                className={`min-w-[64px] min-h-[68px] px-3 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-accent text-[#001f27] border-accent font-extrabold shadow-[0_0_16px_rgba(20,216,255,0.35)]'
                    : 'bg-[#0e161a] border-white/10 text-[#dde4e6] hover:border-accent/40'
                }`}
              >
                <span className={`text-[10px] ${isSelected ? 'text-[#001f27]/80' : 'text-[#859398]'}`}>
                  {isAr ? day.weekdayAr : day.weekdayEn}
                </span>
                <span className="text-base font-bold tabular-nums">{day.dayNum}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Time Slot Picker */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-accent">
            {isAr ? '٣. اختر التوقيت المفضل' : '3. Choose Preferred Time'}
          </h2>
          {isCheckingSlots && (
            <span className="text-[11px] text-[#859398]">
              {isAr ? 'تحديث المواعيد المتاحة...' : 'Checking live slots...'}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {timeSlots.map((slot) => {
            const isTaken = bookedSlots.includes(slot.value);
            const isSelected = slot.value === selectedSlot && !isTaken;
            return (
              <button
                key={slot.value}
                type="button"
                disabled={isTaken}
                onClick={() => setSelectedSlot(slot.value)}
                className={`min-h-[46px] flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  isTaken
                    ? 'bg-white/[0.02] border-white/5 text-[#859398]/40 line-through cursor-not-allowed'
                    : isSelected
                    ? 'bg-accent/15 border-accent text-accent shadow-[0_0_12px_rgba(20,216,255,0.2)] cursor-pointer'
                    : 'bg-[#0e161a] border-white/10 text-[#dde4e6] hover:border-accent/40 cursor-pointer'
                }`}
              >
                <Clock size={13} />
                <span className="tabular-nums">{isAr ? slot.label_ar : slot.label_en}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Patient Info */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-accent">
          {isAr ? '٤. بيانات المريض الأساسية' : '4. Patient Information'}
        </h2>
        <div className="space-y-3">
          <div className="relative">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isAr ? 'الاسم الكامل للمريض *' : 'Patient Full Name *'}
              className={`w-full min-h-[48px] bg-[#0e161a] border border-white/10 rounded-xl text-xs text-white placeholder:text-[#859398]/50 focus:border-accent focus:outline-none ${
                isAr ? 'pr-4 pl-10' : 'pl-4 pr-10'
              }`}
            />
            <User
              className={`absolute top-1/2 -translate-y-1/2 text-[#859398]/50 ${isAr ? 'left-3.5' : 'right-3.5'}`}
              size={16}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center bg-[#0e161a] border border-white/10 rounded-xl focus-within:border-accent overflow-hidden" dir="ltr">
              <span className="px-3 py-2 text-xs font-bold text-[#14d8ff] bg-[#14d8ff]/10 border-r border-white/10 shrink-0 select-none">
                🇮🇶 +964
              </span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => {
                  let val = toAsciiDigits(e.target.value);
                  val = val.replace(/^\+964/, '').replace(/^00964/, '').replace(/^964/, '');
                  if (val.startsWith('0')) val = val.slice(1);
                  setPhone(val);
                }}
                placeholder="750 123 4567 *"
                className="flex-1 min-w-0 min-h-[48px] bg-transparent px-3.5 text-sm sm:text-xs text-white placeholder:text-[#859398]/50 focus:outline-none"
                dir="ltr"
              />
              <Phone className="mx-3 text-[#859398]/50 shrink-0" size={16} />
            </div>
            <p className="text-[10px] text-[#859398] px-1">
              {isAr
                ? 'أرقام العراق فقط (+964) · تحقق فوري بدون رمز OTP'
                : 'Iraq numbers only (+964) · Simple format check, no OTP needed'}
            </p>
          </div>

          <div className="relative">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isAr ? 'البريد الإلكتروني (اختياري)' : 'Email Address (Optional)'}
              className={`w-full min-h-[48px] bg-[#0e161a] border border-white/10 rounded-xl text-xs text-white placeholder:text-[#859398]/50 focus:border-accent focus:outline-none ${
                isAr ? 'pr-4 pl-10' : 'pl-4 pr-10'
              }`}
              dir="ltr"
            />
            <Mail
              className={`absolute top-1/2 -translate-y-1/2 text-[#859398]/50 ${isAr ? 'left-3.5' : 'right-3.5'}`}
              size={16}
            />
          </div>

          <div className="relative">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isAr ? 'حالتك أو ملاحظاتك الإضافية (اختياري)' : 'Symptoms or clinic notes (Optional)'}
              className={`w-full bg-[#0e161a] border border-white/10 rounded-xl py-3.5 text-xs text-white placeholder:text-[#859398]/50 focus:border-accent focus:outline-none h-20 resize-none ${
                isAr ? 'pr-4 pl-10' : 'pl-4 pr-10'
              }`}
            />
            <FileText
              className={`absolute text-[#859398]/50 ${isAr ? 'left-3.5 top-3.5' : 'right-3.5 top-3.5'}`}
              size={16}
            />
          </div>
        </div>
      </section>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full min-h-[52px] bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] py-4 rounded-xl font-extrabold text-sm text-[#001f27] shadow-[0_4px_20px_rgba(20,216,255,0.3)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer text-center disabled:opacity-50"
      >
        {isSubmitting
          ? isAr
            ? 'جاري تسجيل الموعد...'
            : 'Scheduling Appointment...'
          : isAr
          ? 'تأكيد وحجز الموعد الفوري'
          : 'Confirm & Schedule Appointment'}
      </button>
    </form>
  );
}
