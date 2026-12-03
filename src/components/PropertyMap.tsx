import React, { useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { Compass, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildGoogleMapsDirectionsUrl } from '../lib/format';

interface PropertyMapProps {
  lat: number;
  lng: number;
  title: string;
  address: string;
  city?: string;
  coordinatesVerified?: boolean;
  zoom?: number;
  heightClass?: string;
}

const MarkerPinWithInfo: React.FC<{
  lat: number;
  lng: number;
  title: string;
  address: string;
}> = ({ lat, lng, title, address }) => {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat, lng }}
        title={title}
        onClick={() => setInfoOpen((v) => !v)}
      >
        <Pin
          background="#171717"
          borderColor="#C6A66B"
          glyphColor="#C6A66B"
          scale={1.2}
        />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={280}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#171717] font-sans">
            <p className="font-serif text-base font-semibold leading-snug">{title}</p>
            <p className="text-xs text-[#525252] mt-1 leading-relaxed">{address}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const PropertyMap: React.FC<PropertyMapProps> = ({
  lat,
  lng,
  title,
  address,
  city = 'India',
  coordinatesVerified = false,
  zoom = 13,
  heightClass = 'h-[380px]',
}) => {
  const { quotaExceeded } = useApp();
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const directionsHref = buildGoogleMapsDirectionsUrl(
    address,
    city,
    lat,
    lng,
    coordinatesVerified
  );

  return (
    <div className="space-y-2.5">
      {!apiKey || quotaExceeded ? (
        <div
          className={`${heightClass} w-full bg-[#E9E7E2]/60 border border-[#E9E7E2] flex flex-col items-center justify-center p-8 text-center`}
        >
          <MapPin className="w-6 h-6 text-[#A6864C] mb-3" />
          <p className="font-serif text-xl text-[#171717]">{title}</p>
          <p className="text-sm text-[#525252] mt-1 max-w-md">{address}</p>
          <a
            href={directionsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium hover:bg-[#2a2a2a]"
          >
            <Compass className="w-3.5 h-3.5 text-[#C6A66B]" />
            Open in Google Maps
          </a>
        </div>
      ) : (
        <div className={`${heightClass} w-full border border-[#E9E7E2] overflow-hidden bg-[#E9E7E2]`}>
          <APIProvider apiKey={apiKey} language="en" region="IN" libraries={['marker']}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat, lng }}
              defaultZoom={coordinatesVerified ? Math.max(zoom, 15) : zoom}
              gestureHandling="cooperative"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
            >
              <MarkerPinWithInfo lat={lat} lng={lng} title={title} address={address} />
            </GoogleMap>
          </APIProvider>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5C5C]">
        <span>
          {coordinatesVerified
            ? 'Verified parcel location'
            : 'Locality corridor reference — exact parcel coordinates pending verification'}
        </span>
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-[#171717] hover:text-[#A6864C] transition-colors"
        >
          <Compass className="w-3.5 h-3.5 text-[#A6864C]" />
          Get Directions
        </a>
      </div>
    </div>
  );
};
