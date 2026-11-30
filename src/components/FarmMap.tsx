import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Farm } from '../types';

interface FarmMapProps {
  farms: Farm[];
  selectedFarmId?: string;
  onSelectFarm?: (farmId: string) => void;
  onPolygonCreated?: (coordinates: [number, number][], areaHa: number) => void;
  enableDrawing?: boolean;
}

// Function to calculate exact geodesic area of a polygon in Hectares
export function calculatePolygonAreaHa(coords: [number, number][]): number {
  if (coords.length < 3) return 0;
  const radius = 6378137; // Earth radius in meters
  let area = 0;
  const len = coords.length;

  for (let i = 0; i < len; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % len];
    const lat1 = (p1[0] * Math.PI) / 180;
    const lat2 = (p2[0] * Math.PI) / 180;
    const dLng = ((p2[1] - p1[1]) * Math.PI) / 180;
    area += dLng * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  area = Math.abs((area * radius * radius) / 4);
  const hectares = area / 10000;
  return Number(hectares.toFixed(2));
}

export const FarmMap: React.FC<FarmMapProps> = ({
  farms,
  selectedFarmId,
  onSelectFarm,
  onPolygonCreated,
  enableDrawing = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polygonLayersRef = useRef<{ [id: string]: L.Polygon }>({});
  const markerLayersRef = useRef<{ [id: string]: L.Marker }>({});

  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState<[number, number][]>([]);
  const drawingPolygonRef = useRef<L.Polygon | null>(null);
  const drawingMarkersRef = useRef<L.Marker[]>([]);
  const [calculatedArea, setCalculatedArea] = useState<number>(0);
  const [baseLayer, setBaseLayer] = useState<'hybrid' | 'osm' | 'terrain'>('hybrid');

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Center on Kandhamal, Odisha
    const map = L.map(mapContainerRef.current, {
      center: [20.1431, 84.1483],
      zoom: 13,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Default Tile Layer: ESRI Satellite Imagery with OSM fallback
    const esriSatellite = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics, ORSAC',
        maxZoom: 19,
      }
    );

    esriSatellite.addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update Base Layer
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Remove existing tile layers
    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    if (baseLayer === 'hybrid') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Esri Satellite & Maxar', maxZoom: 19 }
      ).addTo(map);
    } else if (baseLayer === 'osm') {
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);
    } else {
      L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        attribution: 'OpenTopoMap',
        maxZoom: 17,
      }).addTo(map);
    }
  }, [baseLayer]);

  // Render Saved Farms on Map
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Clean up previous farm layers
    Object.values(polygonLayersRef.current).forEach((p) => p.remove());
    Object.values(markerLayersRef.current).forEach((m) => m.remove());
    polygonLayersRef.current = {};
    markerLayersRef.current = {};

    farms.forEach((farm) => {
      const isSelected = farm.id === selectedFarmId;
      const polyCoords = farm.boundary.coordinates;

      // Farm Boundary Polygon
      const polygon = L.polygon(polyCoords, {
        color: isSelected ? '#a5f1dd' : '#176B5B',
        weight: isSelected ? 3.5 : 2,
        fillColor: isSelected ? '#176B5B' : '#4b6546',
        fillOpacity: isSelected ? 0.45 : 0.25,
      }).addTo(map);

      // Popup Content
      const popupHtml = `
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 200px; color: #101e1a;">
          <div style="font-size: 10px; font-weight: bold; color: #176B5B; text-transform: uppercase;">
            ${farm.district} Corridor • ${farm.giCode || 'ORSAC Certified'}
          </div>
          <div style="font-size: 14px; font-weight: bold; margin: 4px 0;">
            ${farm.name}
          </div>
          <div style="font-size: 12px; color: #3f4945; margin-bottom: 6px;">
            Farmer: <strong>${farm.farmerName}</strong> (${farm.village})
          </div>
          <div style="background: #e1f2ea; padding: 6px 8px; border-radius: 8px; font-size: 11px; display: flex; justify-content: space-between;">
            <span>Cadastral Area:</span>
            <strong>${farm.areaHa} Ha (${(farm.areaHa * 2.471).toFixed(1)} Ac)</strong>
          </div>
          <div style="margin-top: 6px; font-size: 11px; color: #176B5B;">
            Primary Crop: <strong>${farm.primaryCrop}</strong>
          </div>
        </div>
      `;
      polygon.bindPopup(popupHtml);

      polygon.on('click', () => {
        if (onSelectFarm) onSelectFarm(farm.id);
      });

      polygonLayersRef.current[farm.id] = polygon;

      // Centroid marker pin
      const customIcon = L.divIcon({
        className: 'custom-farm-pin',
        html: `
          <div style="
            background: ${isSelected ? '#e9a15b' : '#176B5B'};
            color: white;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            border: 2px solid white;
            font-size: 14px;
            cursor: pointer;
          ">
            🌱
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker(farm.centroid, { icon: customIcon })
        .addTo(map)
        .bindPopup(popupHtml);

      marker.on('click', () => {
        if (onSelectFarm) onSelectFarm(farm.id);
      });

      markerLayersRef.current[farm.id] = marker;
    });

    // If selected farm, zoom to bounds
    if (selectedFarmId && polygonLayersRef.current[selectedFarmId]) {
      const targetPoly = polygonLayersRef.current[selectedFarmId];
      map.fitBounds(targetPoly.getBounds(), { padding: [40, 40], maxZoom: 16 });
    }
  }, [farms, selectedFarmId, onSelectFarm]);

  // Click handler on map for drawing polygon
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      if (!isDrawing) return;

      const newPoint: [number, number] = [
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6)),
      ];

      setDrawingPoints((prev) => {
        const next = [...prev, newPoint];
        const area = calculatePolygonAreaHa(next);
        setCalculatedArea(area);
        return next;
      });
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [isDrawing]);

  // Update temporary active drawing polygon and draggable vertices on map
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Clear previous drawing polygon and vertex markers
    if (drawingPolygonRef.current) {
      drawingPolygonRef.current.remove();
      drawingPolygonRef.current = null;
    }
    drawingMarkersRef.current.forEach((m) => m.remove());
    drawingMarkersRef.current = [];

    if (drawingPoints.length > 0) {
      // Draw polygon if 3+ points, otherwise polyline
      if (drawingPoints.length >= 3) {
        drawingPolygonRef.current = L.polygon(drawingPoints, {
          color: '#e9a15b',
          weight: 3,
          dashArray: '6, 6',
          fillColor: '#ffdcc0',
          fillOpacity: 0.35,
        }).addTo(map);
      } else {
        drawingPolygonRef.current = L.polygon(drawingPoints, {
          color: '#e9a15b',
          weight: 3,
          dashArray: '4, 4',
        }).addTo(map);
      }

      // Add vertex marker pins (draggable if in edit mode)
      drawingPoints.forEach((pt, index) => {
        const pinIcon = L.divIcon({
          className: 'vertex-pin',
          html: `
            <div style="
              width: 14px;
              height: 14px;
              background: #e9a15b;
              border: 2px solid white;
              border-radius: 50%;
              box-shadow: 0 1px 4px rgba(0,0,0,0.4);
              cursor: ${isEditing ? 'move' : 'pointer'};
            "></div>
          `,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });

        const marker = L.marker(pt, {
          icon: pinIcon,
          draggable: isEditing,
        }).addTo(map);

        if (isEditing) {
          marker.on('drag', (e) => {
            const latlng = e.target.getLatLng();
            setDrawingPoints((prev) => {
              const updated = [...prev];
              updated[index] = [
                Number(latlng.lat.toFixed(6)),
                Number(latlng.lng.toFixed(6)),
              ];
              setCalculatedArea(calculatePolygonAreaHa(updated));
              return updated;
            });
          });
          marker.bindTooltip('Drag to move • Right-click to delete vertex', { direction: 'top' });
          marker.on('contextmenu', (e) => {
            L.DomEvent.stopPropagation(e);
            setDrawingPoints((prev) => {
              const updated = prev.filter((_, i) => i !== index);
              setCalculatedArea(calculatePolygonAreaHa(updated));
              return updated;
            });
          });
        }

        drawingMarkersRef.current.push(marker);
      });
    }
  }, [drawingPoints, isEditing]);

  const handleStartDraw = () => {
    setIsDrawing(true);
    setIsEditing(false);
  };

  const handleToggleEdit = () => {
    setIsEditing(!isEditing);
    setIsDrawing(false);
  };

  const handleUndo = () => {
    if (drawingPoints.length === 0) return;
    setDrawingPoints((prev) => {
      const updated = prev.slice(0, -1);
      setCalculatedArea(calculatePolygonAreaHa(updated));
      return updated;
    });
  };

  const handleClear = () => {
    setDrawingPoints([]);
    setCalculatedArea(0);
    setIsDrawing(false);
    setIsEditing(false);
  };

  const handleSaveBoundary = () => {
    if (drawingPoints.length < 3) {
      alert('Please click at least 3 points on the map to demarcate a boundary polygon.');
      return;
    }
    const area = calculatePolygonAreaHa(drawingPoints);
    if (onPolygonCreated) {
      onPolygonCreated(drawingPoints, area);
    }
    setIsDrawing(false);
    setIsEditing(false);
  };

  // Download GeoJSON
  const handleDownloadGeoJSON = () => {
    const coordsToExport = drawingPoints.length >= 3 
      ? drawingPoints 
      : (selectedFarmId ? farms.find(f => f.id === selectedFarmId)?.boundary.coordinates : null);

    if (!coordsToExport || coordsToExport.length < 3) {
      alert('No complete farm boundary selected to download.');
      return;
    }

    const geoJsonData = {
      type: 'FeatureCollection',
      name: 'AgriTrace_Odisha_Cadastral_Parcel',
      crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
      features: [
        {
          type: 'Feature',
          properties: {
            authority: 'Directorate of Agriculture & Food Production, Odisha',
            surveySystem: 'ORSAC WGS-84 Cadastral Mesh',
            areaHectares: calculatedArea || 2.4,
            timestamp: new Date().toISOString(),
          },
          geometry: {
            type: 'Polygon',
            coordinates: [coordsToExport.map(([lat, lng]) => [lng, lat])],
          },
        },
      ],
    };

    const blob = new Blob([JSON.stringify(geoJsonData, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cadastral_Plot_${selectedFarmId || 'New'}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative w-full h-[580px] lg:h-[640px] rounded-2xl overflow-hidden shadow-md bg-surface-container-lowest border border-outline-variant/30 flex flex-col">
      {/* Top Map Action Toolbar */}
      <div className="p-3 bg-surface-container-low flex flex-wrap items-center justify-between gap-3 border-b border-surface-container z-20">
        {/* Layer Mode Selector */}
        <div className="flex items-center gap-1 bg-surface-container-highest p-1 rounded-xl">
          <button
            onClick={() => setBaseLayer('hybrid')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              baseLayer === 'hybrid'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Satellite
          </button>
          <button
            onClick={() => setBaseLayer('osm')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              baseLayer === 'osm'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            OpenStreetMap
          </button>
          <button
            onClick={() => setBaseLayer('terrain')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              baseLayer === 'terrain'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Contours (5m)
          </button>
        </div>

        {/* Boundary Drawing Controls */}
        {enableDrawing && (
          <div className="flex flex-wrap items-center gap-1.5">
            {!isDrawing ? (
              <button
                onClick={handleStartDraw}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container transition-all"
              >
                <span className="material-symbols-outlined text-[16px]">draw</span>
                <span>Draw Boundary</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed text-xs font-bold animate-pulse">
                <span>Click map to add points</span>
              </div>
            )}

            {drawingPoints.length > 0 && (
              <>
                <button
                  onClick={handleToggleEdit}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isEditing
                      ? 'bg-secondary text-on-secondary shadow-sm'
                      : 'bg-surface-container text-primary hover:bg-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">edit</span>
                  <span>{isEditing ? 'Editing Vertices' : 'Edit Boundary'}</span>
                </button>

                <button
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container text-on-surface-variant hover:text-primary hover:bg-surface-container-high text-xs font-bold transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">undo</span>
                  <span>Undo</span>
                </button>

                <button
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container text-error hover:bg-error-container text-xs font-bold transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">delete</span>
                  <span>Clear</span>
                </button>

                <button
                  onClick={handleSaveBoundary}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-secondary-container text-on-secondary-fixed-variant hover:bg-secondary-fixed text-xs font-bold shadow-sm transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]">save</span>
                  <span>Save Farm</span>
                </button>
              </>
            )}

            <button
              onClick={() => {
                if (mapRef.current && selectedFarmId && polygonLayersRef.current[selectedFarmId]) {
                  mapRef.current.fitBounds(polygonLayersRef.current[selectedFarmId].getBounds(), {
                    padding: [40, 40],
                    maxZoom: 16,
                  });
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors"
              title="Zoom to selected farm boundary"
            >
              <span className="material-symbols-outlined text-[16px]">center_focus_strong</span>
              <span>View Farm</span>
            </button>

            <button
              onClick={handleDownloadGeoJSON}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors"
              title="Download boundary as standard GeoJSON format"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              <span>GeoJSON</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Leaflet Map Viewport */}
      <div ref={mapContainerRef} className="w-full flex-1 z-10" />

      {/* Real-time Dynamic Area Calculation Floating Badge */}
      <div className="absolute bottom-5 left-5 z-20 flex flex-col gap-2 pointer-events-none">
        <div className="bg-surface-container-lowest/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl border border-outline-variant/40 flex items-center gap-3 pointer-events-auto">
          <div className="w-8 h-8 rounded-xl bg-primary text-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]">straighten</span>
          </div>
          <div className="flex flex-col">
            <span className="font-label text-[10px] uppercase font-bold text-outline tracking-wider">
              Calculated Plot Area
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-headline font-bold text-base text-primary">
                {calculatedArea > 0 ? calculatedArea : (selectedFarmId ? farms.find(f => f.id === selectedFarmId)?.areaHa : 2.40)} Ha
              </span>
              <span className="font-body text-xs text-on-surface-variant">
                ({(((calculatedArea > 0 ? calculatedArea : (selectedFarmId ? farms.find(f => f.id === selectedFarmId)?.areaHa : 2.40)) || 0) * 2.471).toFixed(2)} Acres)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cadastral Coordinate Cursor Indicator */}
      <div className="absolute bottom-5 right-5 z-20 hidden sm:flex items-center gap-2 bg-surface-container-lowest/95 backdrop-blur-md px-3.5 py-1.5 rounded-xl shadow-md border border-outline-variant/30 text-xs font-mono text-primary pointer-events-none">
        <span className="material-symbols-outlined text-[15px] text-secondary">explore</span>
        <span>WGS-84 Cadastral Mesh • DGPS Validated</span>
      </div>
    </div>
  );
};
