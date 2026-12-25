import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { LIBRARY_SEARCH_QUERIES } from '../data/defaultContent';
import { useSpark } from '../context/SparkContext';
import type { LibraryBranch } from '../types/spark';

interface ResolvedLibraryPlace {
  branch: LibraryBranch;
  county: 'Loudoun County' | 'Fairfax County';
  accent: string;
  placeId: string;
  displayName: string;
  formattedAddress: string;
  position: { lat: number; lng: number };
  googleMapsURI?: string;
}

const NOVA_REGION_CENTER = { lat: 38.945, lng: -77.44 };

function LibraryMarkerItem({
  place,
  isSelected,
  onSelect,
  onClose,
}: {
  place: ResolvedLibraryPlace;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.position}
        title={place.displayName}
        onClick={onSelect}
      >
        <Pin
          background={place.accent}
          borderColor="#111524"
          glyphColor="#ffffff"
          scale={isSelected ? 1.25 : 1.05}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="p-1 text-[#111524]">
            <div className="text-[11px] font-bold" style={{ color: place.accent }}>
              {place.branch} · {place.county}
            </div>
            <div className="font-display mt-0.5 text-sm font-extrabold">{place.displayName}</div>
            <p className="mt-1 text-xs leading-snug text-[#3c4359]">{place.formattedAddress}</p>
            {place.googleMapsURI && (
              <a
                href={place.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#2563eb] hover:underline"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function LibraryMapInner() {
  const { resolvedTheme } = useSpark();
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [places, setPlaces] = useState<ResolvedLibraryPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<LibraryBranch | null>(null);
  const fetchedOnceRef = useRef(false);

  useEffect(() => {
    if (!placesLib || fetchedOnceRef.current) return;
    fetchedOnceRef.current = true;
    let cancelled = false;

    async function fetchBranches() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const results = await Promise.all(
          LIBRARY_SEARCH_QUERIES.map(async (item) => {
            const resp = await placesLib!.Place.searchByText({
              textQuery: item.query,
              fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
              maxResultCount: 1,
            });
            const p = resp.places?.[0];
            if (!p || !p.location) return null;
            return {
              branch: item.branch,
              county: item.county,
              accent: item.accent,
              placeId: p.id || item.branch,
              displayName: p.displayName || `${item.branch} Library`,
              formattedAddress: p.formattedAddress || '',
              position: { lat: p.location.lat(), lng: p.location.lng() },
              googleMapsURI: p.googleMapsURI || undefined,
            } as ResolvedLibraryPlace;
          }),
        );
        if (cancelled) return;
        const valid = results.filter((r): r is ResolvedLibraryPlace => r !== null);
        setPlaces(valid);
        if (valid.length > 0) {
          setSelectedBranch(valid[0].branch);
        } else {
          setErrorMsg('Unable to load live library locations right now.');
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setErrorMsg('Live library pins could not be loaded. Check Maps API configuration or network.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchBranches();
    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  const focusBranch = (branch: LibraryBranch) => {
    setSelectedBranch(branch);
    const match = places.find((p) => p.branch === branch);
    if (match && map) {
      map.panTo(match.position);
      map.setZoom(13);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Interactive Branch Selector List */}
      <div className="flex flex-col gap-3 lg:col-span-5">
        {LIBRARY_SEARCH_QUERIES.map((cfg) => {
          const resolved = places.find((p) => p.branch === cfg.branch);
          const active = selectedBranch === cfg.branch;
          return (
            <button
              key={cfg.branch}
              type="button"
              onClick={() => focusBranch(cfg.branch)}
              className={`spark-card-sm spark-card-hover flex w-full flex-col p-4 text-left cursor-pointer ${
                active
                  ? 'ring-2 ring-[#db2777] bg-[#fdf2f8] dark:bg-[#2a1728]'
                  : 'bg-white dark:bg-[#171d2f]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded border-2 border-[#111524] text-white"
                    style={{ backgroundColor: cfg.accent }}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <div className="font-display text-base font-extrabold text-[#111524] dark:text-[#f3f5fc]">
                      {resolved ? resolved.displayName : `${cfg.branch} Public Library`}
                    </div>
                    <div className="text-xs font-semibold text-[#5d647a] dark:text-[#9aa3bd]">
                      {cfg.county}
                    </div>
                  </div>
                </div>
                <Navigation className="h-4 w-4 shrink-0 text-[#5d647a] dark:text-[#9aa3bd]" />
              </div>

              {resolved?.formattedAddress && (
                <p className="mt-2 text-xs text-[#3c4359] dark:text-[#c7cde0]">
                  {resolved.formattedAddress}
                </p>
              )}
              {loading && !resolved && (
                <p className="mt-2 text-xs text-[#5d647a] dark:text-[#9aa3bd]">Loading live branch details…</p>
              )}
            </button>
          );
        })}

        {errorMsg && (
          <div className="rounded border-2 border-[#f26419] bg-[#fff3eb] p-3 text-xs font-semibold text-[#111524] dark:bg-[#2d1a10] dark:text-[#fde68a]">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Google Map Canvas Container with explicit height (CF2) */}
      <div className="spark-card overflow-hidden bg-white dark:bg-[#171d2f] lg:col-span-7">
        <div className="h-[370px] w-full sm:h-[420px]">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={NOVA_REGION_CENTER}
            defaultZoom={11}
            gestureHandling="greedy"
            colorScheme={resolvedTheme === 'dark' ? 'DARK' : 'LIGHT'}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {places.map((place) => (
              <LibraryMarkerItem
                key={place.placeId}
                place={place}
                isSelected={selectedBranch === place.branch}
                onSelect={() => focusBranch(place.branch)}
                onClose={() => setSelectedBranch(null)}
              />
            ))}
          </GoogleMap>
        </div>
      </div>
    </div>
  );
}

export function LibraryBranchMap() {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

  if (!apiKey) {
    return (
      <div className="spark-card-sm p-6 text-sm text-[#3c4359] dark:text-[#c7cde0]">
        Configure <code className="font-mono-tabular font-bold">VITE_GOOGLE_MAPS_API_KEY</code> to display the interactive Google Maps library finder.
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="US" libraries={['marker', 'places']}>
      <LibraryMapInner />
    </APIProvider>
  );
}
