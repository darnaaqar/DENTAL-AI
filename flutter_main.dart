import 'dart:async';
import 'dart:math';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

const FirebaseOptions drMustafaFirebaseOptions = FirebaseOptions(
  apiKey: 'AIzaSyC97LcqnBIaw6L9TfZO8WUNbPHJe8hpWck',
  appId: '1:92591843930:web:676d366bb9dfbc37444663',
  messagingSenderId: '92591843930',
  projectId: 'dr-mustafa-1f25a',
  authDomain: 'dr-mustafa-1f25a.firebaseapp.com',
  databaseURL: 'https://dr-mustafa-1f25a-default-rtdb.firebaseio.com',
  storageBucket: 'dr-mustafa-1f25a.firebasestorage.app',
  measurementId: 'G-CRH1EEWV1R',
);

final FirebaseFirestore firestore = FirebaseFirestore.instance;

String? _sessionDeviceId;
String getSessionDeviceId() {
  if (_sessionDeviceId != null) return _sessionDeviceId!;
  final rnd = Random();
  final token = List.generate(12, (_) => rnd.nextInt(36).toRadixString(36)).join();
  _sessionDeviceId = 'device-$token-${DateTime.now().millisecondsSinceEpoch}';
  return _sessionDeviceId!;
}

String toAsciiDigits(String raw) {
  const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
  const easternArabic = '۰۱۲۳۴۵۶۷۸۹';
  final buf = StringBuffer();
  for (final codeUnit in raw.runes) {
    final ch = String.fromCharCode(codeUnit);
    final idx1 = arabicIndic.indexOf(ch);
    if (idx1 != -1) {
      buf.write(idx1);
      continue;
    }
    final idx2 = easternArabic.indexOf(ch);
    if (idx2 != -1) {
      buf.write(idx2);
      continue;
    }
    buf.write(ch);
  }
  return buf.toString();
}

class IraqPhoneValidation {
  final bool valid;
  final String normalized;
  final String errorAr;
  final String errorEn;

  const IraqPhoneValidation({
    required this.valid,
    required this.normalized,
    required this.errorAr,
    required this.errorEn,
  });
}

IraqPhoneValidation validateAndNormalizeIraqPhone(String raw) {
  final cleaned = toAsciiDigits(raw).replaceAll(RegExp(r'[\s\-().]'), '').trim();
  if (cleaned.isEmpty) {
    return const IraqPhoneValidation(
      valid: false,
      normalized: '',
      errorAr: 'يرجى إدخال رقم الهاتف العراقي (+964).',
      errorEn: 'Please enter an Iraqi phone number (+964).',
    );
  }

  if ((cleaned.startsWith('+') && !cleaned.startsWith('+964')) ||
      (cleaned.startsWith('00') && !cleaned.startsWith('00964'))) {
    return IraqPhoneValidation(
      valid: false,
      normalized: cleaned,
      errorAr: 'يُقبل فقط أرقام العراق التي تبدأ بـ +964 (مثال: +964 750 123 4567).',
      errorEn: 'Only Iraqi phone numbers (+964) are accepted (e.g. +964 750 123 4567).',
    );
  }

  var local = cleaned;
  if (local.startsWith('+964')) {
    local = local.substring(4);
  } else if (local.startsWith('00964')) {
    local = local.substring(5);
  } else if (local.startsWith('964')) {
    local = local.substring(3);
  }
  if (local.startsWith('0')) {
    local = local.substring(1);
  }

  if (!RegExp(r'^7[3-9]\d{8}$').hasMatch(local)) {
    return IraqPhoneValidation(
      valid: false,
      normalized: cleaned,
      errorAr: 'يرجى إدخال رقم عراقي صحيح من 10 أرقام بعد +964 (مثال: 750 123 4567).',
      errorEn: 'Please enter a valid 10-digit Iraqi mobile number after +964 (e.g. 750 123 4567).',
    );
  }

  return IraqPhoneValidation(
    valid: true,
    normalized: '+964$local',
    errorAr: '',
    errorEn: '',
  );
}

String normalizePhone(String raw) {
  final check = validateAndNormalizeIraqPhone(raw);
  if (check.valid) return check.normalized;
  return toAsciiDigits(raw).replaceAll(RegExp(r'[\s\-().]'), '').trim();
}

Future<void> launchExternalLink(String rawUrl) async {
  final uri = Uri.tryParse(rawUrl.trim());
  if (uri == null) return;
  try {
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  } catch (e) {
    debugPrint('Could not launch $rawUrl: $e');
  }
}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (Firebase.apps.isEmpty) {
    await Firebase.initializeApp(options: drMustafaFirebaseOptions);
  }
  // Disable local disk persistence so all clinic & booking data stays strictly on Firebase
  firestore.settings = const Settings(persistenceEnabled: false);
  runApp(const DentalClinicApp());
}

Widget buildSlowDownloadImage({
  required String url,
  double? width,
  double? height,
  BoxFit fit = BoxFit.cover,
}) {
  if (url.isEmpty) {
    return Container(
      width: width,
      height: height,
      color: const Color(0xFF161D1F),
      child: const Icon(Icons.medical_services_outlined, color: Color(0xFF14D8FF), size: 28),
    );
  }
  return Image.network(
    url,
    width: width,
    height: height,
    fit: fit,
    frameBuilder: (context, child, frame, wasSynchronouslyLoaded) {
      if (wasSynchronouslyLoaded) return child;
      return AnimatedOpacity(
        opacity: frame != null ? 1.0 : 0.0,
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeOut,
        child: frame != null
            ? child
            : Container(
                width: width,
                height: height,
                color: const Color(0xFF161D1F),
                child: const Center(
                  child: SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Color(0xFF14D8FF),
                    ),
                  ),
                ),
              ),
      );
    },
    errorBuilder: (context, error, stackTrace) => Container(
      width: width,
      height: height,
      color: const Color(0xFF161D1F),
      child: const Icon(Icons.image_not_supported_outlined, color: Colors.white24, size: 24),
    ),
  );
}

Widget _buildProfileImage({required double size, double borderWidth = 2}) {
  return Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      color: const Color(0xFF14D8FF).withOpacity(0.18),
      border: Border.all(color: const Color(0xFF14D8FF), width: borderWidth),
      boxShadow: [
        BoxShadow(
          color: const Color(0xFF14D8FF).withOpacity(0.35),
          blurRadius: 18,
          spreadRadius: 2,
        ),
      ],
    ),
    child: ClipOval(
      child: Image.asset(
        'src/assets/images/doctor_mustafa_uploaded.png',
        fit: BoxFit.cover,
        errorBuilder: (context, error, stackTrace) {
          return const Center(
            child: Icon(Icons.person, color: Color(0xFF14D8FF), size: 42),
          );
        },
      ),
    ),
  );
}

class DentalClinicApp extends StatelessWidget {
  const DentalClinicApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Dr. Mustafa Al-Rifaie',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF0E1417),
        primaryColor: const Color(0xFF14D8FF),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFF14D8FF),
          secondary: Color(0xFF03D4ED),
          surface: Color(0xFF161D1F),
        ),
      ),
      home: const MainLayoutScreen(),
    );
  }
}

class MainLayoutScreen extends StatefulWidget {
  const MainLayoutScreen({super.key});

  @override
  State<MainLayoutScreen> createState() => _MainLayoutScreenState();
}

class _MainLayoutScreenState extends State<MainLayoutScreen> {
  String _activeTab = 'home';
  String _locale = 'ar';
  String? _selectedServiceId;
  String? _preselectedBookingServiceId;
  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();

  bool _isLoading = true;
  String? _error;

  Map<String, dynamic>? _settings;
  List<Map<String, dynamic>> _doctors = [];
  List<Map<String, dynamic>> _services = [];
  List<Map<String, dynamic>> _gallery = [];

  bool get isAr => _locale == 'ar';

  @override
  void initState() {
    super.initState();
    _fetchFirebaseData();
  }

  Future<void> _fetchFirebaseData() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      const serverOnly = GetOptions(source: Source.server);

      // 1. Settings (try settings/clinic first, fallback to first document in settings)
      Map<String, dynamic>? loadedSettings;
      final clinicDoc = await firestore.collection('settings').doc('clinic').get(serverOnly);
      if (clinicDoc.exists && clinicDoc.data() != null) {
        loadedSettings = {'id': clinicDoc.id, ...clinicDoc.data()!};
      } else {
        final settingsSnap = await firestore.collection('settings').get(serverOnly);
        if (settingsSnap.docs.isNotEmpty) {
          final first = settingsSnap.docs.first;
          loadedSettings = {'id': first.id, ...first.data()};
        }
      }

      // 2. Doctors
      final doctorsSnap = await firestore.collection('doctors').get(serverOnly);
      final loadedDoctors = doctorsSnap.docs
          .map((d) => {'id': d.id, ...d.data()})
          .toList()
        ..sort((a, b) => (a['created_at'] ?? '').toString().compareTo((b['created_at'] ?? '').toString()));

      // 3. Services
      final servicesSnap = await firestore.collection('services').get(serverOnly);
      final loadedServices = servicesSnap.docs
          .map((d) => {'id': d.id, ...d.data()})
          .where((s) => s['active'] != false)
          .toList()
        ..sort((a, b) {
          final aOrder = int.tryParse((a['sort_order'] ?? '99').toString()) ?? 99;
          final bOrder = int.tryParse((b['sort_order'] ?? '99').toString()) ?? 99;
          return aOrder.compareTo(bOrder);
        });

      // 4. Gallery
      final gallerySnap = await firestore.collection('gallery').get(serverOnly);
      final loadedGallery = gallerySnap.docs
          .map((d) => {'id': d.id, ...d.data()})
          .toList()
        ..sort((a, b) => (b['created_at'] ?? '').toString().compareTo((a['created_at'] ?? '').toString()));

      if (!mounted) return;
      setState(() {
        _settings = loadedSettings;
        _doctors = loadedDoctors;
        _services = loadedServices;
        _gallery = loadedGallery;
        _isLoading = false;
        _error = null;
      });
    } catch (e) {
      debugPrint('Error fetching live data from Firebase: $e');
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _error = e.toString();
      });
    }
  }

  void _onNavigate(String tab, [String? serviceId]) {
    setState(() {
      if (tab == 'service-details' && serviceId != null) {
        _selectedServiceId = serviceId;
      }
      if (tab == 'booking') {
        _preselectedBookingServiceId = serviceId;
      }
      _activeTab = tab;
    });
  }

  String _tr(String key) {
    final Map<String, Map<String, String>> translations = {
      'title': {
        'ar': (_settings?['clinic_name_ar'] ?? 'د. مصطفى الرفاعي').toString(),
        'en': (_settings?['clinic_name_en'] ?? 'Dr. Mustafa Al-Rifaie').toString(),
      },
      'subtitle': {
        'ar': (_settings?['slogan_ar'] ?? 'طب وتجميل الأسنان').toString(),
        'en': (_settings?['slogan_en'] ?? 'Dental Care & Aesthetics').toString(),
      },
      'home': {'ar': 'الرئيسية', 'en': 'Home'},
      'services': {'ar': 'الخدمات المميزة', 'en': 'Services'},
      'service-details': {'ar': 'تفاصيل الخدمة', 'en': 'Service Details'},
      'gallery': {'ar': 'معرض نجاحاتنا', 'en': 'Gallery'},
      'booking': {'ar': 'احجز موعدك', 'en': 'Booking'},
      'map': {'ar': 'خريطة العيادة', 'en': 'Clinic Map'},
      'about': {'ar': 'عن الدكتور', 'en': 'About'},
      'contact': {'ar': 'تواصل معنا', 'en': 'Contact'},
      'philosophy_title': {'ar': 'فلسفة العيادة الذكية', 'en': 'Smart Clinical Philosophy'},
      'philosophy_text': {
        'ar': 'عيادة تجميل وزراعة الأسنان المتخصصة والمجهزة بأرقى تقنيات المسح الضوئي الرقمية والنمذجة لتصميم الابتسامة الأنسب لملامحك وبدون أي ألم.',
        'en': 'Specialized dental care clinic outfitted with digital imaging & modeling systems to craft your perfect smile, pain-free.',
      },
      'help_desk': {'ar': 'اتصال وحجز سريع', 'en': 'Instant Help Desk'},
      'telephone': {'ar': 'رقم العيادة', 'en': 'Clinic Telephone'},
      'whatsapp': {'ar': 'الواتساب الطبي', 'en': 'Clinical WhatsApp'},
    };
    return translations[key]?[_locale] ?? key;
  }

  Widget _renderContent() {
    final doctor = _doctors.isNotEmpty ? _doctors.first : null;
    switch (_activeTab) {
      case 'home':
        return HomeScreen(
          locale: _locale,
          onNavigate: _onNavigate,
          settings: _settings,
          doctor: doctor,
          services: _services,
        );
      case 'services':
        return ServicesScreen(
          locale: _locale,
          onNavigate: _onNavigate,
          services: _services,
        );
      case 'service-details':
        return ServiceDetailsScreen(
          locale: _locale,
          serviceId: _selectedServiceId,
          services: _services,
          onBack: () => _onNavigate('services'),
          onNavigate: _onNavigate,
        );
      case 'gallery':
        return GalleryScreen(
          locale: _locale,
          galleryItems: _gallery,
          onNavigate: _onNavigate,
        );
      case 'booking':
        return BookingScreen(
          locale: _locale,
          doctor: doctor,
          services: _services,
          preselectedServiceId: _preselectedBookingServiceId,
        );
      case 'about':
        return AboutScreen(locale: _locale, doctors: _doctors);
      case 'map':
        return ClinicMapScreen(
          locale: _locale,
          settings: _settings,
          onNavigate: _onNavigate,
        );
      case 'contact':
        return ContactScreen(locale: _locale, settings: _settings);
      default:
        return HomeScreen(
          locale: _locale,
          onNavigate: _onNavigate,
          settings: _settings,
          doctor: doctor,
          services: _services,
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        backgroundColor: const Color(0xFF0E1417),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              CustomPaint(size: const Size(64, 64), painter: ToothPainter()),
              const SizedBox(height: 24),
              const CircularProgressIndicator(color: Color(0xFF14D8FF)),
              const SizedBox(height: 16),
              Text(
                isAr ? 'جاري الاتصال بقاعدة بيانات Firebase...' : 'Syncing live data from Firebase...',
                style: const TextStyle(color: Colors.white54, fontSize: 13),
              ),
            ],
          ),
        ),
      );
    }

    if (_error != null || _settings == null) {
      return Scaffold(
        backgroundColor: const Color(0xFF0E1417),
        body: Padding(
          padding: const EdgeInsets.all(32.0),
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.cloud_off, color: Colors.redAccent, size: 64),
                const SizedBox(height: 16),
                Text(
                  isAr ? 'خطأ في الاتصال بقاعدة البيانات' : 'Firebase Connection Error',
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Text(
                  _error ?? (isAr ? 'تعذر تحميل إعدادات العيادة من السيرفر.' : 'Could not load clinic settings from server.'),
                  style: const TextStyle(fontSize: 12, color: Colors.white54),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: _fetchFirebaseData,
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF14D8FF)),
                  child: Text(
                    isAr ? 'إعادة المحاولة' : 'Retry Connection',
                    style: const TextStyle(color: Colors.black, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final titleText = _activeTab == 'home' ? _tr('title') : _tr(_activeTab);

    return Directionality(
      textDirection: isAr ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        key: _scaffoldKey,
        drawer: _buildDrawer(),
        appBar: AppBar(
          backgroundColor: const Color(0xFF0E1417),
          elevation: 0,
          leading: _activeTab == 'home'
              ? IconButton(
                  icon: const Icon(Icons.menu, color: Colors.white, size: 28),
                  onPressed: () => _scaffoldKey.currentState?.openDrawer(),
                )
              : IconButton(
                  icon: Icon(
                    isAr ? Icons.chevron_right : Icons.chevron_left,
                    color: const Color(0xFF14D8FF),
                    size: 28,
                  ),
                  onPressed: () => setState(() {
                    _activeTab = _activeTab == 'service-details' ? 'services' : 'home';
                  }),
                ),
          title: _activeTab == 'home'
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      titleText,
                      style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Colors.white),
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      _tr('subtitle'),
                      style: const TextStyle(fontSize: 10, color: Color(0xFF859398)),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                )
              : Text(
                  titleText,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF14D8FF),
                    shadows: [Shadow(color: Color(0x6614D8FF), blurRadius: 10)],
                  ),
                ),
          actions: [
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              padding: const EdgeInsets.all(2),
              decoration: BoxDecoration(
                color: const Color(0xFF161D1F),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: Colors.white.withOpacity(0.08)),
              ),
              child: Row(
                children: [
                  _buildLanguageButton('ar', 'عربي'),
                  _buildLanguageButton('en', 'EN'),
                ],
              ),
            ),
          ],
        ),
        body: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [Color(0xFF000A12), Color(0xFF021622), Color(0xFF000508)],
            ),
          ),
          child: _renderContent(),
        ),
      ),
    );
  }

  Widget _buildLanguageButton(String langCode, String label) {
    final isSelected = _locale == langCode;
    return GestureDetector(
      onTap: () => setState(() => _locale = langCode),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(15),
          gradient: isSelected
              ? const LinearGradient(colors: [Color(0xFF03D4ED), Color(0xFF14D8FF)])
              : null,
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w900,
            color: isSelected ? const Color(0xFF001F27) : const Color(0xFF859398),
          ),
        ),
      ),
    );
  }

  Widget _buildDrawer() {
    final doctor = _doctors.isNotEmpty ? _doctors.first : null;
    final phone = (_settings?['phone'] ?? '+964 750 123 4567').toString();
    final whatsapp = (_settings?['whatsapp'] ?? '9647501234567').toString();
    final cleanWa = whatsapp.replaceAll(RegExp(r'[^\d]'), '');

    return Drawer(
      backgroundColor: const Color(0xFF0B0F11),
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(22.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Row(
                      children: [
                        _buildProfileImage(size: 46, borderWidth: 1.5),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                isAr
                                    ? (doctor?['full_name_ar'] ?? 'د. مصطفى الرفاعي').toString()
                                    : (doctor?['full_name_en'] ?? 'Dr. Mustafa Al-Rifaie').toString(),
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.white),
                                overflow: TextOverflow.ellipsis,
                              ),
                              Text(
                                isAr
                                    ? (doctor?['title_ar'] ?? 'طب وتجميل الأسنان').toString()
                                    : (doctor?['title_en'] ?? 'Dental Aesthetics').toString(),
                                style: const TextStyle(fontSize: 10, color: Color(0xFF14D8FF), fontWeight: FontWeight.bold),
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, color: Color(0xFF859398), size: 20),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Expanded(
                child: ListView(
                  children: [
                    _buildDrawerNavItem('home', Icons.home_outlined),
                    _buildDrawerNavItem('services', Icons.bolt),
                    _buildDrawerNavItem('gallery', Icons.image_outlined),
                    _buildDrawerNavItem('booking', Icons.calendar_today_outlined),
                    _buildDrawerNavItem('map', Icons.map_outlined),
                    _buildDrawerNavItem('about', Icons.person_outline),
                    _buildDrawerNavItem('contact', Icons.mail_outline),
                  ],
                ),
              ),
              const Divider(color: Colors.white10),
              const SizedBox(height: 10),
              Text(_tr('help_desk'), style: const TextStyle(fontSize: 10, color: Color(0xFF859398), fontWeight: FontWeight.bold)),
              const SizedBox(height: 10),
              _buildDrawerActionCard(
                icon: Icons.phone_outlined,
                color: const Color(0xFF14D8FF),
                title: _tr('telephone'),
                subtitle: phone,
                onTap: () => launchExternalLink('tel:${phone.replaceAll(RegExp(r'\s+'), '')}'),
              ),
              const SizedBox(height: 8),
              _buildDrawerActionCard(
                icon: Icons.chat_bubble_outline,
                color: Colors.greenAccent,
                title: _tr('whatsapp'),
                subtitle: '+$cleanWa',
                onTap: () => launchExternalLink('https://wa.me/$cleanWa'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildDrawerNavItem(String tab, IconData icon) {
    final isSelected = _activeTab == tab;
    return GestureDetector(
      onTap: () {
        Navigator.of(context).pop();
        _onNavigate(tab);
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 6),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? const Color(0xFF14D8FF).withOpacity(0.35) : Colors.transparent,
          ),
          color: isSelected ? const Color(0xFF14D8FF).withOpacity(0.08) : Colors.white.withOpacity(0.02),
        ),
        child: Row(
          children: [
            Icon(icon, color: isSelected ? const Color(0xFF14D8FF) : const Color(0xFF859398), size: 18),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                _tr(tab),
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: isSelected ? const Color(0xFF14D8FF) : const Color(0xFFDDE4E6),
                ),
              ),
            ),
            Icon(isAr ? Icons.chevron_left : Icons.chevron_right, size: 14, color: Colors.white24),
          ],
        ),
      ),
    );
  }

  Widget _buildDrawerActionCard({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.03),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.white.withOpacity(0.06)),
        ),
        child: Row(
          children: [
            Icon(icon, color: color, size: 17),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 10, color: Color(0xFF859398))),
                  Text(subtitle, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class ToothPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFF14D8FF)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final path = Path();
    path.moveTo(size.width * 0.5, size.height * 0.15);
    path.cubicTo(size.width * 0.32, size.height * 0.15, size.width * 0.23, size.height * 0.20, size.width * 0.23, size.height * 0.35);
    path.cubicTo(size.width * 0.23, size.height * 0.48, size.width * 0.30, size.height * 0.55, size.width * 0.33, size.height * 0.74);
    path.cubicTo(size.width * 0.34, size.height * 0.81, size.width * 0.41, size.height * 0.83, size.width * 0.45, size.height * 0.80);
    path.cubicTo(size.width * 0.47, size.height * 0.78, size.width * 0.50, size.height * 0.76, size.width * 0.50, size.height * 0.70);
    path.cubicTo(size.width * 0.50, size.height * 0.76, size.width * 0.53, size.height * 0.78, size.width * 0.55, size.height * 0.80);
    path.cubicTo(size.width * 0.59, size.height * 0.83, size.width * 0.66, size.height * 0.81, size.width * 0.67, size.height * 0.74);
    path.cubicTo(size.width * 0.70, size.height * 0.55, size.width * 0.77, size.height * 0.48, size.width * 0.77, size.height * 0.35);
    path.cubicTo(size.width * 0.77, size.height * 0.20, size.width * 0.68, size.height * 0.15, size.width * 0.5, size.height * 0.15);
    path.close();

    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(CustomPainter oldDelegate) => false;
}

class HomeScreen extends StatefulWidget {
  final String locale;
  final void Function(String tab, [String? serviceId]) onNavigate;
  final Map<String, dynamic>? settings;
  final Map<String, dynamic>? doctor;
  final List<Map<String, dynamic>> services;

  const HomeScreen({
    super.key,
    required this.locale,
    required this.onNavigate,
    this.settings,
    this.doctor,
    this.services = const [],
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _pulseController;

  bool get isAr => widget.locale == 'ar';

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2800),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  String? _findServiceId(String keyword) {
    if (widget.services.isEmpty) return null;
    final kw = keyword.toLowerCase();
    for (final s in widget.services) {
      final nameEn = (s['name_en'] ?? '').toString().toLowerCase();
      final nameAr = (s['name_ar'] ?? '').toString().toLowerCase();
      final icon = (s['icon'] ?? '').toString().toLowerCase();
      final desc = (s['short_desc_en'] ?? '').toString().toLowerCase();
      if (nameEn.contains(kw) || nameAr.contains(kw) || icon.contains(kw) || desc.contains(kw)) {
        return s['id']?.toString();
      }
    }
    return widget.services.first['id']?.toString();
  }

  @override
  Widget build(BuildContext context) {
    final phone = (widget.settings?['phone'] ?? '+964 750 123 4567').toString();
    final cleanTel = phone.replaceAll(RegExp(r'\s+'), '');
    final screenHeight = MediaQuery.of(context).size.height;
    final hudHeight = (screenHeight * 0.46).clamp(360.0, 480.0);

    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Full-Bleed Borderless Ambient Neon HUD Stage blending directly into background
          AnimatedBuilder(
            animation: _pulseController,
            builder: (context, child) {
              final t = _pulseController.value;
              return Container(
                width: double.infinity,
                height: hudHeight,
                decoration: BoxDecoration(
                  gradient: RadialGradient(
                    center: Alignment.center,
                    radius: 0.72 + (0.06 * t),
                    colors: [
                      const Color(0xFF14D8FF).withOpacity(0.15 + (0.08 * t)),
                      const Color(0xFF14D8FF).withOpacity(0.05),
                      Colors.transparent,
                    ],
                    stops: const [0.0, 0.46, 0.92],
                  ),
                ),
                child: child,
              );
            },
            child: Stack(
              alignment: Alignment.center,
              children: [
                // Outer ambient orbit ring
                Container(
                  width: 274,
                  height: 274,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.16), width: 1.0),
                  ),
                ),
                // Inner glowing halo
                Container(
                  width: 218,
                  height: 218,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.32), width: 1.5),
                    boxShadow: [BoxShadow(color: const Color(0xFF14D8FF).withOpacity(0.14), blurRadius: 36)],
                  ),
                ),

                // Part 5: Center Doctor Image -> About Screen
                GestureDetector(
                  onTap: () => widget.onNavigate('about'),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _buildProfileImage(size: 168, borderWidth: 3),
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        decoration: BoxDecoration(
                          color: const Color(0xFF14D8FF).withOpacity(0.16),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.45)),
                        ),
                        child: Text(
                          isAr ? 'عن الدكتور' : 'About Doctor',
                          style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
                        ),
                      ),
                    ],
                  ),
                ),

                // Part 1: Upper Left Icon -> Whitening
                _buildOrbitNode(
                  top: 24,
                  left: 18,
                  icon: Icons.auto_awesome,
                  label: isAr ? 'تبييض' : 'Whitening',
                  onTap: () => widget.onNavigate('service-details', _findServiceId('white')),
                ),

                // Part 2: Lower Left Icon -> Implants
                _buildOrbitNode(
                  bottom: 28,
                  left: 18,
                  icon: Icons.dns_outlined,
                  label: isAr ? 'زراعة' : 'Implants',
                  onTap: () => widget.onNavigate('service-details', _findServiceId('implant')),
                ),

                // Part 3: Upper Right Icon -> Aligners / Orthodontics
                _buildOrbitNode(
                  top: 24,
                  right: 18,
                  icon: Icons.grid_on_outlined,
                  label: isAr ? 'تقويم' : 'Aligners',
                  onTap: () => widget.onNavigate('service-details', _findServiceId('aligner')),
                ),

                // Part 4: Lower Right Icon -> Veneers
                _buildOrbitNode(
                  bottom: 70,
                  right: 18,
                  icon: Icons.shield_outlined,
                  label: isAr ? 'فينير' : 'Veneers',
                  onTap: () => widget.onNavigate('service-details', _findServiceId('veneer')),
                ),

                // Floating Quick Call Button inside HUD
                Positioned(
                  bottom: 14,
                  right: 18,
                  child: GestureDetector(
                    onTap: () => launchExternalLink('tel:$cleanTel'),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(12),
                        gradient: const LinearGradient(colors: [Color(0xFF03D4ED), Color(0xFF14D8FF)]),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFF14D8FF).withOpacity(0.45),
                            blurRadius: 16,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.phone, color: Color(0xFF001F27), size: 14),
                          const SizedBox(width: 6),
                          Text(
                            isAr ? 'اتصال سريع' : 'Quick Call',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFF001F27),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18),
            child: Column(
              children: [
                const SizedBox(height: 12),
                Text(
                  isAr
                      ? (widget.settings?['slogan_ar'] ?? 'إبتسامة صحية.. مظهر أجمل.. حياة أفضل').toString()
                      : (widget.settings?['slogan_en'] ?? 'Healthy smile.. Beautiful look.. Better life').toString(),
                  style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Colors.white),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),

                // 4 Quick Service Cards
                Row(
                  children: [
                    _buildServiceCard(
                      arLabel: 'تبييض الأسنان',
                      enLabel: 'Whitening',
                      icon: Icons.auto_awesome,
                      onTap: () => widget.onNavigate('service-details', _findServiceId('white')),
                    ),
                    _buildServiceCard(
                      arLabel: 'الفينير',
                      enLabel: 'Veneers',
                      icon: Icons.shield_outlined,
                      onTap: () => widget.onNavigate('service-details', _findServiceId('veneer')),
                    ),
                    _buildServiceCard(
                      arLabel: 'زراعة الأسنان',
                      enLabel: 'Implants',
                      icon: Icons.dns_outlined,
                      onTap: () => widget.onNavigate('service-details', _findServiceId('implant')),
                    ),
                    _buildServiceCard(
                      arLabel: 'تقويم الأسنان',
                      enLabel: 'Aligners',
                      icon: Icons.grid_on_outlined,
                      onTap: () => widget.onNavigate('service-details', _findServiceId('aligner')),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Portals to All Services & Cases Gallery
                Row(
                  children: [
                    Expanded(
                      child: GestureDetector(
                        onTap: () => widget.onNavigate('services'),
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: const Color(0xFF09151C).withOpacity(0.85),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.22)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(Icons.medical_services_outlined, color: Color(0xFF14D8FF), size: 20),
                              const SizedBox(height: 8),
                              Text(
                                isAr ? 'جميع الخدمات الطبية' : 'All Clinical Services',
                                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white),
                              ),
                              Text(
                                '${widget.services.length}+ ${isAr ? 'خدمة متوفرة' : 'Services'}',
                                style: const TextStyle(fontSize: 10, color: Color(0xFF859398)),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: GestureDetector(
                        onTap: () => widget.onNavigate('gallery'),
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: const Color(0xFF09151C).withOpacity(0.85),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: Colors.purpleAccent.withOpacity(0.25)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(Icons.photo_library_outlined, color: Colors.purpleAccent, size: 20),
                              const SizedBox(height: 8),
                              Text(
                                isAr ? 'معرض الصور والحالات' : 'Cases Gallery',
                                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white),
                              ),
                              Text(
                                isAr ? 'نتائج حقيقية قبل وبعد' : 'Before & After cases',
                                style: const TextStyle(fontSize: 10, color: Color(0xFF859398)),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Primary Booking CTA
                GestureDetector(
                  onTap: () => widget.onNavigate('booking'),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(vertical: 15, horizontal: 20),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF14D8FF).withOpacity(0.35),
                          blurRadius: 15,
                          offset: const Offset(0, 4),
                        ),
                      ],
                      gradient: const LinearGradient(colors: [Color(0xFF03D4ED), Color(0xFF14D8FF)]),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              isAr ? 'احجز موعدك الآن' : 'Book Your Appointment Now',
                              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF001F27)),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              isAr ? 'حجز مباشر ومربوط بالعيادة' : 'Direct live scheduling with the clinic',
                              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFF001F27)),
                            ),
                          ],
                        ),
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.18),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Center(child: Icon(Icons.calendar_month, color: Color(0xFF001F27), size: 24)),
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Text('✦', style: TextStyle(color: Color(0xFF14D8FF), fontSize: 14)),
                    const SizedBox(width: 8),
                    Text(
                      isAr ? 'نهتم بابتسامتك' : 'We care about your smile',
                      style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.white),
                    ),
                    const SizedBox(width: 8),
                    const Text('✦', style: TextStyle(color: Color(0xFF14D8FF), fontSize: 14)),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildOrbitNode({
    double? top,
    double? left,
    double? right,
    double? bottom,
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return Positioned(
      top: top,
      left: left,
      right: right,
      bottom: bottom,
      child: GestureDetector(
        onTap: onTap,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 54,
              height: 54,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0xFF061822).withOpacity(0.82),
                border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.5), width: 1.5),
                boxShadow: [
                  BoxShadow(color: const Color(0xFF14D8FF).withOpacity(0.28), blurRadius: 14),
                ],
              ),
              child: Center(child: Icon(icon, color: const Color(0xFF14D8FF), size: 24)),
            ),
            const SizedBox(height: 4),
            Text(
              label,
              style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildServiceCard({
    required String arLabel,
    required String enLabel,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 4),
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
          decoration: BoxDecoration(
            color: const Color(0xFF09151C).withOpacity(0.75),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.18)),
          ),
          child: Column(
            children: [
              Icon(icon, color: const Color(0xFF14D8FF), size: 26),
              const SizedBox(height: 8),
              Text(
                isAr ? arLabel : enLabel,
                style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.white),
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ServicesScreen extends StatelessWidget {
  final String locale;
  final void Function(String tab, [String? serviceId]) onNavigate;
  final List<Map<String, dynamic>> services;

  const ServicesScreen({
    super.key,
    required this.locale,
    required this.onNavigate,
    required this.services,
  });

  bool get isAr => locale == 'ar';

  @override
  Widget build(BuildContext context) {
    if (services.isEmpty) {
      return Center(
        child: Text(
          isAr ? 'لا توجد خدمات حالية.' : 'No active services.',
          style: const TextStyle(color: Colors.white38),
        ),
      );
    }

    return ListView.builder(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      itemCount: services.length,
      itemBuilder: (context, index) {
        final item = services[index];
        final id = item['id']?.toString();
        final title = (isAr ? (item['name_ar'] ?? '') : (item['name_en'] ?? '')).toString();
        final desc = (isAr ? (item['short_desc_ar'] ?? item['details_ar'] ?? '') : (item['short_desc_en'] ?? item['details_en'] ?? '')).toString();
        final image = (item['image_url'] ?? '').toString();

        return GestureDetector(
          onTap: () => onNavigate('service-details', id),
          child: Container(
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.03),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: Colors.white.withOpacity(0.08)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (image.isNotEmpty)
                  ClipRRect(
                    borderRadius: const BorderRadius.vertical(top: Radius.circular(18)),
                    child: buildSlowDownloadImage(
                      url: image,
                      height: 140,
                      width: double.infinity,
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        desc,
                        style: const TextStyle(fontSize: 12, color: Color(0xFFBBC9CE), height: 1.5),
                      ),
                      const SizedBox(height: 14),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            isAr ? 'عرض التفاصيل والحجز' : 'View Details & Book',
                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white),
                          ),
                          Icon(
                            isAr ? Icons.arrow_back : Icons.arrow_forward,
                            color: const Color(0xFF14D8FF),
                            size: 16,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class ServiceDetailsScreen extends StatelessWidget {
  final String locale;
  final String? serviceId;
  final List<Map<String, dynamic>> services;
  final VoidCallback onBack;
  final void Function(String tab, [String? serviceId]) onNavigate;

  const ServiceDetailsScreen({
    super.key,
    required this.locale,
    required this.serviceId,
    required this.services,
    required this.onBack,
    required this.onNavigate,
  });

  bool get isAr => locale == 'ar';

  @override
  Widget build(BuildContext context) {
    if (services.isEmpty) {
      return Center(
        child: Text(isAr ? 'الخدمة غير متوفرة' : 'Service unavailable', style: const TextStyle(color: Colors.white54)),
      );
    }

    final service = services.firstWhere(
      (s) => s['id']?.toString() == serviceId,
      orElse: () => services.first,
    );

    final id = service['id']?.toString();
    final name = (isAr ? (service['name_ar'] ?? '') : (service['name_en'] ?? '')).toString();
    final altName = (isAr ? (service['name_en'] ?? '') : (service['name_ar'] ?? '')).toString();
    final details = (isAr ? (service['details_ar'] ?? service['short_desc_ar'] ?? '') : (service['details_en'] ?? service['short_desc_en'] ?? '')).toString();
    final imageUrl = (service['image_url'] ?? '').toString();
    final duration = (isAr ? (service['duration_ar'] ?? '٤٥ - ٦٠ دقيقة') : (service['duration_en'] ?? '45 - 60 minutes')).toString();
    final price = (isAr ? (service['price_ar'] ?? 'حسب الاستشارة') : (service['price_en'] ?? 'Consultation required')).toString();
    final recovery = (isAr ? (service['recovery_ar'] ?? 'فوري') : (service['recovery_en'] ?? 'Immediate')).toString();
    final benefitsRaw = (isAr ? (service['benefits_ar'] ?? '') : (service['benefits_en'] ?? '')).toString();
    final benefits = benefitsRaw
        .split(RegExp(r'[|،]'))
        .map((b) => b.trim())
        .where((b) => b.isNotEmpty)
        .toList();

    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (imageUrl.isNotEmpty)
            ClipRRect(
              borderRadius: BorderRadius.circular(20),
              child: buildSlowDownloadImage(url: imageUrl, height: 200, width: double.infinity),
            ),
          const SizedBox(height: 18),
          Text(name, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: Colors.white)),
          const SizedBox(height: 4),
          Text(altName, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF))),
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.03),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withOpacity(0.06)),
            ),
            child: Text(
              details,
              style: const TextStyle(fontSize: 13, color: Color(0xFFBBC9CE), height: 1.6),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              _statCard(Icons.schedule, isAr ? 'المدة' : 'Duration', duration),
              const SizedBox(width: 8),
              _statCard(Icons.payments_outlined, isAr ? 'التكلفة' : 'Cost', price),
              const SizedBox(width: 8),
              _statCard(Icons.healing_outlined, isAr ? 'التعافي' : 'Recovery', recovery),
            ],
          ),
          if (benefits.isNotEmpty) ...[
            const SizedBox(height: 20),
            Text(
              isAr ? 'الفوائد والميزات' : 'Key Benefits',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
            ),
            const SizedBox(height: 10),
            ...benefits.map((b) => Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0D1417),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.15)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.verified_outlined, color: Color(0xFF14D8FF), size: 16),
                      const SizedBox(width: 10),
                      Expanded(child: Text(b, style: const TextStyle(fontSize: 12, color: Color(0xFFDDE4E6)))),
                    ],
                  ),
                )),
          ],
          const SizedBox(height: 22),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => onNavigate('gallery'),
                  style: OutlinedButton.styleFrom(
                    side: BorderSide(color: const Color(0xFF14D8FF).withOpacity(0.4)),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  icon: const Icon(Icons.photo_library_outlined, color: Color(0xFF14D8FF), size: 18),
                  label: Text(
                    isAr ? 'معرض الحالات' : 'Gallery',
                    style: const TextStyle(color: Color(0xFF14D8FF), fontWeight: FontWeight.bold),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 2,
                child: ElevatedButton.icon(
                  onPressed: () => onNavigate('booking', id),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF14D8FF),
                    foregroundColor: const Color(0xFF001F27),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  icon: const Icon(Icons.calendar_month, size: 18),
                  label: Text(
                    isAr ? 'احجز هذه الخدمة' : 'Book This Service',
                    style: const TextStyle(fontWeight: FontWeight.w900),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _statCard(IconData icon, String label, String value) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF101719),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white.withOpacity(0.06)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: const Color(0xFF14D8FF), size: 18),
            const SizedBox(height: 6),
            Text(label, style: const TextStyle(fontSize: 10, color: Color(0xFF859398))),
            const SizedBox(height: 2),
            Text(
              value,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.white),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }
}

class GalleryScreen extends StatefulWidget {
  final String locale;
  final List<Map<String, dynamic>> galleryItems;
  final void Function(String tab, [String? serviceId])? onNavigate;

  const GalleryScreen({
    super.key,
    required this.locale,
    required this.galleryItems,
    this.onNavigate,
  });

  @override
  State<GalleryScreen> createState() => _GalleryScreenState();
}

class _GalleryScreenState extends State<GalleryScreen> {
  String _activeCategory = 'all';

  bool get isAr => widget.locale == 'ar';

  @override
  Widget build(BuildContext context) {
    final uniqueCats = widget.galleryItems
        .map((e) => (e['category'] ?? '').toString())
        .where((c) => c.isNotEmpty)
        .toSet()
        .toList();

    final categories = [
      {'id': 'all', 'label': isAr ? 'الكل' : 'All'},
    ];

    for (final cat in uniqueCats) {
      String label = cat;
      if (cat == 'before_after') {
        label = isAr ? 'حالات ناجحة' : 'Before & After';
      } else if (cat == 'clinic') {
        label = isAr ? 'العيادة' : 'Clinic';
      } else if (cat == 'technology') {
        label = isAr ? 'التقنيات' : 'Technology';
      }
      categories.add({'id': cat, 'label': label});
    }

    final filtered = _activeCategory == 'all'
        ? widget.galleryItems
        : widget.galleryItems.where((element) => element['category'] == _activeCategory).toList();

    if (widget.galleryItems.isEmpty) {
      return Center(
        child: Text(isAr ? 'لا توجد صور.' : 'No photos.', style: const TextStyle(color: Colors.white38)),
      );
    }

    return Column(
      children: [
        SizedBox(
          height: 52,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            itemCount: categories.length,
            itemBuilder: (context, index) {
              final cat = categories[index];
              final isSelected = _activeCategory == cat['id'];
              return GestureDetector(
                onTap: () => setState(() => _activeCategory = cat['id']!),
                child: Container(
                  margin: const EdgeInsets.only(right: 8),
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(
                    color: isSelected ? const Color(0xFF14D8FF).withOpacity(0.14) : Colors.white.withOpacity(0.03),
                    borderRadius: BorderRadius.circular(15),
                    border: Border.all(
                      color: isSelected ? const Color(0xFF14D8FF) : Colors.white.withOpacity(0.06),
                    ),
                  ),
                  child: Center(
                    child: Text(
                      cat['label']!,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: isSelected ? const Color(0xFF14D8FF) : Colors.white60,
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        Expanded(
          child: ListView.builder(
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.all(16),
            itemCount: filtered.length,
            itemBuilder: (context, index) {
              final item = filtered[index];
              final title = (isAr ? (item['title_ar'] ?? '') : (item['title_en'] ?? '')).toString();
              final image = (item['image_url'] ?? '').toString();
              final serviceId = item['service_id']?.toString();

              return Container(
                height: 210,
                margin: const EdgeInsets.only(bottom: 14),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: Colors.white.withOpacity(0.08)),
                ),
                clipBehavior: Clip.antiAlias,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    buildSlowDownloadImage(url: image, fit: BoxFit.cover),
                    Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [Colors.transparent, Colors.black.withOpacity(0.85)],
                        ),
                      ),
                    ),
                    if (widget.onNavigate != null)
                      Positioned(
                        top: 12,
                        right: 12,
                        child: GestureDetector(
                          onTap: () => widget.onNavigate!(
                            serviceId != null && serviceId.isNotEmpty ? 'service-details' : 'booking',
                            serviceId,
                          ),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color: const Color(0xFF08151C).withOpacity(0.88),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.5)),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.calendar_month, size: 12, color: Color(0xFF14D8FF)),
                                const SizedBox(width: 5),
                                Text(
                                  isAr ? 'احجز حالة مماثلة' : 'Book Similar Case',
                                  style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    Positioned(
                      bottom: 14,
                      left: 14,
                      right: 14,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              title,
                              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.white),
                            ),
                          ),
                          const Icon(Icons.verified, color: Color(0xFF14D8FF), size: 18),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

class BookingScreen extends StatefulWidget {
  final String locale;
  final Map<String, dynamic>? doctor;
  final List<Map<String, dynamic>> services;
  final String? preselectedServiceId;

  const BookingScreen({
    super.key,
    required this.locale,
    this.doctor,
    required this.services,
    this.preselectedServiceId,
  });

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  final _formKey = GlobalKey<FormState>();
  final TextEditingController _lookupController = TextEditingController();
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();

  static const List<String> _timeSlots = [
    '01:00 PM',
    '02:00 PM',
    '03:00 PM',
    '04:00 PM',
    '06:00 PM',
    '07:00 PM',
    '08:00 PM',
    '09:00 PM',
  ];

  String? _selectedServiceId;
  late DateTime _selectedDate;
  String _selectedTime = '01:00 PM';

  bool _isLoading = false;
  bool _isCheckingSlots = false;
  bool _isLookingUp = false;
  bool _booked = false;
  bool _showConfetti = false;
  bool _isEditingActive = false;
  bool _confirmCancel = false;
  String? _error;
  String? _statusBanner;
  String? _lookupMessage;

  List<String> _bookedSlots = [];
  String? _activeBookingId;
  Map<String, dynamic>? _activeBookingDetails;
  StreamSubscription<DocumentSnapshot<Map<String, dynamic>>>? _bookingSub;
  String? _lastKnownStatus;

  bool get isAr => widget.locale == 'ar';

  String _formatDateIso(DateTime date) {
    return '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
  }

  @override
  void initState() {
    super.initState();
    _selectedDate = DateTime.now().add(const Duration(days: 1));
    _selectedServiceId = widget.preselectedServiceId ??
        (widget.services.isNotEmpty ? widget.services.first['id']?.toString() : null);
    _loadInitialBookingAndSlots();
  }

  @override
  void dispose() {
    _bookingSub?.cancel();
    _lookupController.dispose();
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _loadInitialBookingAndSlots() async {
    setState(() => _isLoading = true);
    try {
      const serverOnly = GetOptions(source: Source.server);
      final snap = await firestore
          .collection('Appointments')
          .where('device_id', isEqualTo: getSessionDeviceId())
          .get(serverOnly);

      final active = snap.docs
          .map((d) => {'id': d.id, ...d.data()})
          .where((a) => a['status'] == 'pending' || a['status'] == 'approved')
          .toList()
        ..sort((a, b) => (b['created_at_iso'] ?? '').toString().compareTo((a['created_at_iso'] ?? '').toString()));

      if (active.isNotEmpty) {
        _applyLoadedBooking(active.first);
      }
      await _loadBookedSlotsForDate(_selectedDate);
    } catch (e) {
      debugPrint('Error loading live Firebase booking: $e');
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  void _listenToBookingStatus(String bookingId) {
    _bookingSub?.cancel();
    _bookingSub = firestore.collection('Appointments').doc(bookingId).snapshots().listen((snap) {
      if (!mounted || !snap.exists) return;
      final data = {'id': snap.id, ...?snap.data()};
      final newStatus = (data['status'] ?? 'pending').toString();
      final oldStatus = _lastKnownStatus;

      setState(() {
        _activeBookingDetails = data;
        _lastKnownStatus = newStatus;
      });

      if (oldStatus != null && oldStatus != newStatus && newStatus == 'approved') {
        setState(() {
          _showConfetti = true;
          _statusBanner = isAr
              ? 'تمت الموافقة على موعدك وتأكيده من العيادة!'
              : 'Your appointment has been approved and confirmed by the clinic!';
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: const Color(0xFF064E3B),
            content: Text(
              isAr
                  ? 'تمت الموافقة على موعدك في عيادة د. مصطفى الرفاعي!'
                  : 'Your appointment at Dr. Mustafa Al-Rifaie Clinic is approved!',
              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
            ),
            duration: const Duration(seconds: 4),
          ),
        );
      }
    });
  }

  void _applyLoadedBooking(Map<String, dynamic> booking) {
    final id = booking['id']?.toString();
    _activeBookingId = id;
    _activeBookingDetails = booking;
    _lastKnownStatus = (booking['status'] ?? 'pending').toString();
    _nameController.text = (booking['patient_name'] ?? '').toString();
    _phoneController.text = (booking['phone'] ?? '').toString();
    _emailController.text = (booking['email'] ?? '').toString();
    _notesController.text = (booking['notes'] ?? '').toString();
    if (booking['service_id'] != null) {
      _selectedServiceId = booking['service_id'].toString();
    }
    final parsedDate = DateTime.tryParse((booking['appointment_date'] ?? '').toString());
    if (parsedDate != null) {
      _selectedDate = parsedDate;
    }
    final timeVal = (booking['appointment_time'] ?? '').toString();
    if (_timeSlots.contains(timeVal)) {
      _selectedTime = timeVal;
    }
    if (id != null && id.isNotEmpty) {
      _listenToBookingStatus(id);
    }
  }

  Future<void> _loadBookedSlotsForDate(DateTime date) async {
    if (mounted) setState(() => _isCheckingSlots = true);
    try {
      const serverOnly = GetOptions(source: Source.server);
      final dateStr = _formatDateIso(date);
      final snap = await firestore
          .collection('Appointments')
          .where('appointment_date', isEqualTo: dateStr)
          .get(serverOnly);

      final taken = snap.docs
          .map((d) => d.data())
          .where((a) => a['status'] != 'cancelled')
          .map((a) => (a['appointment_time'] ?? '').toString())
          .where((t) => t.isNotEmpty)
          .toList();

      if (_isEditingActive && _activeBookingDetails?['appointment_date'] == dateStr) {
        taken.remove(_activeBookingDetails?['appointment_time']);
      }

      if (mounted) {
        setState(() {
          _bookedSlots = taken;
          if (taken.contains(_selectedTime)) {
            final freeSlot = _timeSlots.firstWhere(
              (s) => !taken.contains(s),
              orElse: () => _selectedTime,
            );
            _selectedTime = freeSlot;
          }
        });
      }
    } catch (e) {
      debugPrint('Error checking booked slots: $e');
      if (mounted) setState(() => _bookedSlots = []);
    } finally {
      if (mounted) setState(() => _isCheckingSlots = false);
    }
  }

  Future<Map<String, dynamic>?> _findActiveByPhone(String phone) async {
    const serverOnly = GetOptions(source: Source.server);
    final normalized = normalizePhone(phone);
    final snap = await firestore.collection('Appointments').get(serverOnly);
    final matches = snap.docs
        .map((d) => {'id': d.id, ...d.data()})
        .where((a) =>
            (a['status'] == 'pending' || a['status'] == 'approved') &&
            normalizePhone((a['phone'] ?? '').toString()) == normalized)
        .toList()
      ..sort((a, b) => (b['created_at_iso'] ?? '').toString().compareTo((a['created_at_iso'] ?? '').toString()));
    return matches.isNotEmpty ? matches.first : null;
  }

  Future<void> _handlePhoneLookup() async {
    final queryPhone = _lookupController.text.trim();
    final phoneCheck = validateAndNormalizeIraqPhone(queryPhone);
    if (!phoneCheck.valid) {
      setState(() => _lookupMessage = isAr ? phoneCheck.errorAr : phoneCheck.errorEn);
      return;
    }
    setState(() {
      _isLookingUp = true;
      _lookupMessage = null;
      _error = null;
    });
    try {
      final found = await _findActiveByPhone(phoneCheck.normalized);
      if (!mounted) return;
      if (found != null) {
        setState(() {
          _applyLoadedBooking(found);
          _lookupController.clear();
          _statusBanner = isAr ? 'تم استرجاع حجزك النشط من Firebase' : 'Retrieved your active booking from Firebase';
        });
        await _loadBookedSlotsForDate(_selectedDate);
      } else {
        setState(() => _lookupMessage = isAr ? 'لا يوجد حجز نشط لهذا الرقم' : 'No active appointment found for this phone');
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _lookupMessage = isAr ? 'تعذر البحث في Firebase حالياً' : 'Could not query Firebase right now');
    } finally {
      if (mounted) setState(() => _isLookingUp = false);
    }
  }

  Future<void> _submitNewBooking() async {
    setState(() {
      _error = null;
      _statusBanner = null;
    });
    if (!(_formKey.currentState?.validate() ?? false)) return;
    if (_bookedSlots.contains(_selectedTime)) {
      setState(() => _error = isAr ? 'هذا التوقيت محجوز مسبقاً، اختر وقتاً آخر' : 'This slot is already booked. Please choose another.');
      return;
    }

    setState(() => _isLoading = true);
    try {
      final phoneCheck = validateAndNormalizeIraqPhone(_phoneController.text);
      if (!phoneCheck.valid) {
        setState(() {
          _isLoading = false;
          _error = isAr ? phoneCheck.errorAr : phoneCheck.errorEn;
        });
        return;
      }
      final phoneClean = phoneCheck.normalized;
      final existing = await _findActiveByPhone(phoneClean);
      if (existing != null) {
        if (!mounted) return;
        setState(() {
          _applyLoadedBooking(existing);
          _booked = true;
          _isLoading = false;
          _statusBanner = isAr
              ? 'تم العثور على حجز نشط مسبق بنفس رقم الهاتف.'
              : 'An active appointment already exists for this phone number.';
        });
        return;
      }

      String serviceName = '';
      for (final s in widget.services) {
        if (s['id']?.toString() == _selectedServiceId) {
          serviceName = (isAr ? s['name_ar'] : s['name_en'] ?? '').toString();
          break;
        }
      }

      final dateStr = _formatDateIso(_selectedDate);
      final nowIso = DateTime.now().toIso8601String();
      final payload = <String, dynamic>{
        'device_id': getSessionDeviceId(),
        'patient_name': _nameController.text.trim(),
        'phone': phoneClean,
        'email': _emailController.text.trim().isEmpty ? null : _emailController.text.trim(),
        'service_id': _selectedServiceId,
        'service_name': serviceName,
        'preferred_language': widget.locale,
        'appointment_date': dateStr,
        'appointment_time': _selectedTime,
        'notes': _notesController.text.trim(),
        'status': 'pending',
        'created_at_iso': nowIso,
        'created_at': FieldValue.serverTimestamp(),
        'updated_at': FieldValue.serverTimestamp(),
      };

      final docRef = await firestore.collection('Appointments').add(payload);
      if (!mounted) return;
      setState(() {
        _activeBookingId = docRef.id;
        _activeBookingDetails = {'id': docRef.id, ...payload};
        _lastKnownStatus = 'pending';
        _booked = true;
        _showConfetti = true;
        _isLoading = false;
      });
      _listenToBookingStatus(docRef.id);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _error = isAr ? 'فشل حفظ الموعد في Firebase: $e' : 'Failed to save appointment in Firebase: $e';
      });
    }
  }

  Future<void> _updateBooking() async {
    if (_activeBookingId == null) return;
    if (_bookedSlots.contains(_selectedTime)) {
      setState(() => _error = isAr ? 'هذا التوقيت محجوز مسبقاً، اختر وقتاً آخر' : 'This time slot is already booked.');
      return;
    }

    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      String serviceName = '';
      for (final s in widget.services) {
        if (s['id']?.toString() == _selectedServiceId) {
          serviceName = (isAr ? s['name_ar'] : s['name_en'] ?? '').toString();
          break;
        }
      }
      final dateStr = _formatDateIso(_selectedDate);
      await firestore.collection('Appointments').doc(_activeBookingId!).update({
        'appointment_date': dateStr,
        'appointment_time': _selectedTime,
        'service_id': _selectedServiceId,
        'service_name': serviceName,
        'notes': _notesController.text.trim(),
        'updated_at': FieldValue.serverTimestamp(),
        'updated_at_iso': DateTime.now().toIso8601String(),
      });

      if (!mounted) return;
      final updated = Map<String, dynamic>.from(_activeBookingDetails ?? {});
      updated['appointment_date'] = dateStr;
      updated['appointment_time'] = _selectedTime;
      updated['service_id'] = _selectedServiceId;
      updated['service_name'] = serviceName;
      updated['notes'] = _notesController.text.trim();

      setState(() {
        _activeBookingDetails = updated;
        _isEditingActive = false;
        _isLoading = false;
        _statusBanner = isAr ? 'تم تعديل الموعد في Firebase بنجاح!' : 'Appointment rescheduled in Firebase!';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _error = isAr ? 'تعذر تعديل الموعد: $e' : 'Failed to update appointment: $e';
      });
    }
  }

  Future<void> _cancelBooking() async {
    if (_activeBookingId == null) return;
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      await firestore.collection('Appointments').doc(_activeBookingId!).delete();
      await _bookingSub?.cancel();
      if (!mounted) return;
      setState(() {
        _activeBookingId = null;
        _activeBookingDetails = null;
        _lastKnownStatus = null;
        _booked = false;
        _isEditingActive = false;
        _confirmCancel = false;
        _nameController.clear();
        _phoneController.clear();
        _emailController.clear();
        _notesController.clear();
        _isLoading = false;
        _statusBanner = isAr ? 'تم إلغاء الحجز وحذفه بنجاح' : 'Appointment cancelled successfully';
      });
      await _loadBookedSlotsForDate(_selectedDate);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _error = isAr ? 'فشل إلغاء الحجز: $e' : 'Failed to cancel appointment: $e';
      });
    }
  }

  String? _safeSelectedServiceId() {
    if (widget.services.isEmpty) return null;
    final ids = widget.services.map((s) => s['id']?.toString()).whereType<String>().toSet();
    if (_selectedServiceId != null && ids.contains(_selectedServiceId)) {
      return _selectedServiceId;
    }
    return widget.services.first['id']?.toString();
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF14D8FF)));
    }

    if (_booked && _activeBookingDetails != null) {
      return Stack(
        children: [
          Padding(
            padding: const EdgeInsets.all(24.0),
            child: Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.check_circle_outline, color: Color(0xFF14D8FF), size: 64),
                  const SizedBox(height: 16),
                  Text(
                    isAr ? 'تم تسجيل حجزك بنجاح!' : 'Booking Confirmed!',
                    style: const TextStyle(fontSize: 19, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _statusBanner ??
                        (isAr
                            ? 'تم حفظ الموعد مباشرة في Firebase. سيتواصل معك المنسق قريباً.'
                            : 'Saved directly to Firebase. Our clinic coordinator will confirm shortly.'),
                    style: const TextStyle(color: Colors.white70, fontSize: 12),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton(
                    onPressed: () => setState(() {
                      _booked = false;
                      _showConfetti = false;
                    }),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF14D8FF),
                      foregroundColor: const Color(0xFF001F27),
                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    child: Text(
                      isAr ? 'إدارة الحجز الحالي' : 'Manage Active Booking',
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (_showConfetti)
            Positioned.fill(
              child: IgnorePointer(
                child: ConfettiBurstOverlay(
                  onComplete: () {
                    if (mounted) {
                      setState(() => _showConfetti = false);
                    }
                  },
                ),
              ),
            ),
        ],
      );
    }

    if (_activeBookingId != null && _activeBookingDetails != null && !_isEditingActive) {
      final patientName = (_activeBookingDetails!['patient_name'] ?? '').toString();
      final patientPhone = (_activeBookingDetails!['phone'] ?? '').toString();
      final dateStr = (_activeBookingDetails!['appointment_date'] ?? '').toString();
      final timeStr = (_activeBookingDetails!['appointment_time'] ?? '').toString();
      final serviceId = _activeBookingDetails!['service_id']?.toString();
      final serviceMap = widget.services.firstWhere(
        (s) => s['id']?.toString() == serviceId,
        orElse: () => <String, dynamic>{},
      );
      final serviceName = (isAr ? (serviceMap['name_ar'] ?? '') : (serviceMap['name_en'] ?? '')).toString();

      return SingleChildScrollView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_statusBanner != null) ...[
              _bannerBox(_statusBanner!, isError: false),
              const SizedBox(height: 12),
            ],
            if (_error != null) ...[
              _bannerBox(_error!, isError: true),
              const SizedBox(height: 12),
            ],
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: const Color(0xFF161D1F),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.25)),
              ),
              child: Column(
                children: [
                  const Icon(Icons.verified_user_outlined, color: Color(0xFF14D8FF), size: 46),
                  const SizedBox(height: 10),
                  Text(
                    isAr ? 'لديك حجز موعد نشط!' : 'You Have an Active Booking!',
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Colors.white),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    isAr
                        ? 'يمكنك تعديل التاريخ أو الوقت أو الخدمة أو إلغاء الحجز مباشرة.'
                        : 'You can reschedule your date, time, or service, or cancel below.',
                    style: const TextStyle(color: Colors.white54, fontSize: 12),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF161D1F),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.white10),
              ),
              child: Column(
                children: [
                  _buildSummaryRow(isAr ? 'اسم المريض:' : 'Patient:', patientName),
                  const Divider(color: Colors.white10, height: 22),
                  _buildSummaryRow(isAr ? 'رقم الهاتف:' : 'Phone:', patientPhone),
                  if (serviceName.isNotEmpty) ...[
                    const Divider(color: Colors.white10, height: 22),
                    _buildSummaryRow(isAr ? 'الخدمة:' : 'Service:', serviceName),
                  ],
                  const Divider(color: Colors.white10, height: 22),
                  _buildSummaryRow(isAr ? 'التاريخ والوقت:' : 'Date & Time:', '$dateStr @ $timeStr', valueColor: const Color(0xFF14D8FF)),
                  const Divider(color: Colors.white10, height: 22),
                  Builder(builder: (context) {
                    final statusVal = (_activeBookingDetails!['status'] ?? 'pending').toString();
                    final statusLabel = switch (statusVal) {
                      'approved' => isAr ? 'مؤكد من العيادة' : 'Approved by Clinic',
                      'completed' => isAr ? 'مكتمل' : 'Completed',
                      'cancelled' => isAr ? 'ملغي' : 'Cancelled',
                      _ => isAr ? 'بانتظار التأكيد' : 'Pending Approval',
                    };
                    final statusColor = switch (statusVal) {
                      'approved' => Colors.greenAccent,
                      'cancelled' => Colors.redAccent,
                      'completed' => const Color(0xFF14D8FF),
                      _ => Colors.amberAccent,
                    };
                    return _buildSummaryRow(isAr ? 'الحالة:' : 'Status:', statusLabel, valueColor: statusColor);
                  }),
                ],
              ),
            ),
            const SizedBox(height: 22),
            if (_confirmCancel)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.red.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.redAccent.withOpacity(0.4)),
                ),
                child: Column(
                  children: [
                    Text(
                      isAr ? 'هل أنت متأكد من إلغاء هذا الموعد؟' : 'Are you sure you want to cancel this booking?',
                      style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.white),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () => setState(() => _confirmCancel = false),
                            child: Text(isAr ? 'تراجع' : 'Keep'),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: ElevatedButton(
                            onPressed: _cancelBooking,
                            style: ElevatedButton.styleFrom(backgroundColor: Colors.redAccent),
                            child: Text(isAr ? 'تأكيد الإلغاء' : 'Yes, Cancel', style: const TextStyle(color: Colors.white)),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              )
            else ...[
              ElevatedButton.icon(
                onPressed: () async {
                  setState(() {
                    _isEditingActive = true;
                    _error = null;
                    _statusBanner = null;
                  });
                  await _loadBookedSlotsForDate(_selectedDate);
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF14D8FF),
                  foregroundColor: const Color(0xFF001F27),
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                icon: const Icon(Icons.edit_calendar, size: 18),
                label: Text(
                  isAr ? 'تعديل الموعد أو الخدمة' : 'Reschedule / Edit',
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
              ),
              const SizedBox(height: 10),
              OutlinedButton.icon(
                onPressed: () => setState(() => _confirmCancel = true),
                style: OutlinedButton.styleFrom(
                  foregroundColor: Colors.redAccent,
                  side: BorderSide(color: Colors.redAccent.withOpacity(0.4)),
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                icon: const Icon(Icons.delete_outline, size: 18),
                label: Text(isAr ? 'إلغاء الحجز' : 'Cancel Appointment', style: const TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ],
        ),
      );
    }

    if (_isEditingActive) {
      final safeService = _safeSelectedServiceId();
      return SingleChildScrollView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  isAr ? 'تعديل موعد الزيارة' : 'Reschedule Appointment',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Colors.white),
                ),
                IconButton(
                  onPressed: () => setState(() => _isEditingActive = false),
                  icon: const Icon(Icons.close, color: Colors.white54),
                ),
              ],
            ),
            if (_error != null) ...[
              const SizedBox(height: 10),
              _bannerBox(_error!, isError: true),
            ],
            const SizedBox(height: 14),
            if (widget.services.isNotEmpty) ...[
              DropdownButtonFormField<String>(
                isExpanded: true,
                value: safeService,
                dropdownColor: const Color(0xFF161D1F),
                items: widget.services.map((s) {
                  return DropdownMenuItem<String>(
                    value: s['id']?.toString(),
                    child: Text((isAr ? (s['name_ar'] ?? '') : (s['name_en'] ?? '')).toString()),
                  );
                }).toList(),
                decoration: InputDecoration(
                  labelText: isAr ? 'الخدمة المطلوبة' : 'Treatment Service',
                  prefixIcon: const Icon(Icons.medical_services_outlined, color: Color(0xFF14D8FF)),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onChanged: (val) => setState(() => _selectedServiceId = val),
              ),
              const SizedBox(height: 16),
            ],
            _buildDateScroller(),
            const SizedBox(height: 16),
            _buildTimeSlotGrid(),
            const SizedBox(height: 16),
            TextFormField(
              controller: _notesController,
              maxLines: 2,
              decoration: InputDecoration(
                labelText: isAr ? 'ملاحظات إضافية' : 'Appointment Notes',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 22),
            ElevatedButton(
              onPressed: _updateBooking,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF14D8FF),
                foregroundColor: const Color(0xFF001F27),
                padding: const EdgeInsets.symmetric(vertical: 15),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              child: Text(isAr ? 'حفظ التغييرات' : 'Save Changes', style: const TextStyle(fontWeight: FontWeight.w900)),
            ),
          ],
        ),
      );
    }

    // Standard new booking view
    final safeService = _safeSelectedServiceId();
    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20.0),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_statusBanner != null) ...[
              _bannerBox(_statusBanner!, isError: false),
              const SizedBox(height: 12),
            ],
            if (_error != null) ...[
              _bannerBox(_error!, isError: true),
              const SizedBox(height: 12),
            ],

            // Lookup existing booking by Phone
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.03),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.white10),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isAr ? 'هل لديك حجز سابق؟ ابحث برقم هاتفك' : 'Already booked? Find your booking by phone',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFFBBC9CE)),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _lookupController,
                          keyboardType: TextInputType.phone,
                          decoration: InputDecoration(
                            hintText: '+964 750 ...',
                            isDense: true,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton(
                        onPressed: _isLookingUp ? null : _handlePhoneLookup,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF14D8FF).withOpacity(0.2),
                          foregroundColor: const Color(0xFF14D8FF),
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                        ),
                        child: Text(_isLookingUp ? '...' : (isAr ? 'بحث' : 'Find')),
                      ),
                    ],
                  ),
                  if (_lookupMessage != null) ...[
                    const SizedBox(height: 6),
                    Text(_lookupMessage!, style: const TextStyle(fontSize: 11, color: Colors.amberAccent)),
                  ],
                ],
              ),
            ),

            const SizedBox(height: 18),
            Text(
              isAr ? 'حجز موعد جديد مباشر' : 'Book a Live Appointment',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white),
            ),
            const SizedBox(height: 14),

            if (widget.services.isNotEmpty) ...[
              DropdownButtonFormField<String>(
                isExpanded: true,
                value: safeService,
                dropdownColor: const Color(0xFF161D1F),
                items: widget.services.map((s) {
                  return DropdownMenuItem<String>(
                    value: s['id']?.toString(),
                    child: Text((isAr ? (s['name_ar'] ?? '') : (s['name_en'] ?? '')).toString()),
                  );
                }).toList(),
                decoration: InputDecoration(
                  labelText: isAr ? 'الخدمة المطلوبة' : 'Requested Service',
                  prefixIcon: const Icon(Icons.medical_services_outlined, color: Color(0xFF14D8FF)),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onChanged: (val) => setState(() => _selectedServiceId = val),
              ),
              const SizedBox(height: 16),
            ],

            _buildDateScroller(),
            const SizedBox(height: 16),
            _buildTimeSlotGrid(),
            const SizedBox(height: 16),

            TextFormField(
              controller: _nameController,
              decoration: InputDecoration(
                labelText: isAr ? 'الاسم بالكامل *' : 'Full Name *',
                prefixIcon: const Icon(Icons.person_outline, color: Color(0xFF14D8FF)),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
              validator: (val) => val == null || val.trim().length < 2
                  ? (isAr ? 'الرجاء إدخال الاسم الكامل' : 'Full name is required')
                  : null,
            ),
            const SizedBox(height: 12),

            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  decoration: BoxDecoration(
                    color: const Color(0xFF0E161A),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.white12),
                  ),
                  child: Row(
                    textDirection: TextDirection.ltr,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
                        decoration: BoxDecoration(
                          color: const Color(0xFF14D8FF).withOpacity(0.12),
                          borderRadius: const BorderRadius.only(
                            topLeft: Radius.circular(11),
                            bottomLeft: Radius.circular(11),
                          ),
                          border: Border(
                            right: BorderSide(color: Colors.white.withOpacity(0.12)),
                          ),
                        ),
                        child: const Text(
                          '🇮🇶 +964',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF14D8FF),
                          ),
                        ),
                      ),
                      Expanded(
                        child: TextFormField(
                          controller: _phoneController,
                          keyboardType: TextInputType.phone,
                          style: const TextStyle(fontSize: 13, color: Colors.white),
                          decoration: InputDecoration(
                            hintText: '750 123 4567 *',
                            hintStyle: TextStyle(fontSize: 12, color: Colors.white.withOpacity(0.35)),
                            border: InputBorder.none,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                          ),
                          validator: (val) {
                            final check = validateAndNormalizeIraqPhone(val ?? '');
                            if (!check.valid) return isAr ? check.errorAr : check.errorEn;
                            return null;
                          },
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Icon(Icons.phone_outlined, size: 17, color: Colors.white.withOpacity(0.4)),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 4),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: Text(
                    isAr
                        ? 'أرقام العراق فقط (+964) · تحقق فوري بدون رمز OTP'
                        : 'Iraq numbers only (+964) · Simple format check, no OTP needed',
                    style: const TextStyle(fontSize: 10, color: Color(0xFF859398)),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),

            TextFormField(
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              decoration: InputDecoration(
                labelText: isAr ? 'البريد الإلكتروني (اختياري)' : 'Email (Optional)',
                prefixIcon: const Icon(Icons.email_outlined, color: Color(0xFF14D8FF)),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 12),

            TextFormField(
              controller: _notesController,
              maxLines: 2,
              decoration: InputDecoration(
                labelText: isAr ? 'ملاحظات أو أعراض (اختياري)' : 'Notes / Symptoms (Optional)',
                prefixIcon: const Icon(Icons.chat_bubble_outline, color: Color(0xFF14D8FF)),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 22),

            ElevatedButton(
              onPressed: _submitNewBooking,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF14D8FF),
                foregroundColor: const Color(0xFF001F27),
                padding: const EdgeInsets.symmetric(vertical: 16),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              child: Text(
                isAr ? 'تأكيد وحجز الموعد' : 'Confirm & Schedule Appointment',
                style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDateScroller() {
    final base = DateTime.now();
    final days = List.generate(21, (i) => DateTime(base.year, base.month, base.day + i));
    final weekdaysAr = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
    final weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              isAr ? 'اختر التاريخ' : 'Choose Date',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
            ),
            TextButton.icon(
              onPressed: () async {
                final picked = await showDatePicker(
                  context: context,
                  initialDate: _selectedDate,
                  firstDate: DateTime.now(),
                  lastDate: DateTime.now().add(const Duration(days: 120)),
                );
                if (picked != null && mounted) {
                  setState(() => _selectedDate = picked);
                  await _loadBookedSlotsForDate(picked);
                }
              },
              icon: const Icon(Icons.calendar_month, size: 15, color: Color(0xFF14D8FF)),
              label: Text(_formatDateIso(_selectedDate), style: const TextStyle(fontSize: 11, color: Colors.white70)),
            ),
          ],
        ),
        SizedBox(
          height: 68,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            itemCount: days.length,
            itemBuilder: (context, idx) {
              final d = days[idx];
              final isSel = _formatDateIso(d) == _formatDateIso(_selectedDate);
              final label = idx == 0
                  ? (isAr ? 'اليوم' : 'Today')
                  : (isAr ? weekdaysAr[d.weekday % 7] : weekdaysEn[d.weekday % 7]);
              return GestureDetector(
                onTap: () async {
                  setState(() => _selectedDate = d);
                  await _loadBookedSlotsForDate(d);
                },
                child: Container(
                  width: 60,
                  margin: const EdgeInsets.only(right: 8),
                  decoration: BoxDecoration(
                    color: isSel ? const Color(0xFF14D8FF) : const Color(0xFF161D1F),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: isSel ? const Color(0xFF14D8FF) : Colors.white12,
                    ),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        label,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: isSel ? const Color(0xFF001F27) : Colors.white54,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${d.day}',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w900,
                          color: isSel ? const Color(0xFF001F27) : Colors.white,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildTimeSlotGrid() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              isAr ? 'التوقيت المفضل' : 'Preferred Time Slot',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
            ),
            if (_isCheckingSlots)
              Text(
                isAr ? 'تحديث...' : 'Checking...',
                style: const TextStyle(fontSize: 10, color: Colors.white54),
              ),
          ],
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _timeSlots.map((slot) {
            final isTaken = _bookedSlots.contains(slot);
            final isSel = _selectedTime == slot && !isTaken;
            return GestureDetector(
              onTap: isTaken ? null : () => setState(() => _selectedTime = slot),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: isTaken
                      ? Colors.white.withOpacity(0.02)
                      : (isSel ? const Color(0xFF14D8FF).withOpacity(0.2) : const Color(0xFF161D1F)),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isTaken
                        ? Colors.white10
                        : (isSel ? const Color(0xFF14D8FF) : Colors.white12),
                  ),
                ),
                child: Text(
                  slot,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    decoration: isTaken ? TextDecoration.lineThrough : null,
                    color: isTaken
                        ? Colors.white24
                        : (isSel ? const Color(0xFF14D8FF) : Colors.white),
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _bannerBox(String msg, {required bool isError}) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isError ? Colors.red.withOpacity(0.12) : Colors.green.withOpacity(0.12),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: isError ? Colors.redAccent.withOpacity(0.4) : Colors.greenAccent.withOpacity(0.4)),
      ),
      child: Row(
        children: [
          Icon(
            isError ? Icons.error_outline : Icons.check_circle_outline,
            color: isError ? Colors.redAccent : Colors.greenAccent,
            size: 18,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              msg,
              style: TextStyle(fontSize: 12, color: isError ? Colors.redAccent : Colors.greenAccent),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryRow(String label, String value, {Color valueColor = Colors.white70}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(color: Colors.white54, fontSize: 12)),
        const SizedBox(width: 12),
        Flexible(
          child: Text(
            value,
            style: TextStyle(color: valueColor, fontWeight: FontWeight.bold, fontSize: 12),
            textAlign: TextAlign.end,
          ),
        ),
      ],
    );
  }
}

class AboutScreen extends StatelessWidget {
  final String locale;
  final List<Map<String, dynamic>> doctors;

  const AboutScreen({super.key, required this.locale, required this.doctors});

  bool get isAr => locale == 'ar';

  @override
  Widget build(BuildContext context) {
    if (doctors.isEmpty) {
      return Center(child: Text(isAr ? 'لا توجد معلومات.' : 'No details.', style: const TextStyle(color: Colors.white38)));
    }

    final doc = doctors.first;
    final name = (isAr ? (doc['full_name_ar'] ?? '') : (doc['full_name_en'] ?? '')).toString();
    final title = (isAr ? (doc['title_ar'] ?? '') : (doc['title_en'] ?? '')).toString();
    final bio = (isAr ? (doc['about_ar'] ?? '') : (doc['about_en'] ?? '')).toString();
    final qualsStr = (isAr ? (doc['qualifications_ar'] ?? '') : (doc['qualifications_en'] ?? '')).toString();
    final quals = qualsStr.split('|').map((q) => q.trim()).where((q) => q.isNotEmpty).toList();
    final years = (doc['experience_years'] ?? '15').toString();

    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          const SizedBox(height: 8),
          _buildProfileImage(size: 118, borderWidth: 3),
          const SizedBox(height: 16),
          Text(name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Colors.white), textAlign: TextAlign.center),
          const SizedBox(height: 6),
          Text(title, style: const TextStyle(fontSize: 13, color: Color(0xFF14D8FF), fontWeight: FontWeight.bold), textAlign: TextAlign.center),
          const SizedBox(height: 18),
          Row(
            children: [
              _aboutStat('+$years', isAr ? 'سنوات الخبرة' : 'Years Exp'),
              const SizedBox(width: 8),
              _aboutStat('+5000', isAr ? 'حالة ناجحة' : 'Cases'),
              const SizedBox(width: 8),
              _aboutStat('+10', isAr ? 'شهادات دولية' : 'Awards'),
            ],
          ),
          const SizedBox(height: 18),
          const Divider(color: Colors.white10),
          const SizedBox(height: 14),
          Align(
            alignment: isAr ? Alignment.centerRight : Alignment.centerLeft,
            child: Text(isAr ? 'السيرة المهنية' : 'Professional Biography', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white)),
          ),
          const SizedBox(height: 8),
          Align(
            alignment: isAr ? Alignment.centerRight : Alignment.centerLeft,
            child: Text(bio, style: const TextStyle(fontSize: 12, color: Color(0xFFBBC9CE), height: 1.6)),
          ),
          if (quals.isNotEmpty) ...[
            const SizedBox(height: 20),
            Align(
              alignment: isAr ? Alignment.centerRight : Alignment.centerLeft,
              child: Text(isAr ? 'الشهادات والاعتمادات' : 'Credentials', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white)),
            ),
            const SizedBox(height: 10),
            ...quals.map((q) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      const Icon(Icons.verified, color: Color(0xFF14D8FF), size: 16),
                      const SizedBox(width: 8),
                      Expanded(child: Text(q, style: const TextStyle(fontSize: 12, color: Color(0xFFDDE4E6)))),
                    ],
                  ),
                )),
          ],
        ],
      ),
    );
  }

  Widget _aboutStat(String value, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: const Color(0xFF161D1F),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white10),
        ),
        child: Column(
          children: [
            Text(value, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF14D8FF))),
            const SizedBox(height: 4),
            Text(label, style: const TextStyle(fontSize: 10, color: Color(0xFF859398)), textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }
}

class ContactScreen extends StatefulWidget {
  final String locale;
  final Map<String, dynamic>? settings;

  const ContactScreen({super.key, required this.locale, this.settings});

  @override
  State<ContactScreen> createState() => _ContactScreenState();
}

class _ContactScreenState extends State<ContactScreen> {
  final _formKey = GlobalKey<FormState>();
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _subjectController = TextEditingController();
  final TextEditingController _messageController = TextEditingController();

  bool _isSending = false;
  bool _sentSuccess = false;
  String? _sendError;

  bool get isAr => widget.locale == 'ar';

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _subjectController.dispose();
    _messageController.dispose();
    super.dispose();
  }

  Future<void> _copyToClipboard(String text, String label) async {
    await Clipboard.setData(ClipboardData(text: text));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(isAr ? 'تم نسخ $label' : '$label copied'),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  Future<void> _sendInquiry() async {
    setState(() => _sendError = null);
    if (!(_formKey.currentState?.validate() ?? false)) return;

    try {
      final phoneCheck = validateAndNormalizeIraqPhone(_phoneController.text);
      if (!phoneCheck.valid) {
        setState(() => _sendError = isAr ? phoneCheck.errorAr : phoneCheck.errorEn);
        return;
      }
      setState(() => _isSending = true);
      await firestore.collection('contact_messages').add({
        'name': _nameController.text.trim(),
        'phone': phoneCheck.normalized,
        'email': _emailController.text.trim().isEmpty ? null : _emailController.text.trim(),
        'subject': _subjectController.text.trim(),
        'message': _messageController.text.trim(),
        'preferred_language': widget.locale,
        'status': 'unread',
        'created_at_iso': DateTime.now().toIso8601String(),
        'created_at': FieldValue.serverTimestamp(),
      });
      if (!mounted) return;
      _nameController.clear();
      _phoneController.clear();
      _emailController.clear();
      _subjectController.clear();
      _messageController.clear();
      setState(() {
        _isSending = false;
        _sentSuccess = true;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isSending = false;
        _sendError = isAr ? 'تعذر إرسال الرسالة: $e' : 'Failed to send message: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final phone = (widget.settings?['phone'] ?? '+964 750 123 4567').toString();
    final whatsapp = (widget.settings?['whatsapp'] ?? '9647501234567').toString();
    final email = (widget.settings?['email'] ?? 'info@dr-mustafa-clinic.com').toString();
    final mapUrl = (widget.settings?['google_map'] ?? 'https://maps.google.com/?q=Erbil,Kurdistan,Iraq').toString();
    final address = (isAr
            ? (widget.settings?['address_ar'] ?? 'شارع ماجدي مول، عمارة sare المركزية، أربيل')
            : (widget.settings?['address_en'] ?? 'Majidi Mall Street, Sare Pharmacy Tower, Erbil'))
        .toString();
    final rawHours = (isAr
            ? (widget.settings?['working_hours_ar'] ?? 'السبت - الخميس: ٩:٠٠ صباحاً - ٨:٠٠ مساءً\nالجمعة: ٢:٠٠ مساءً - ٨:٠٠ مساءً')
            : (widget.settings?['working_hours_en'] ?? 'Sat - Thu: 9:00 AM - 8:00 PM\nFriday: 2:00 PM - 8:00 PM'))
        .toString();

    final hoursLines = rawHours
        .split(RegExp(r'\r?\n|\|'))
        .map((l) => l.trim())
        .where((l) => l.isNotEmpty)
        .toList();

    final cleanWa = whatsapp.replaceAll(RegExp(r'[^\d]'), '');
    final waMsg = Uri.encodeComponent(
      isAr
          ? 'مرحباً عيادة د. مصطفى الرفاعي، أود الاستفسار عن الخدمات والمواعيد.'
          : 'Hello Dr. Mustafa Al-Rifaie Clinic, I would like to inquire about services.',
    );

    final now = DateTime.now();
    final isFriday = now.weekday == DateTime.friday;
    final isOpenNow = isFriday ? (now.hour >= 14 && now.hour < 20) : (now.hour >= 9 && now.hour < 20);

    final socialLinks = <Map<String, String>>[
      if ((widget.settings?['website'] ?? '').toString().isNotEmpty)
        {'label': isAr ? 'الموقع الرسمي' : 'Website', 'url': widget.settings!['website'].toString()},
      if ((widget.settings?['instagram'] ?? '').toString().isNotEmpty)
        {'label': 'Instagram', 'url': widget.settings!['instagram'].toString()},
      if ((widget.settings?['facebook'] ?? '').toString().isNotEmpty)
        {'label': 'Facebook', 'url': widget.settings!['facebook'].toString()},
      if ((widget.settings?['tiktok'] ?? '').toString().isNotEmpty)
        {'label': 'TikTok', 'url': widget.settings!['tiktok'].toString()},
      if ((widget.settings?['youtube'] ?? '').toString().isNotEmpty)
        {'label': 'YouTube', 'url': widget.settings!['youtube'].toString()},
    ];

    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                isAr ? 'تواصل مباشر مع العيادة' : 'Direct Clinic Contact',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Colors.white),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: (isOpenNow ? Colors.greenAccent : Colors.amberAccent).withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  isOpenNow ? (isAr ? 'مفتوح الآن' : 'Open Now') : (isAr ? 'خارج الدوام' : 'After Hours'),
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                    color: isOpenNow ? Colors.greenAccent : Colors.amberAccent,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Location Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFF0A141A),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.25)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.location_on_outlined, color: Color(0xFF14D8FF), size: 20),
                        const SizedBox(width: 8),
                        Text(
                          isAr ? 'موقع العيادة - أربيل' : 'Clinic Location - Erbil',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
                        ),
                      ],
                    ),
                    IconButton(
                      onPressed: () => _copyToClipboard(address, isAr ? 'العنوان' : 'Address'),
                      icon: const Icon(Icons.copy, size: 16, color: Colors.white60),
                    ),
                  ],
                ),
                Text(address, style: const TextStyle(fontSize: 12, color: Colors.white, height: 1.5)),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () => launchExternalLink(mapUrl),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF14D8FF),
                      foregroundColor: const Color(0xFF001F27),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: const Icon(Icons.directions_outlined, size: 18),
                    label: Text(
                      isAr ? 'فتح الاتجاهات في خرائط Google' : 'Open in Google Maps',
                      style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 12),
          _buildContactTile(
            icon: Icons.phone_outlined,
            title: isAr ? 'اتصال هاتفي مباشر' : 'Call Clinic',
            subtitle: phone,
            color: const Color(0xFF14D8FF),
            onTap: () => launchExternalLink('tel:${phone.replaceAll(RegExp(r'\s+'), '')}'),
            trailingAction: IconButton(
              icon: const Icon(Icons.copy, size: 16, color: Colors.white54),
              onPressed: () => _copyToClipboard(phone, isAr ? 'رقم الهاتف' : 'Phone'),
            ),
          ),
          const SizedBox(height: 10),
          _buildContactTile(
            icon: Icons.chat_bubble_outline,
            title: isAr ? 'واتساب الاستشارات' : 'WhatsApp Consultation',
            subtitle: '+$cleanWa',
            color: Colors.greenAccent,
            onTap: () => launchExternalLink('https://wa.me/$cleanWa?text=$waMsg'),
          ),
          const SizedBox(height: 10),
          _buildContactTile(
            icon: Icons.mail_outline,
            title: isAr ? 'البريد الإلكتروني الرسمي' : 'Official Clinic Email',
            subtitle: email,
            color: const Color(0xFF14D8FF),
            onTap: () => launchExternalLink('mailto:$email'),
          ),

          const SizedBox(height: 18),
          // Direct Inquiry Form -> Saves directly to Firestore contact_messages
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.03),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white12),
            ),
            child: _sentSuccess
                ? Column(
                    children: [
                      const Icon(Icons.check_circle_outline, color: Colors.greenAccent, size: 44),
                      const SizedBox(height: 10),
                      Text(
                        isAr ? 'تم إرسال استفسارك بنجاح!' : 'Inquiry Sent Successfully!',
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Colors.white),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        isAr ? 'سيتواصل معك فريق العيادة قريباً.' : 'Our clinic team will contact you shortly.',
                        style: const TextStyle(fontSize: 12, color: Colors.white60),
                      ),
                      const SizedBox(height: 14),
                      OutlinedButton(
                        onPressed: () => setState(() => _sentSuccess = false),
                        child: Text(isAr ? 'إرسال رسالة أخرى' : 'Send Another Message'),
                      ),
                    ],
                  )
                : Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          isAr ? 'أرسل استفساراً مباشراً للعيادة' : 'Send a Direct Inquiry',
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
                        ),
                        const SizedBox(height: 12),
                        if (_sendError != null) ...[
                          Text(_sendError!, style: const TextStyle(fontSize: 11, color: Colors.redAccent)),
                          const SizedBox(height: 8),
                        ],
                        TextFormField(
                          controller: _nameController,
                          decoration: InputDecoration(
                            labelText: isAr ? 'الاسم الكامل *' : 'Full Name *',
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          validator: (v) => v == null || v.trim().length < 2
                              ? (isAr ? 'الاسم مطلوب' : 'Required')
                              : null,
                        ),
                        const SizedBox(height: 10),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              decoration: BoxDecoration(
                                color: const Color(0xFF0E161A),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: Colors.white12),
                              ),
                              child: Row(
                                textDirection: TextDirection.ltr,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF14D8FF).withOpacity(0.12),
                                      borderRadius: const BorderRadius.only(
                                        topLeft: Radius.circular(9),
                                        bottomLeft: Radius.circular(9),
                                      ),
                                      border: Border(
                                        right: BorderSide(color: Colors.white.withOpacity(0.12)),
                                      ),
                                    ),
                                    child: const Text(
                                      '🇮🇶 +964',
                                      style: TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.bold,
                                        color: Color(0xFF14D8FF),
                                      ),
                                    ),
                                  ),
                                  Expanded(
                                    child: TextFormField(
                                      controller: _phoneController,
                                      keyboardType: TextInputType.phone,
                                      style: const TextStyle(fontSize: 13, color: Colors.white),
                                      decoration: InputDecoration(
                                        hintText: '750 123 4567 *',
                                        hintStyle: TextStyle(fontSize: 12, color: Colors.white.withOpacity(0.35)),
                                        border: InputBorder.none,
                                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                                      ),
                                      validator: (v) {
                                        final check = validateAndNormalizeIraqPhone(v ?? '');
                                        if (!check.valid) return isAr ? check.errorAr : check.errorEn;
                                        return null;
                                      },
                                    ),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.symmetric(horizontal: 10),
                                    child: Icon(Icons.phone_outlined, size: 17, color: Colors.white.withOpacity(0.4)),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 4),
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 4),
                              child: Text(
                                isAr ? 'أرقام العراق فقط (+964) · بدون رمز OTP' : 'Iraq numbers only (+964) · No OTP needed',
                                style: const TextStyle(fontSize: 10, color: Color(0xFF859398)),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        TextFormField(
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          decoration: InputDecoration(
                            labelText: isAr ? 'البريد الإلكتروني (اختياري)' : 'Email (Optional)',
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                        ),
                        const SizedBox(height: 10),
                        TextFormField(
                          controller: _subjectController,
                          decoration: InputDecoration(
                            labelText: isAr ? 'الموضوع (اختياري)' : 'Subject (Optional)',
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                        ),
                        const SizedBox(height: 10),
                        TextFormField(
                          controller: _messageController,
                          maxLines: 3,
                          decoration: InputDecoration(
                            labelText: isAr ? 'تفاصيل الاستفسار *' : 'Message *',
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          validator: (v) => v == null || v.trim().length < 5
                              ? (isAr ? 'يرجى كتابة الرسالة' : 'Message is required')
                              : null,
                        ),
                        const SizedBox(height: 14),
                        ElevatedButton.icon(
                          onPressed: _isSending ? null : _sendInquiry,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF14D8FF),
                            foregroundColor: const Color(0xFF001F27),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          icon: const Icon(Icons.send, size: 16),
                          label: Text(
                            _isSending
                                ? (isAr ? 'جاري الإرسال...' : 'Sending...')
                                : (isAr ? 'إرسال الاستفسار' : 'Send Inquiry'),
                            style: const TextStyle(fontWeight: FontWeight.w900),
                          ),
                        ),
                      ],
                    ),
                  ),
          ),

          const SizedBox(height: 16),
          // Working Hours
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.02),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.schedule, color: Color(0xFF14D8FF), size: 17),
                    const SizedBox(width: 8),
                    Text(
                      isAr ? 'ساعات العمل الرسمية' : 'Clinical Hours',
                      style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                ...hoursLines.map((line) => Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text(line, style: const TextStyle(fontSize: 12, color: Color(0xFFBBC9CE), height: 1.5)),
                    )),
              ],
            ),
          ),

          if (socialLinks.isNotEmpty) ...[
            const SizedBox(height: 16),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: socialLinks.map((ch) {
                return ActionChip(
                  backgroundColor: Colors.white.withOpacity(0.05),
                  side: BorderSide(color: const Color(0xFF14D8FF).withOpacity(0.25)),
                  avatar: const Icon(Icons.open_in_new, size: 14, color: Color(0xFF14D8FF)),
                  label: Text(ch['label']!, style: const TextStyle(fontSize: 11, color: Colors.white)),
                  onPressed: () => launchExternalLink(ch['url']!),
                );
              }).toList(),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildContactTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required Color color,
    required VoidCallback onTap,
    Widget? trailingAction,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.03),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white.withOpacity(0.08)),
        ),
        child: Row(
          children: [
            Icon(icon, color: color, size: 22),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 10, color: Color(0xFF859398))),
                  Text(
                    subtitle,
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                ],
              ),
            ),
            if (trailingAction != null) trailingAction,
            const Icon(Icons.arrow_forward_ios, size: 13, color: Colors.white30),
          ],
        ),
      ),
    );
  }
}

class ClinicMapScreen extends StatefulWidget {
  final String locale;
  final Map<String, dynamic>? settings;
  final void Function(String tab, [String? serviceId]) onNavigate;

  const ClinicMapScreen({
    super.key,
    required this.locale,
    this.settings,
    required this.onNavigate,
  });

  @override
  State<ClinicMapScreen> createState() => _ClinicMapScreenState();
}

class _ClinicMapScreenState extends State<ClinicMapScreen> {
  final TransformationController _mapController = TransformationController();
  bool _copied = false;
  bool _satelliteMode = false;

  bool get isAr => widget.locale == 'ar';

  @override
  void dispose() {
    _mapController.dispose();
    super.dispose();
  }

  void _resetZoom() {
    _mapController.value = Matrix4.identity();
  }

  Future<void> _copyAddress(String address) async {
    await Clipboard.setData(ClipboardData(text: address));
    if (!mounted) return;
    setState(() => _copied = true);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(isAr ? 'تم نسخ عنوان العيادة' : 'Clinic address copied'),
        backgroundColor: const Color(0xFF0A2A36),
        behavior: SnackBarBehavior.floating,
      ),
    );
    Future.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _copied = false);
    });
  }

  @override
  Widget build(BuildContext context) {
    final clinicName = (isAr
            ? (widget.settings?['clinic_name_ar'] ?? 'عيادة د. مصطفى الرفاعي لطب وتجميل الأسنان')
            : (widget.settings?['clinic_name_en'] ?? 'Dr. Mustafa Al-Rifaie Dental Clinic'))
        .toString();
    final address = (isAr
            ? (widget.settings?['address_ar'] ?? 'شارع ماجدي مول، عمارة sare المركزية، أربيل، إقليم كردستان، العراق')
            : (widget.settings?['address_en'] ?? 'Majidi Mall Street, Sare Pharmacy Tower, Erbil, Kurdistan Region, Iraq'))
        .toString();
    final phone = (widget.settings?['phone'] ?? '+964 750 123 4567').toString();
    final cleanTel = phone.replaceAll(RegExp(r'\s+'), '');
    final mapUrl = (widget.settings?['google_map'] ??
            'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(address)}')
        .toString();

    final rawHours = (isAr
            ? (widget.settings?['working_hours_ar'] ??
                'السبت - الخميس: ٩:٠٠ صباحاً - ٨:٠٠ مساءً\nالجمعة: ٢:٠٠ مساءً - ٨:٠٠ مساءً')
            : (widget.settings?['working_hours_en'] ??
                'Sat - Thu: 9:00 AM - 8:00 PM\nFriday: 2:00 PM - 8:00 PM'))
        .toString();
    final hoursLines = rawHours
        .split(RegExp(r'\r?\n|\|'))
        .map((l) => l.trim())
        .where((l) => l.isNotEmpty)
        .toList();

    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isAr ? 'خريطة الموقع والوصول للعيادة' : 'Clinic Location & Navigation',
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF14D8FF),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      clinicName,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              OutlinedButton.icon(
                onPressed: () => setState(() => _satelliteMode = !_satelliteMode),
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFF14D8FF),
                  side: BorderSide(color: const Color(0xFF14D8FF).withOpacity(0.35)),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                icon: const Icon(Icons.layers_outlined, size: 15),
                label: Text(
                  _satelliteMode
                      ? (isAr ? 'تضاريس' : 'Terrain')
                      : (isAr ? 'تخطيطي' : 'Vector'),
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // Interactive Zoomable Clinic Map Viewport
          Container(
            height: 290,
            decoration: BoxDecoration(
              color: _satelliteMode ? const Color(0xFF0A1D24) : const Color(0xFF071117),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.3)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF14D8FF).withOpacity(0.1),
                  blurRadius: 24,
                  spreadRadius: 1,
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(20),
              child: Stack(
                children: [
                  InteractiveViewer(
                    transformationController: _mapController,
                    minScale: 0.85,
                    maxScale: 3.5,
                    child: SizedBox.expand(
                      child: CustomPaint(
                        painter: _ClinicMapGridPainter(satelliteMode: _satelliteMode),
                        child: Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF071319).withOpacity(0.92),
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.55)),
                                ),
                                child: Text(
                                  clinicName,
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 6),
                              Container(
                                width: 42,
                                height: 42,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: const Color(0xFF14D8FF),
                                  boxShadow: [
                                    BoxShadow(
                                      color: const Color(0xFF14D8FF).withOpacity(0.55),
                                      blurRadius: 18,
                                      spreadRadius: 3,
                                    ),
                                  ],
                                ),
                                child: const Icon(
                                  Icons.location_on,
                                  color: Color(0xFF001F27),
                                  size: 24,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: 12,
                    left: 12,
                    child: GestureDetector(
                      onTap: _resetZoom,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: const Color(0xFF081319).withOpacity(0.92),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFF14D8FF).withOpacity(0.4)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.my_location, size: 15, color: Color(0xFF14D8FF)),
                            const SizedBox(width: 6),
                            Text(
                              isAr ? 'موقع العيادة' : 'Recenter',
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                                color: Color(0xFF14D8FF),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    top: 12,
                    right: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(
                        color: const Color(0xFF081319).withOpacity(0.85),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: Colors.white12),
                      ),
                      child: Text(
                        isAr ? 'أربيل - العراق' : 'Erbil, Iraq',
                        style: const TextStyle(fontSize: 10, color: Color(0xFFBBC9CE), fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 16),

          // Clinic Address + Open Directions Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.03),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.location_on_outlined, color: Color(0xFF14D8FF), size: 18),
                        const SizedBox(width: 8),
                        Text(
                          isAr ? 'عنوان العيادة' : 'Clinic Address',
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
                        ),
                      ],
                    ),
                    TextButton.icon(
                      onPressed: () => _copyAddress(address),
                      style: TextButton.styleFrom(
                        foregroundColor: Colors.white70,
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      ),
                      icon: Icon(_copied ? Icons.check : Icons.copy, size: 14, color: _copied ? Colors.greenAccent : Colors.white70),
                      label: Text(
                        _copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy'),
                        style: const TextStyle(fontSize: 11),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  address,
                  style: const TextStyle(fontSize: 13, color: Color(0xFFDDE4E6), height: 1.5),
                ),
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  onPressed: () => launchExternalLink(mapUrl),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF14D8FF),
                    foregroundColor: const Color(0xFF001F27),
                    padding: const EdgeInsets.symmetric(vertical: 13),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: const Icon(Icons.directions_outlined, size: 18),
                  label: Text(
                    isAr ? 'فتح الملاحة في خرائط Google' : 'Open Navigation in Google Maps',
                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 14),

          // Working Hours & Quick Actions
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.03),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    const Icon(Icons.schedule, color: Color(0xFF14D8FF), size: 17),
                    const SizedBox(width: 8),
                    Text(
                      isAr ? 'ساعات العمل' : 'Working Hours',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF14D8FF)),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                ...hoursLines.map((line) => Padding(
                      padding: const EdgeInsets.only(bottom: 5),
                      child: Text(line, style: const TextStyle(fontSize: 12, color: Color(0xFFBBC9CE), height: 1.4)),
                    )),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => launchExternalLink('tel:$cleanTel'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.white,
                          side: const BorderSide(color: Colors.white24),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        icon: const Icon(Icons.phone_outlined, size: 16, color: Color(0xFF14D8FF)),
                        label: Text(isAr ? 'اتصال' : 'Call', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => widget.onNavigate('booking'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF03D4ED),
                          foregroundColor: const Color(0xFF001F27),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        icon: const Icon(Icons.calendar_today_outlined, size: 15),
                        label: Text(isAr ? 'احجز موعداً' : 'Book Visit', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12)),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ClinicMapGridPainter extends CustomPainter {
  final bool satelliteMode;

  const _ClinicMapGridPainter({required this.satelliteMode});

  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()
      ..color = (satelliteMode ? Colors.tealAccent : const Color(0xFF14D8FF)).withOpacity(0.10)
      ..strokeWidth = 1.0;

    const step = 32.0;
    for (double x = 0; x < size.width; x += step) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = 0; y < size.height; y += step) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    final roadPaint = Paint()
      ..color = (satelliteMode ? const Color(0xFF34D399) : const Color(0xFF14D8FF)).withOpacity(0.24)
      ..strokeWidth = 4.0
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    final mainRoad = Path()
      ..moveTo(0, size.height * 0.62)
      ..quadraticBezierTo(size.width * 0.45, size.height * 0.48, size.width, size.height * 0.36);
    canvas.drawPath(mainRoad, roadPaint);

    final crossRoad = Path()
      ..moveTo(size.width * 0.38, 0)
      ..quadraticBezierTo(size.width * 0.50, size.height * 0.52, size.width * 0.64, size.height);
    canvas.drawPath(crossRoad, roadPaint);
  }

  @override
  bool shouldRepaint(covariant _ClinicMapGridPainter oldDelegate) =>
      oldDelegate.satelliteMode != satelliteMode;
}

class ConfettiBurstOverlay extends StatefulWidget {
  final VoidCallback? onComplete;

  const ConfettiBurstOverlay({super.key, this.onComplete});

  @override
  State<ConfettiBurstOverlay> createState() => _ConfettiBurstOverlayState();
}

class _ConfettiBurstOverlayState extends State<ConfettiBurstOverlay> with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final List<_ConfettiPiece> _pieces;

  @override
  void initState() {
    super.initState();
    final rnd = Random();
    const palette = [
      Color(0xFF14D8FF),
      Color(0xFF03D4ED),
      Color(0xFF34D399),
      Color(0xFFFEBA29),
      Color(0xFFA855F7),
      Colors.white,
    ];

    _pieces = List.generate(85, (i) {
      final fromLeft = i.isEven;
      return _ConfettiPiece(
        startXFactor: fromLeft ? 0.25 + (rnd.nextDouble() - 0.5) * 0.25 : 0.75 + (rnd.nextDouble() - 0.5) * 0.25,
        startYFactor: 0.16 + (rnd.nextDouble() - 0.5) * 0.08,
        vx: (fromLeft ? 1 : -1) * (40 + rnd.nextDouble() * 140) + (rnd.nextDouble() - 0.5) * 140,
        vy: -140 - rnd.nextDouble() * 180,
        size: 6 + rnd.nextDouble() * 6,
        rotationSpeed: (rnd.nextDouble() - 0.5) * 10,
        color: palette[i % palette.length],
        isCircle: i % 5 == 0,
      );
    });

    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3000),
    )
      ..addStatusListener((status) {
        if (status == AnimationStatus.completed) {
          widget.onComplete?.call();
        }
      })
      ..forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return CustomPaint(
          painter: _ConfettiPainter(pieces: _pieces, progress: _controller.value),
          size: Size.infinite,
        );
      },
    );
  }
}

class _ConfettiPiece {
  final double startXFactor;
  final double startYFactor;
  final double vx;
  final double vy;
  final double size;
  final double rotationSpeed;
  final Color color;
  final bool isCircle;

  const _ConfettiPiece({
    required this.startXFactor,
    required this.startYFactor,
    required this.vx,
    required this.vy,
    required this.size,
    required this.rotationSpeed,
    required this.color,
    required this.isCircle,
  });
}

class _ConfettiPainter extends CustomPainter {
  final List<_ConfettiPiece> pieces;
  final double progress;

  const _ConfettiPainter({required this.pieces, required this.progress});

  @override
  void paint(Canvas canvas, Size size) {
    final t = progress * 3.0;
    const gravity = 420.0;
    final opacity = progress > 0.7 ? (1.0 - (progress - 0.7) / 0.3).clamp(0.0, 1.0) : 1.0;

    for (final p in pieces) {
      final x = size.width * p.startXFactor + p.vx * t;
      final y = size.height * p.startYFactor + p.vy * t + 0.5 * gravity * t * t;
      final paint = Paint()..color = p.color.withOpacity(opacity);

      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(p.rotationSpeed * t);
      if (p.isCircle) {
        canvas.drawCircle(Offset.zero, p.size * 0.45, paint);
      } else {
        canvas.drawRect(
          Rect.fromCenter(center: Offset.zero, width: p.size, height: p.size * 0.6),
          paint,
        );
      }
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _ConfettiPainter oldDelegate) => oldDelegate.progress != progress;
}


