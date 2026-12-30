'use client';

import type {
  AttractionSummaryDto,
  DestinationSummaryDto,
  GeoPoint,
  MapClientConfigDto,
} from '@safarnama/shared-types';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type StateProps, states as indiaStates } from 'vardhan-maps/data';
import { featurePaths, fitProjection } from 'vardhan-maps/svg';

export interface RouteStopPin {
  orderLabel: string;
  title: string;
  coordinates: GeoPoint;
}

interface SafarnamaMapCanvasProps {
  config: MapClientConfigDto;
  destinations: DestinationSummaryDto[];
  attractions?: AttractionSummaryDto[];
  selectedDestinationSlug?: string | null;
  visitedSlugs?: ReadonlySet<string>;
  wishlistSlugs?: ReadonlySet<string>;
  radiusCircleKm?: number | null;
  focusCenter?: GeoPoint | null;
  focusZoom?: number;
  anchorPoint?: { label: string; coordinates: GeoPoint } | null;
  routeLineCoordinates?: GeoPoint[];
  routeStops?: RouteStopPin[];
  onSelectDestination?: (slug: string) => void;
  heightClassName?: string;
  fillHeight?: boolean;
}

const VB_WIDTH = 680;
const VB_HEIGHT = 720;
const PADDING = 24;
const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const INDIA_BBOX: [number, number, number, number] = [68.0, 6.6, 97.6, 37.2];

const GRATICULE_LATS = [10, 15, 20, 25, 30, 35];
const GRATICULE_LNGS = [70, 75, 80, 85, 90, 95];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function clampPan(pan: { x: number; y: number }, z: number): { x: number; y: number } {
  if (z <= 1.001) return { x: 0, y: 0 };
  const maxX = (VB_WIDTH * (z - 1)) / 2 + 120;
  const maxY = (VB_HEIGHT * (z - 1)) / 2 + 120;
  return {
    x: clamp(pan.x, -maxX, maxX),
    y: clamp(pan.y, -maxY, maxY),
  };
}

export const SafarnamaMapCanvas = memo(function SafarnamaMapCanvas({
  config,
  destinations,
  attractions = [],
  selectedDestinationSlug,
  visitedSlugs,
  wishlistSlugs,
  radiusCircleKm = null,
  focusCenter,
  focusZoom,
  anchorPoint,
  routeLineCoordinates = [],
  routeStops = [],
  onSelectDestination,
  heightClassName = 'h-[540px]',
  fillHeight = false,
}: SafarnamaMapCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [hoveredStateName, setHoveredStateName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Refs for smooth wheel & window drag without stale closures
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    scaleToVb: number;
  } | null>(null);

  const suppressClickRef = useRef(false);

  // Build exact equirectangular projection (cos(midLat)-corrected) and state paths once
  const { projection, statePaths } = useMemo(() => {
    const proj = fitProjection(INDIA_BBOX, VB_WIDTH, VB_HEIGHT, PADDING);
    const paths = featurePaths<StateProps>(indiaStates.features, proj);
    return { projection: proj, statePaths: paths };
  }, []);

  const selectedDestination = useMemo(
    () => destinations.find((d) => d.slug === selectedDestinationSlug) ?? null,
    [destinations, selectedDestinationSlug],
  );

  const stateCodesWithDest = useMemo(() => {
    const set = new Set<string>();
    for (const d of destinations) {
      if (d.stateCode) set.add(`IN-${d.stateCode.toUpperCase()}`);
    }
    return set;
  }, [destinations]);

  const selectedStateIso = selectedDestination?.stateCode
    ? `IN-${selectedDestination.stateCode.toUpperCase()}`
    : null;

  // Compute viewBox coordinate under a screen client point
  const clientToSvgPoint = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: VB_WIDTH / 2, y: VB_HEIGHT / 2 };
    const rect = svg.getBoundingClientRect();
    // Account for preserveAspectRatio="xMidYMid meet" letterboxing
    const scale = Math.min(rect.width / VB_WIDTH, rect.height / VB_HEIGHT);
    const offsetX = rect.left + (rect.width - VB_WIDTH * scale) / 2;
    const offsetY = rect.top + (rect.height - VB_HEIGHT * scale) / 2;
    return {
      x: (clientX - offsetX) / scale,
      y: (clientY - offsetY) / scale,
      scaleToVb: 1 / scale,
    };
  }, []);

  // Zoom around a specific SVG focal point so cursor stays glued to the map location
  const zoomAtPoint = useCallback(
    (nextZoomRaw: number, focalX = VB_WIDTH / 2, focalY = VB_HEIGHT / 2) => {
      const prevZ = zoomRef.current;
      const prevPan = panRef.current;
      const nextZ = clamp(Number(nextZoomRaw.toFixed(3)), MIN_ZOOM, MAX_ZOOM);

      if (nextZ === MIN_ZOOM) {
        setZoom(MIN_ZOOM);
        setPan({ x: 0, y: 0 });
        return;
      }

      // World point currently under focalX/focalY
      const prevTx = prevPan.x + (VB_WIDTH * (1 - prevZ)) / 2;
      const prevTy = prevPan.y + (VB_HEIGHT * (1 - prevZ)) / 2;
      const worldX = (focalX - prevTx) / prevZ;
      const worldY = (focalY - prevTy) / prevZ;

      const newTx = focalX - worldX * nextZ;
      const newTy = focalY - worldY * nextZ;
      const rawPan = {
        x: newTx - (VB_WIDTH * (1 - nextZ)) / 2,
        y: newTy - (VB_HEIGHT * (1 - nextZ)) / 2,
      };

      setZoom(nextZ);
      setPan(clampPan(rawPan, nextZ));
    },
    [],
  );

  // Attach native non-passive wheel listener so mouse scroll zooms cleanly without scrolling the page
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const pt = clientToSvgPoint(e.clientX, e.clientY);
      // Normalize trackpad pinch / wheel deltas smoothly
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomAtPoint(zoomRef.current * factor, pt.x, pt.y);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [clientToSvgPoint, zoomAtPoint]);

  // Window-level pointer drag (NO setPointerCapture on SVG, so dot clicks NEVER break!)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds || !ds.active) return;

      const dxPx = e.clientX - ds.startClientX;
      const dyPx = e.clientY - ds.startClientY;
      if (!ds.moved && Math.hypot(dxPx, dyPx) > 5) {
        ds.moved = true;
        setIsDragging(true);
      }
      if (!ds.moved) return;

      const nextPan = clampPan(
        {
          x: ds.startPanX + dxPx * ds.scaleToVb,
          y: ds.startPanY + dyPx * ds.scaleToVb,
        },
        zoomRef.current,
      );
      setPan(nextPan);
    };

    const onUp = () => {
      const ds = dragStateRef.current;
      if (ds?.moved) {
        suppressClickRef.current = true;
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
      dragStateRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  // Gentle auto-focus when parent explicitly changes focusCenter (e.g., State filter / hub anchor)
  useEffect(() => {
    if (!focusCenter) return;
    const [px, py] = projection.project(focusCenter.lng, focusCenter.lat);
    const nextZoom = focusZoom && focusZoom > 5.0 ? clamp((focusZoom - 3.2) * 0.85, 1, 3.2) : 1;
    if (nextZoom <= 1.05) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    setZoom(nextZoom);
    setPan(
      clampPan(
        {
          x: (VB_WIDTH / 2 - px) * nextZoom,
          y: (VB_HEIGHT / 2 - py) * nextZoom,
        },
        nextZoom,
      ),
    );
  }, [focusCenter, focusZoom, projection]);

  const routePathD = useMemo(() => {
    if (routeLineCoordinates.length < 2) return '';
    return routeLineCoordinates
      .map((c, idx) => {
        const [x, y] = projection.project(c.lng, c.lat);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [routeLineCoordinates, projection]);

  const hoveredDest = useMemo(
    () => destinations.find((d) => d.slug === hoveredSlug) ?? null,
    [destinations, hoveredSlug],
  );

  function handleReset() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function handlePointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    if (zoomRef.current <= 1.001) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / VB_WIDTH, rect.height / VB_HEIGHT);
    dragStateRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: panRef.current.x,
      startPanY: panRef.current.y,
      scaleToVb: 1 / scale,
    };
  }

  function handleDoubleClick(e: React.MouseEvent<SVGSVGElement>) {
    const target = e.target as Element | null;
    if (target?.closest('[data-dest-marker="true"]')) return;
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    zoomAtPoint(zoomRef.current * 1.65, pt.x, pt.y);
  }

  function handleSelectPin(slug: string) {
    if (suppressClickRef.current) return;
    onSelectDestination?.(slug);
  }

  const invScale = 1 / zoom;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl bg-[#F0F2F5] ring-1 ring-black/[0.05] ${
        fillHeight ? 'flex h-full flex-col' : ''
      }`}
    >
      <div
        ref={wrapperRef}
        className={`relative w-full overflow-hidden select-none touch-none ${
          fillHeight ? `flex-1 min-h-[380px]` : heightClassName
        }`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB_WIDTH} ${VB_HEIGHT}`}
          role="img"
          aria-label="Safarnama official-boundary interactive SVG map of India"
          onPointerDown={handlePointerDown}
          onDoubleClick={handleDoubleClick}
          className={`h-full w-full ${
            zoom > 1.01 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
          }`}
        >
          <defs>
            <filter id="india-atlas-shadow" x="-8%" y="-8%" width="116%" height="116%">
              <feDropShadow
                dx="0"
                dy="6"
                stdDeviation="10"
                floodColor="#111110"
                floodOpacity="0.06"
              />
            </filter>
          </defs>

          <g
            transform={`translate(${pan.x + (VB_WIDTH * (1 - zoom)) / 2}, ${pan.y + (VB_HEIGHT * (1 - zoom)) / 2}) scale(${zoom})`}
            style={{
              transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Subtle graticule lines */}
            <g stroke="#E2E5EA" strokeWidth={0.75 * invScale} strokeDasharray="3 5" pointerEvents="none">
              {GRATICULE_LATS.map((lat) => {
                const [, y] = projection.project(INDIA_BBOX[0], lat);
                return <line key={`lat-${lat}`} x1={0} y1={y} x2={VB_WIDTH} y2={y} />;
              })}
              {GRATICULE_LNGS.map((lng) => {
                const [x] = projection.project(lng, INDIA_BBOX[1]);
                return <line key={`lng-${lng}`} x1={x} y1={0} x2={x} y2={VB_HEIGHT} />;
              })}
            </g>

            {/* Degree labels */}
            <g fill="#9CA3AF" fontSize={9 * invScale} fontFamily="var(--font-mono)" pointerEvents="none">
              {GRATICULE_LATS.map((lat) => {
                const [, y] = projection.project(INDIA_BBOX[0], lat);
                return (
                  <text key={`lbl-lat-${lat}`} x={12} y={y - 4 * invScale}>
                    {lat}°N
                  </text>
                );
              })}
              {GRATICULE_LNGS.map((lng) => {
                const [x] = projection.project(lng, INDIA_BBOX[1]);
                return (
                  <text key={`lbl-lng-${lng}`} x={x + 4 * invScale} y={VB_HEIGHT - 10}>
                    {lng}°E
                  </text>
                );
              })}
            </g>

            {/* All 36 official GoI-aligned Indian states & union territories */}
            <g filter="url(#india-atlas-shadow)">
              {statePaths.map(({ d, properties }) => {
                const isoCode = properties.code?.toUpperCase() || '';
                const isSelectedState = Boolean(selectedStateIso && isoCode === selectedStateIso);
                const hasDest = stateCodesWithDest.has(isoCode);
                const isHovered = hoveredStateName === properties.name;

                let fill = '#FFFFFF';
                if (isSelectedState) {
                  fill = '#FFF1EC';
                } else if (isHovered) {
                  fill = '#ECEEE9';
                } else if (hasDest) {
                  fill = '#FAFAF8';
                }

                return (
                  <path
                    key={isoCode || properties.name}
                    d={d}
                    fill={fill}
                    stroke={isSelectedState ? '#E5A894' : '#CBD1DA'}
                    strokeWidth={(isSelectedState ? 1.15 : 0.7) * invScale}
                    strokeLinejoin="round"
                    onMouseEnter={() => setHoveredStateName(properties.name)}
                    onMouseLeave={() => setHoveredStateName(null)}
                    className="transition-colors duration-150"
                  >
                    <title>{properties.name}</title>
                  </path>
                );
              })}
            </g>

            {/* Subtle sea labels */}
            <g
              fill="#9CA3AF"
              fontSize={9.5 * invScale}
              letterSpacing="0.2em"
              fontWeight="600"
              opacity="0.65"
              pointerEvents="none"
            >
              <text x={80} y={535}>
                ARABIAN SEA
              </text>
              <text x={392} y={525}>
                BAY OF BENGAL
              </text>
            </g>

            {/* Trip planner route polyline */}
            {routePathD ? (
              <path
                d={routePathD}
                fill="none"
                stroke="#111110"
                strokeWidth={2 * invScale}
                strokeDasharray={`${5 * invScale} ${4 * invScale}`}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.82}
                pointerEvents="none"
              />
            ) : null}

            {/* Nearby attractions */}
            {attractions.map((attr) => {
              const [x, y] = projection.project(attr.coordinates.lng, attr.coordinates.lat);
              return (
                <circle
                  key={`attr-${attr.slug}`}
                  cx={x}
                  cy={y}
                  r={2.5 * invScale}
                  fill="#1D4ED8"
                  fillOpacity={0.5}
                  pointerEvents="none"
                />
              );
            })}

            {/* Anchor hub marker + visual radius circle */}
            {anchorPoint
              ? (() => {
                  const [x, y] = projection.project(
                    anchorPoint.coordinates.lng,
                    anchorPoint.coordinates.lat,
                  );
                  let radiusPx = 0;
                  if (radiusCircleKm && radiusCircleKm > 0) {
                    const deltaLat = radiusCircleKm / 111.32;
                    const [, yEdge] = projection.project(
                      anchorPoint.coordinates.lng,
                      anchorPoint.coordinates.lat + deltaLat,
                    );
                    radiusPx = Math.abs(y - yEdge);
                  }
                  return (
                    <g pointerEvents="none">
                      {radiusPx > 0 ? (
                        <circle
                          cx={x}
                          cy={y}
                          r={radiusPx}
                          fill="#1D4ED8"
                          fillOpacity={0.07}
                          stroke="#1D4ED8"
                          strokeOpacity={0.45}
                          strokeWidth={1.3 * invScale}
                          strokeDasharray={`${5 * invScale} ${4 * invScale}`}
                        />
                      ) : null}
                      <circle cx={x} cy={y} r={14 * invScale} fill="#1D4ED8" fillOpacity={0.14} />
                      <circle
                        cx={x}
                        cy={y}
                        r={5.5 * invScale}
                        fill="#1D4ED8"
                        stroke="#FFFFFF"
                        strokeWidth={2 * invScale}
                      />
                    </g>
                  );
                })()
              : null}

            {/* Destination markers — render selected/hovered last so they stay on top */}
            {[...destinations]
              .sort((a, b) => {
                const aPri = a.slug === selectedDestinationSlug ? 3 : a.slug === hoveredSlug ? 2 : visitedSlugs?.has(a.slug) || wishlistSlugs?.has(a.slug) ? 1 : 0;
                const bPri = b.slug === selectedDestinationSlug ? 3 : b.slug === hoveredSlug ? 2 : visitedSlugs?.has(b.slug) || wishlistSlugs?.has(b.slug) ? 1 : 0;
                return aPri - bPri;
              })
              .map((dest) => {
                const [x, y] = projection.project(dest.coordinates.lng, dest.coordinates.lat);
                const isSelected = dest.slug === selectedDestinationSlug;
                const isHovered = dest.slug === hoveredSlug;
                const isVisited = Boolean(visitedSlugs?.has(dest.slug));
                const isSaved = Boolean(wishlistSlugs?.has(dest.slug));
                const active = isSelected || isHovered;
                const fill = isVisited
                  ? '#15803D'
                  : isSaved
                    ? '#C2410C'
                    : isSelected
                      ? '#1D4ED8'
                      : '#111110';
                const labelLeft = dest.coordinates.lng > 88;

                return (
                  <g
                    key={dest.slug}
                    data-dest-marker="true"
                    role="button"
                    tabIndex={0}
                    aria-label={`${dest.name} (${dest.stateNameEn})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectPin(dest.slug);
                    }}
                    onMouseEnter={() => {
                      setHoveredSlug(dest.slug);
                      setHoveredStateName(dest.stateNameEn);
                    }}
                    onMouseLeave={() => {
                      setHoveredSlug(null);
                      setHoveredStateName(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectPin(dest.slug);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {/* Generous invisible hit target for easy clicking in dense clusters */}
                    <circle cx={x} cy={y} r={10.5 * invScale} fill="transparent" />

                    {isSelected ? (
                      <circle
                        cx={x}
                        cy={y}
                        r={15 * invScale}
                        fill={fill}
                        fillOpacity={0.22}
                        pointerEvents="none"
                      />
                    ) : null}

                    <circle
                      cx={x}
                      cy={y}
                      r={(active ? 7 : isVisited || isSaved ? 5.6 : 4.6) * invScale}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth={(active ? 2.4 : 1.7) * invScale}
                    />

                    {(active || destinations.length <= 12 || zoom >= 3.2) && (
                      <text
                        x={labelLeft ? x - 10 * invScale : x + 10 * invScale}
                        y={y + 3.5 * invScale}
                        textAnchor={labelLeft ? 'end' : 'start'}
                        fontSize={(active ? 11.5 : 9.5) * invScale}
                        fontWeight={active ? '700' : '600'}
                        fill={isSelected ? fill : '#111110'}
                        stroke="#FFFFFF"
                        strokeWidth={3.2 * invScale}
                        paintOrder="stroke"
                        pointerEvents="none"
                      >
                        {dest.name}
                      </text>
                    )}
                  </g>
                );
              })}

            {/* Numbered route stop pins (Trip Planner) */}
            {routeStops.map((stop, idx) => {
              const [x, y] = projection.project(stop.coordinates.lng, stop.coordinates.lat);
              const labelLeft = stop.coordinates.lng > 88;
              return (
                <g key={`${stop.orderLabel}-${idx}`} pointerEvents="none">
                  <circle
                    cx={x}
                    cy={y}
                    r={10.5 * invScale}
                    fill="#111110"
                    stroke="#FFFFFF"
                    strokeWidth={2 * invScale}
                  />
                  <text
                    x={x}
                    y={y + 3.5 * invScale}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={9 * invScale}
                    fontWeight="700"
                  >
                    {stop.orderLabel}
                  </text>
                  <text
                    x={labelLeft ? x - 14 * invScale : x + 14 * invScale}
                    y={y + 3.5 * invScale}
                    textAnchor={labelLeft ? 'end' : 'start'}
                    fill="#111110"
                    fontSize={10 * invScale}
                    fontWeight="600"
                    stroke="#FFFFFF"
                    strokeWidth={3.2 * invScale}
                    paintOrder="stroke"
                  >
                    {stop.title}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Minimal floating zoom controls */}
        <div className="absolute right-4 top-4 flex flex-col items-center gap-1 rounded-full bg-white/92 p-1 shadow-[0_6px_20px_rgba(17,17,16,0.08)] backdrop-blur-md ring-1 ring-black/[0.06]">
          <button
            type="button"
            onClick={() => zoomAtPoint(zoomRef.current * 1.35)}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#111110] transition-colors hover:bg-[#F5F5F3] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[10px] font-semibold tabular-nums text-[#8A8984] leading-none py-0.5">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => zoomAtPoint(zoomRef.current / 1.35)}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#111110] transition-colors hover:bg-[#F5F5F3] cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          {zoom > 1.01 ? (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset map view"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#5E5D58] transition-colors hover:bg-[#F5F5F3] hover:text-[#111110] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {/* Floating hover pill */}
        {hoveredDest ? (
          <div className="pointer-events-none absolute left-4 top-4 rounded-2xl bg-white/95 px-4 py-2.5 shadow-[0_8px_24px_rgba(17,17,16,0.1)] backdrop-blur-md ring-1 ring-black/[0.06]">
            <p className="text-xs font-bold text-[#111110]">{hoveredDest.name}</p>
            <p className="text-[11px] text-[#5E5D58]">
              {hoveredDest.stateNameEn} ·{' '}
              <span className="capitalize">{hoveredDest.primaryCategorySlug}</span>
              {hoveredDest.bestSeasonLabel ? ` · ${hoveredDest.bestSeasonLabel}` : ''}
            </p>
          </div>
        ) : hoveredStateName ? (
          <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/95 px-3.5 py-1.5 shadow-[0_6px_18px_rgba(17,17,16,0.08)] backdrop-blur-md ring-1 ring-black/[0.06]">
            <p className="text-xs font-semibold text-[#111110]">{hoveredStateName}</p>
          </div>
        ) : null}

        {/* Quiet navigation hint pill */}
        <div className="pointer-events-none absolute bottom-3 left-4 rounded-full bg-white/80 px-3 py-1 text-[10px] font-medium text-[#5E5D58] backdrop-blur-md ring-1 ring-black/[0.05]">
          Scroll to zoom{zoom > 1.01 ? ' · Drag to pan' : ' · Double-click to inspect'}
        </div>
      </div>

      {/* Subtle footer bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] bg-white px-5 py-2.5 text-[11px] text-[#8A8984]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#111110]" />
            Unvisited
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#15803D] font-medium">
            <span className="h-2 w-2 rounded-full bg-[#15803D]" />
            Visited
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#C2410C] font-medium">
            <span className="h-2 w-2 rounded-full bg-[#C2410C]" />
            Want to Visit
          </span>
          {anchorPoint ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8]">
              <span className="h-2 w-2 rounded-full bg-[#1D4ED8]" />
              {anchorPoint.label}
              {radiusCircleKm ? ` (${radiusCircleKm} km)` : ''}
            </span>
          ) : null}
        </div>
        <span>{config.attributionText} · vardhan-maps (Official GoI Boundaries)</span>
      </div>
    </div>
  );
});
