import {useState, useEffect, useCallback, useRef, useMemo} from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useApiIsLoaded,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Navigation,
  ExternalLink,
  Copy,
  Check,
  Clock,
  Phone,
  Calendar,
  Compass,
  Layers,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {Tab} from '../types';

interface ClinicMapProps {
  locale: 'ar' | 'en';
  settings: any;
  onNavigate?: (tab: Tab) => void;
}

interface LatLng {
  lat: number;
  lng: number;
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

function parseCoordsFromSettings(settings: any): LatLng | null {
  if (!settings) return null;

  const directLat = Number(settings.latitude ?? settings.lat);
  const directLng = Number(settings.longitude ?? settings.lng);
  if (
    Number.isFinite(directLat) &&
    Number.isFinite(directLng) &&
    Math.abs(directLat) <= 90 &&
    Math.abs(directLng) <= 180 &&
    (directLat !== 0 || directLng !== 0)
  ) {
    return {lat: directLat, lng: directLng};
  }

  const rawUrl = String(settings.google_map || '');
  const atMatch = rawUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return {lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2])};
  }
  const qMatch = rawUrl.match(/[?&](?:q|ll|query)=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch) {
    return {lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2])};
  }
  return null;
}

function extractQueryFromSettings(settings: any, isAr: boolean): string {
  const rawUrl = String(settings?.google_map || '');
  const qMatch = rawUrl.match(/[?&](?:q|query)=([^&]+)/);
  if (qMatch && qMatch[1]) {
    try {
      const decoded = decodeURIComponent(qMatch[1].replace(/\+/g, ' ')).trim();
      if (decoded && !/^-?\d+\.\d+,-?\d+\.\d+$/.test(decoded)) {
        return decoded;
      }
    } catch {
      // ignore decode error
    }
  }
  const address = isAr ? settings?.address_ar : settings?.address_en;
  if (address && String(address).trim().length > 0) {
    return `${String(address).trim()}`;
  }
  const clinicName = isAr
    ? settings?.clinic_name_ar || 'عيادة د. مصطفى الرفاعي'
    : settings?.clinic_name_en || 'Dr. Mustafa Al-Rifaie Dental Clinic';
  return `${clinicName}, Erbil, Iraq`;
}

function isQuotaError(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError') ||
    text.includes('429')
  );
}

interface ClinicMapViewportProps {
  locale: 'ar' | 'en';
  clinicName: string;
  clinicAddress: string;
  mapUrl: string;
  searchQuery: string;
  initialCoords: LatLng | null;
  mapType: 'roadmap' | 'hybrid' | 'satellite';
  userOrigin: LatLng | null;
  routeTrigger: number;
  onRouteResult: (summary: RouteSummary | null) => void;
  onRouteError: (msg: string | null) => void;
  onRouteLoadingChange: (loading: boolean) => void;
  onPlaceUriResolved: (uri: string | null) => void;
  onClinicPosResolved: (pos: LatLng | null) => void;
}

function ClinicMapCanvas({
  locale,
  clinicName,
  clinicAddress,
  mapUrl,
  searchQuery,
  initialCoords,
  mapType,
  userOrigin,
  routeTrigger,
  onRouteResult,
  onRouteError,
  onRouteLoadingChange,
  onPlaceUriResolved,
  onClinicPosResolved,
}: ClinicMapViewportProps) {
  const isAr = locale === 'ar';
  const map = useMap();
  const isLoaded = useApiIsLoaded();
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');

  const [clinicPos, setClinicPos] = useState<LatLng | null>(initialCoords);
  const [resolvedAddress, setResolvedAddress] = useState<string>(clinicAddress);
  const [infoOpen, setInfoOpen] = useState(true);
  const [marker, setMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const markerRef = useCallback(
    (m: google.maps.marker.AdvancedMarkerElement | null) => {
      setMarker(m);
    },
    [],
  );

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const hasCenteredRef = useRef(false);

  // Resolve clinic position dynamically using modern Places API (New) if Firebase has no explicit lat/lng
  useEffect(() => {
    if (initialCoords) {
      setClinicPos(initialCoords);
      onClinicPosResolved(initialCoords);
      return;
    }
    if (!placesLib || !isLoaded) return;

    let cancelled = false;
    (async () => {
      try {
        const PlaceClass = (placesLib as any).Place;
        if (!PlaceClass || typeof PlaceClass.searchByText !== 'function') {
          return;
        }
        const response = await PlaceClass.searchByText({
          textQuery: searchQuery,
          fields: ['location', 'displayName', 'formattedAddress', 'googleMapsURI'],
          maxResultCount: 1,
        });
        if (cancelled) return;
        const found = response?.places?.[0];
        if (found?.location) {
          const lat =
            typeof found.location.lat === 'function'
              ? found.location.lat()
              : Number(found.location.lat);
          const lng =
            typeof found.location.lng === 'function'
              ? found.location.lng()
              : Number(found.location.lng);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            const coords = {lat, lng};
            setClinicPos(coords);
            onClinicPosResolved(coords);
            if (found.formattedAddress) {
              setResolvedAddress(String(found.formattedAddress));
            }
            if (found.googleMapsURI) {
              onPlaceUriResolved(String(found.googleMapsURI));
            }
          }
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Places searchByText error:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialCoords, placesLib, isLoaded, searchQuery, onClinicPosResolved, onPlaceUriResolved]);

  // Center map smoothly once clinic coordinates resolve
  useEffect(() => {
    if (!map || !clinicPos || hasCenteredRef.current) return;
    hasCenteredRef.current = true;
    map.panTo(clinicPos);
    map.setZoom(16);
  }, [map, clinicPos]);

  // Sync map type
  useEffect(() => {
    if (map) {
      map.setMapTypeId(mapType);
    }
  }, [map, mapType]);

  // Compute route via modern Routes API (Route.computeRoutes) when user requests directions
  useEffect(() => {
    if (!routesLib || !map || !userOrigin || !clinicPos || routeTrigger === 0) {
      return;
    }

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    onRouteError(null);
    onRouteLoadingChange(true);

    let cancelled = false;
    const request = {
      origin: userOrigin,
      destination: clinicPos,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    (routesLib.Route as any)
      .computeRoutes(request)
      .then((res: {routes?: any[]}) => {
        if (cancelled) return;
        onRouteLoadingChange(false);
        const primaryRoute = res?.routes?.[0];
        if (!primaryRoute) {
          onRouteResult(null);
          onRouteError(
            isAr
              ? 'تعذر حساب مسار القيادة من موقعك الحالي.'
              : 'No driving route found from your current location.',
          );
          return;
        }

        if (typeof primaryRoute.createPolylines === 'function') {
          const newPolylines = primaryRoute.createPolylines();
          newPolylines.forEach((polyline: google.maps.Polyline) => {
            polyline.setOptions({
              strokeColor: '#14d8ff',
              strokeOpacity: 0.95,
              strokeWeight: 5,
            });
            polyline.setMap(map);
          });
          polylinesRef.current = newPolylines;
        }

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        onRouteResult({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        onRouteLoadingChange(false);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteError(
          isAr
            ? 'تعذر حساب المسار حالياً. يمكنك فتح الموقع في خرائط Google مباشرة.'
            : 'Unable to calculate route right now. You can open directions directly in Google Maps.',
        );
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [
    routesLib,
    map,
    userOrigin,
    clinicPos,
    routeTrigger,
    isAr,
    onRouteResult,
    onRouteError,
    onRouteLoadingChange,
  ]);

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="w-full h-[380px] sm:h-[430px] rounded-2xl bg-[#09141a] border border-white/10 flex flex-col items-center justify-center p-6 text-center space-y-3">
        <AlertCircle size={32} className="text-amber-400" />
        <p className="text-sm font-bold text-white">
          {isAr ? 'تعذر تحميل الخريطة التفاعلية' : 'Unable to load interactive map'}
        </p>
        <p className="text-xs text-[#859398] max-w-sm">
          {isAr
            ? 'يمكنك فتح موقع العيادة مباشرة عبر تطبيق خرائط Google أدناه.'
            : 'Please check your network or open the clinic location directly in Google Maps below.'}
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden border border-[#14d8ff]/25 shadow-[0_0_28px_rgba(20,216,255,0.12)]">
      {!isLoaded && (
        <div className="absolute inset-0 z-20 bg-[#071117]/90 flex flex-col items-center justify-center gap-2">
          <Loader2 size={24} className="text-[#14d8ff] animate-spin" />
          <span className="text-xs font-semibold text-[#bbc9ce]">
            {isAr ? 'جاري تحميل الخريطة...' : 'Loading Google Maps...'}
          </span>
        </div>
      )}

      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={initialCoords || {lat: 22.54992, lng: 0}}
        defaultZoom={initialCoords ? 16 : 3}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={true}
        style={{width: '100%', height: '100%'}}
      >
        {clinicPos && (
          <>
            <AdvancedMarker
              ref={markerRef}
              position={clinicPos}
              title={clinicName}
              onClick={() => setInfoOpen((prev) => !prev)}
            >
              <Pin
                background="#14d8ff"
                borderColor="#001f27"
                glyphColor="#001f27"
                scale={1.25}
              />
            </AdvancedMarker>

            {infoOpen && marker && (
              <InfoWindow
                anchor={marker}
                maxWidth={250}
                onCloseClick={() => setInfoOpen(false)}
              >
                <div
                  className="text-[#0c161a] space-y-1 p-0.5"
                  dir={isAr ? 'rtl' : 'ltr'}
                >
                  <p className="font-extrabold text-xs text-[#003b4a]">
                    {clinicName}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    {resolvedAddress}
                  </p>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284c7] hover:underline pt-0.5"
                  >
                    <span>
                      {isAr ? 'فتح الاتجاهات' : 'Open Directions'}
                    </span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </InfoWindow>
            )}
          </>
        )}

        {userOrigin && (
          <AdvancedMarker
            position={userOrigin}
            title={isAr ? 'موقعي الحالي' : 'My Location'}
          >
            <Pin
              background="#34d399"
              borderColor="#064e3b"
              glyphColor="#064e3b"
              scale={1.0}
            />
          </AdvancedMarker>
        )}
      </GoogleMap>

      {/* Floating Recenter Button */}
      {clinicPos && map && (
        <button
          type="button"
          onClick={() => {
            map.panTo(clinicPos);
            map.setZoom(16);
            setInfoOpen(true);
          }}
          title={isAr ? 'التركيز على العيادة' : 'Center on Clinic'}
          className="absolute bottom-4 left-3 z-10 min-h-[40px] px-3 py-2 rounded-xl bg-[#081319]/90 backdrop-blur-md border border-[#14d8ff]/40 text-xs font-bold text-[#14d8ff] shadow-lg flex items-center gap-1.5 hover:bg-[#0d1f29] transition-colors cursor-pointer"
        >
          <Compass size={15} />
          <span>{isAr ? 'موقع العيادة' : 'Recenter'}</span>
        </button>
      )}
    </div>
  );
}

export default function ClinicMap({locale, settings, onNavigate}: ClinicMapProps) {
  const isAr = locale === 'ar';

  const apiKey =
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
    (globalThis as any).GOOGLE_MAPS_API_KEY ||
    '';

  const clinicName = isAr
    ? settings?.clinic_name_ar || 'عيادة د. مصطفى الرفاعي لطب وتجميل الأسنان'
    : settings?.clinic_name_en || 'Dr. Mustafa Al-Rifaie Dental Clinic';

  const clinicAddress = isAr
    ? settings?.address_ar ||
      'شارع ماجدي مول، عمارة sare المركزية، أربيل، إقليم كردستان، العراق'
    : settings?.address_en ||
      'Majidi Mall Street, Sare Pharmacy Tower, Erbil, Kurdistan Region, Iraq';

  const clinicPhone = settings?.phone || '+964 750 123 4567';
  const cleanTel = String(clinicPhone).replace(/\s+/g, '');

  const rawHours = isAr
    ? settings?.working_hours_ar ||
      'السبت - الخميس: ٩:٠٠ صباحاً - ٨:٠٠ مساءً\nالجمعة: ٢:٠٠ مساءً - ٨:٠٠ مساءً'
    : settings?.working_hours_en ||
      'Sat - Thu: 9:00 AM - 8:00 PM\nFriday: 2:00 PM - 8:00 PM';
  const primaryHours = String(rawHours)
    .split(/\r?\n|\|/)
    .map((l) => l.trim())
    .filter(Boolean);

  const initialCoords = useMemo(() => parseCoordsFromSettings(settings), [settings]);
  const searchQuery = useMemo(
    () => extractQueryFromSettings(settings, isAr),
    [settings, isAr],
  );
  const fallbackMapUrl =
    settings?.google_map ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`;

  const [mapType, setMapType] = useState<'roadmap' | 'hybrid' | 'satellite'>(
    'roadmap',
  );
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [userOrigin, setUserOrigin] = useState<LatLng | null>(null);
  const [routeTrigger, setRouteTrigger] = useState(0);
  const [routeResult, setRouteResult] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [resolvedPlaceUri, setResolvedPlaceUri] = useState<string | null>(null);
  const [clinicPos, setClinicPos] = useState<LatLng | null>(initialCoords);

  const externalDirectionsUrl = useMemo(() => {
    if (clinicPos) {
      return `https://www.google.com/maps/dir/?api=1&destination=${clinicPos.lat},${clinicPos.lng}`;
    }
    return resolvedPlaceUri || fallbackMapUrl;
  }, [clinicPos, resolvedPlaceUri, fallbackMapUrl]);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(clinicAddress);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleGetDirections = () => {
    setRouteError(null);
    if (!navigator.geolocation) {
      setRouteError(
        isAr
          ? 'المتصفح لا يدعم تحديد الموقع الجغرافي.'
          : 'Geolocation is not supported by your browser.',
      );
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setUserOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setRouteTrigger((n) => n + 1);
      },
      () => {
        setGeoLoading(false);
        setRouteError(
          isAr
            ? 'يرجى السماح بالوصول إلى الموقع لعرض المسار، أو استخدم زر خرائط Google أدناه.'
            : 'Please allow location access to view the route, or open Google Maps below.',
        );
      },
      {enableHighAccuracy: true, timeout: 10000},
    );
  };

  const cycleMapType = () => {
    setMapType((prev) =>
      prev === 'roadmap' ? 'hybrid' : prev === 'hybrid' ? 'satellite' : 'roadmap',
    );
  };

  const mapTypeLabel =
    mapType === 'roadmap'
      ? isAr
        ? 'خريطة'
        : 'Map'
      : mapType === 'hybrid'
      ? isAr
        ? 'هجين'
        : 'Hybrid'
      : isAr
      ? 'قمر صناعي'
      : 'Satellite';

  return (
    <div
      className="flex-1 w-full max-w-4xl mx-auto px-5 py-6 space-y-5 overflow-y-auto no-scrollbar pb-10"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Header & Map Type Switch */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#14d8ff] tracking-wide">
            {isAr ? 'خريطة الموقع والوصول للعيادة' : 'Clinic Location & Navigation'}
          </p>
          <h2 className="text-xl font-extrabold text-white">{clinicName}</h2>
        </div>

        {apiKey && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleMapType}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-[#dde4e6] hover:border-[#14d8ff]/40 hover:text-[#14d8ff] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Layers size={14} className="text-[#14d8ff]" />
              <span>{mapTypeLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleGetDirections}
              disabled={geoLoading || routeLoading}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] text-xs font-extrabold shadow-[0_0_16px_rgba(20,216,255,0.3)] hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {geoLoading || routeLoading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Navigation size={14} />
              )}
              <span>{isAr ? 'المسار من موقعي' : 'Route from Me'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Route Summary or Error Feedback */}
      {routeResult && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 text-emerald-300 text-xs font-bold">
            <Navigation size={16} />
            <span>
              {isAr ? 'المسافة المقدرة:' : 'Estimated Distance:'}{' '}
              {(routeResult.distanceMeters / 1000).toFixed(1)}{' '}
              {isAr ? 'كم' : 'km'}
            </span>
          </div>
          <span className="text-xs font-extrabold text-white bg-emerald-500/20 px-3 py-1 rounded-lg">
            {Math.max(1, Math.round(routeResult.durationMillis / 60000))}{' '}
            {isAr ? 'دقيقة بالسيارة' : 'min drive'}
          </span>
        </div>
      )}

      {routeError && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0 text-amber-400" />
          <span>{routeError}</span>
        </div>
      )}

      {/* Interactive Google Map */}
      {apiKey ? (
        <APIProvider
          apiKey={apiKey}
          libraries={['places', 'routes', 'marker']}
          language={locale}
          region="IQ"
        >
          <ClinicMapCanvas
            locale={locale}
            clinicName={clinicName}
            clinicAddress={clinicAddress}
            mapUrl={externalDirectionsUrl}
            searchQuery={searchQuery}
            initialCoords={initialCoords}
            mapType={mapType}
            userOrigin={userOrigin}
            routeTrigger={routeTrigger}
            onRouteResult={setRouteResult}
            onRouteError={setRouteError}
            onRouteLoadingChange={setRouteLoading}
            onPlaceUriResolved={setResolvedPlaceUri}
            onClinicPosResolved={setClinicPos}
          />
        </APIProvider>
      ) : (
        <div className="w-full h-[240px] rounded-2xl bg-[#09141a] border border-[#14d8ff]/20 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <MapPin size={32} className="text-[#14d8ff]" />
          <p className="text-sm font-bold text-white">{clinicAddress}</p>
          <a
            href={externalDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] font-extrabold text-xs inline-flex items-center gap-2"
          >
            <Navigation size={14} />
            <span>
              {isAr ? 'فتح في خرائط Google' : 'Open in Google Maps'}
            </span>
          </a>
        </div>
      )}

      {/* Clinic Address & Hours Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#14d8ff]">
              <MapPin size={17} />
              <span className="text-xs font-bold">
                {isAr ? 'عنوان العيادة' : 'Clinic Address'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyAddress}
              className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-[#dde4e6] hover:border-[#14d8ff]/40 flex items-center gap-1 cursor-pointer"
            >
              {copiedAddress ? (
                <Check size={13} className="text-emerald-400" />
              ) : (
                <Copy size={13} />
              )}
              <span>
                {copiedAddress
                  ? isAr
                    ? 'تم النسخ'
                    : 'Copied'
                  : isAr
                  ? 'نسخ'
                  : 'Copy'}
              </span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-[#dde4e6] leading-relaxed">
            {clinicAddress}
          </p>

          <a
            href={externalDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-[#14d8ff]/12 border border-[#14d8ff]/35 text-[#14d8ff] font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#14d8ff]/20 transition-colors"
          >
            <Navigation size={14} />
            <span>
              {isAr
                ? 'فتح الملاحة في خرائط Google'
                : 'Open Navigation in Google Maps'}
            </span>
            <ExternalLink size={12} />
          </a>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-white/10 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#14d8ff]">
              <Clock size={17} />
              <span className="text-xs font-bold">
                {isAr ? 'ساعات العمل' : 'Working Hours'}
              </span>
            </div>
            <div className="space-y-1.5">
              {primaryHours.map((line, i) => (
                <p key={i} className="text-xs text-[#bbc9ce]">
                  {line}
                </p>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <a
              href={`tel:${cleanTel}`}
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-white hover:border-[#14d8ff]/40 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Phone size={14} className="text-[#14d8ff]" />
              <span>{isAr ? 'اتصال' : 'Call'}</span>
            </a>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('booking')}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-gradient-to-r from-[#03d4ed] to-[#14d8ff] text-[#001f27] text-xs font-extrabold flex items-center justify-center gap-1.5 hover:brightness-110 transition-all cursor-pointer"
              >
                <Calendar size={14} />
                <span>{isAr ? 'احجز موعداً' : 'Book Visit'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
