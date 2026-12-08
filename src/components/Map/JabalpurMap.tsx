import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { JABALPUR_CENTER, JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { JABALPUR_WATERWAYS } from '../../data/waterwaysAndHotspots';
import { RELIEF_SHELTERS } from '../../data/emergencyDirectory';
import { useAppStore } from '../../store/useAppStore';

interface JabalpurMapProps {
  heightClass?: string;
  pickMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickLocation?: (lat: number, lng: number) => void;
}

export const JabalpurMap: React.FC<JabalpurMapProps> = ({
  heightClass = 'h-[460px]',
  pickMode = false,
  pickedCoords = null,
  onPickLocation,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const {
    language,
    hotspots,
    citizenReports,
    mapFilters,
    bargiDamRelease,
    selectedLocalityId,
    setSelectedLocalityId,
  } = useAppStore();

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: JABALPUR_CENTER,
      zoom: pickMode ? 13 : 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [pickMode]);

  // Handle click-to-pick coordinates in Citizen Reporting Portal
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickMode || !onPickLocation) return;

    const handler = (e: L.LeafletMouseEvent) => {
      onPickLocation(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    };
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [pickMode, onPickLocation]);

  // Render markers, risk radii, waterways, citizen reports
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const isHi = language === 'hi';

    // 1. Waterways (Omti Nallah, Moti Nallah, Khandari Nallah, Pariyat, Narmada Ghats)
    if (mapFilters.waterways) {
      JABALPUR_WATERWAYS.forEach((w) => {
        const isSurging = bargiDamRelease && w.bargiAffected;
        const poly = L.polyline(w.coordinates, {
          color: isSurging ? '#ef4444' : w.color,
          weight: isSurging ? 6 : 4,
          opacity: 0.85,
          dashArray: w.type === 'nallah' ? '6 4' : undefined,
        });
        poly.bindPopup(
          `<div style="font-size:12px;line-height:1.4">
            <strong>${isHi ? w.nameHi : w.nameEn}</strong><br/>
            <span>${isHi ? w.statusHi : w.statusEn}</span>
            ${
              isSurging
                ? `<div style="margin-top:4px;color:#dc2626;font-weight:700">${
                    isHi ? '⚠️ बरगी बांध बैकवाटर सक्रिय!' : '⚠️ Bargi Dam Backwater Active!'
                  }</div>`
                : ''
            }
          </div>`
        );
        poly.addTo(group);
      });
    }

    // 2. Seeded Civic Hotspots + Risk Radius Overlays
    hotspots.forEach((h) => {
      if (h.category === 'severe-waterlogging' && !mapFilters.severe) return;
      if (h.category === 'moderate-waterlogging' && !mapFilters.moderate) return;
      if (h.category === 'open-manhole' && !mapFilters.manhole) return;
      if (h.category === 'choked-nallah' && !mapFilters.nallah) return;

      const colorMap = {
        'severe-waterlogging': '#ef4444',
        'moderate-waterlogging': '#f59e0b',
        'open-manhole': '#9333ea',
        'choked-nallah': '#06b6d4',
      };
      const color = colorMap[h.category];

      // Risk radius circle
      L.circle([h.lat, h.lng], {
        radius: h.radiusMeters,
        color,
        fillColor: color,
        fillOpacity: h.category === 'open-manhole' ? 0.14 : 0.18,
        weight: 1.5,
      }).addTo(group);

      let marker: L.Marker | L.CircleMarker;
      if (h.category === 'open-manhole') {
        const icon = L.divIcon({
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          html: `<div class="manhole-pulse-wrapper"><div class="manhole-pulse-ring"></div><div class="manhole-core"></div></div>`,
        });
        marker = L.marker([h.lat, h.lng], { icon });
      } else {
        marker = L.circleMarker([h.lat, h.lng], {
          radius: h.category === 'severe-waterlogging' ? 9 : 7,
          color: '#ffffff',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        });
      }

      const warningHtml =
        h.category === 'open-manhole'
          ? `<div style="margin-top:6px;padding:4px 6px;background:#faf5ff;border:1px solid #d8b4fe;border-radius:6px;color:#6b21a8;font-weight:700">
              ⚠️ ${isHi ? h.safetyWarningHi : h.safetyWarningEn}
            </div>`
          : '';

      marker.bindPopup(
        `<div style="font-size:12px;max-width:240px;line-height:1.45">
          <div style="font-weight:800;margin-bottom:3px">${isHi ? h.titleHi : h.titleEn}</div>
          <div>${isHi ? h.depthNoteHi : h.depthNoteEn}</div>
          ${warningHtml}
        </div>`
      );
      marker.on('click', () => setSelectedLocalityId(h.localityId));
      marker.addTo(group);
    });

    // 3. Citizen Reported Pins (Live Feedback Loop)
    if (mapFilters.citizen) {
      citizenReports.forEach((rep) => {
        const icon = L.divIcon({
          className: '',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          html: `<div class="manhole-pulse-wrapper"><div class="manhole-pulse-ring" style="background:rgba(6,182,212,0.45)"></div><div class="citizen-pin-core"></div></div>`,
        });

        const loc = JABALPUR_LOCALITIES.find((l) => l.id === rep.localityId);
        const m = L.marker([rep.lat, rep.lng], { icon });
        m.bindPopup(
          `<div style="font-size:12px;max-width:230px;line-height:1.4">
            <div style="font-weight:800;color:#0e7490">${rep.trackingId} • ${rep.hazardType.replace('-', ' ').toUpperCase()}</div>
            <div style="font-weight:600;margin-top:2px">${loc ? (isHi ? loc.nameHi : loc.nameEn) : ''}</div>
            <div style="margin-top:3px">${rep.notes}</div>
            <div style="margin-top:4px;font-size:11px;color:#7e22ce;font-weight:700">AI: ${rep.aiSeverityTag} (${rep.aiConfidence}%)</div>
            ${
              rep.hazardType === 'uncovered-manhole'
                ? `<div style="margin-top:4px;color:#b91c1c;font-weight:700">${
                    isHi ? '⚠️ पास न जाएं; सुरक्षित दूरी से चिह्नित करें।' : '⚠️ Do not approach; mark from a safe distance.'
                  }</div>`
                : ''
            }
          </div>`
        );
        m.on('click', () => setSelectedLocalityId(rep.localityId));
        m.addTo(group);
      });
    }

    // 4. High-Ground Relief Shelters (small green shields on main map)
    if (!pickMode) {
      RELIEF_SHELTERS.forEach((sh) => {
        const m = L.circleMarker([sh.lat, sh.lng], {
          radius: 6,
          color: '#ffffff',
          weight: 2,
          fillColor: '#10b981',
          fillOpacity: 0.95,
        });
        m.bindPopup(
          `<div style="font-size:12px;line-height:1.4">
            <strong style="color:#047857">🏕️ ${isHi ? sh.nameHi : sh.nameEn}</strong><br/>
            <span>${isHi ? 'क्षमता' : 'Capacity'}: ${sh.occupied}/${sh.capacity}</span><br/>
            <span>${isHi ? 'ऊंचाई' : 'Elevation'}: ${sh.elevationM}m</span>
          </div>`
        );
        m.addTo(group);
      });
    }

    // 5. Picked location marker when in Citizen Report pick mode
    if (pickMode && pickedCoords) {
      L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon: L.divIcon({
          className: '',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
          html: `<div style="width:22px;height:22px;border-radius:9999px;background:#ef4444;border:3px solid #fff;box-shadow:0 0 12px rgba(239,68,68,0.9)"></div>`,
        }),
      }).addTo(group);
    }

    // Highlight selected locality smoothly
    const selectedLoc = JABALPUR_LOCALITIES.find((l) => l.id === selectedLocalityId);
    if (selectedLoc && !pickMode && mapRef.current) {
      L.circleMarker([selectedLoc.lat, selectedLoc.lng], {
        radius: 14,
        color: '#2dd4bf',
        weight: 2.5,
        fillOpacity: 0,
        dashArray: '4 3',
      }).addTo(group);
    }
  }, [
    language,
    hotspots,
    citizenReports,
    mapFilters,
    bargiDamRelease,
    selectedLocalityId,
    pickMode,
    pickedCoords,
    setSelectedLocalityId,
  ]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700/80 z-10`}
    />
  );
};
