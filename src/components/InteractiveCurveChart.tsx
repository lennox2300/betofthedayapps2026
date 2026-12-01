import React, { useMemo, useRef, useState } from 'react';

export interface CurveDataPoint {
  val: number;
  dateLabel: string;
  profitDelta?: number;
  onClick?: () => void;
  isActive?: boolean;
}

interface InteractiveCurveChartProps {
  title: string;
  subtitle?: string;
  points: CurveDataPoint[];
  accentColor: string;
  gradientId: string;
  heightClassName?: string;
  emptyDefaultValue?: number;
}

function formatAxisEuro(val: number): string {
  return `${Math.round(val).toLocaleString('fr-FR')} €`;
}

function formatExactEuro(val: number): string {
  return `${val.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

export const InteractiveCurveChart: React.FC<InteractiveCurveChartProps> = ({
  title,
  subtitle,
  points,
  accentColor,
  gradientId,
  heightClassName = 'h-44 sm:h-52',
  emptyDefaultValue = 8000,
}) => {
  const plotRef = useRef<HTMLDivElement | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const safePoints = useMemo<CurveDataPoint[]>(() => {
    if (points.length > 0) return points;
    return [{ val: emptyDefaultValue, dateLabel: 'Départ', profitDelta: 0 }];
  }, [points, emptyDefaultValue]);

  const {
    plottedPoints,
    upperLineVal,
    lowerLineVal,
    svgPathD,
    svgAreaD,
    dateMarkers,
  } = useMemo(() => {
    const vals = safePoints.map((p) => p.val);
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const rawSpan = rawMax - rawMin;

    // Give generous breathing room above and below (especially when dipping below start or negative)
    const pad =
      rawSpan > 0
        ? Math.max(rawSpan * 0.24, 15)
        : Math.max(Math.abs(rawMax) * 0.05, 100);

    const yMin = rawMin - pad;
    const yMax = rawMax + pad;
    const totalRange = yMax - yMin || 1;

    // 2 dashed reference lines at 22% (top) and 78% (bottom)
    const upperVal = yMax - 0.22 * totalRange;
    const lowerVal = yMax - 0.78 * totalRange;

    const count = safePoints.length;
    const mapped = safePoints.map((pt, idx) => {
      const xPct = count === 1 ? 50 : 3 + (idx / (count - 1)) * 94;
      const yPct = Math.min(92, Math.max(8, ((yMax - pt.val) / totalRange) * 100));
      return {
        ...pt,
        idx,
        xPct,
        yPct,
        svgX: (xPct / 100) * 1000,
        svgY: (yPct / 100) * 400,
      };
    });

    const pathD =
      mapped.length === 1
        ? `M 30,${mapped[0].svgY.toFixed(1)} L 970,${mapped[0].svgY.toFixed(1)}`
        : mapped.reduce((acc, pt, i) => {
            return i === 0
              ? `M ${pt.svgX.toFixed(1)},${pt.svgY.toFixed(1)}`
              : `${acc} L ${pt.svgX.toFixed(1)},${pt.svgY.toFixed(1)}`;
          }, '');

    const areaD =
      mapped.length === 1
        ? `M 30,${mapped[0].svgY.toFixed(1)} L 970,${mapped[0].svgY.toFixed(1)} L 970,400 L 30,400 Z`
        : mapped.length > 1
        ? `${pathD} L ${mapped[mapped.length - 1].svgX.toFixed(1)},400 L ${mapped[0].svgX.toFixed(1)},400 Z`
        : '';

    const markers: Array<{ label: string; align: 'left' | 'center' | 'right' }> = [];
    if (mapped.length === 1) {
      markers.push({ label: mapped[0].dateLabel || 'Départ', align: 'center' });
    } else if (mapped.length === 2) {
      markers.push({ label: mapped[0].dateLabel || 'Départ', align: 'left' });
      markers.push({ label: mapped[1].dateLabel || 'Fin', align: 'right' });
    } else {
      const midIdx = Math.floor((mapped.length - 1) / 2);
      markers.push({ label: mapped[0].dateLabel || 'Départ', align: 'left' });
      markers.push({ label: mapped[midIdx].dateLabel || '', align: 'center' });
      markers.push({
        label: mapped[mapped.length - 1].dateLabel || 'Fin',
        align: 'right',
      });
    }

    return {
      plottedPoints: mapped,
      upperLineVal: upperVal,
      lowerLineVal: lowerVal,
      svgPathD: pathD,
      svgAreaD: areaD,
      dateMarkers: markers,
    };
  }, [safePoints]);

  const activePointFromProps = plottedPoints.find((p) => p.isActive);
  const hoveredPoint = hoveredIdx !== null ? plottedPoints[hoveredIdx] : null;
  const fallbackPoint =
    activePointFromProps || plottedPoints[plottedPoints.length - 1];

  const handlePointerMove = (clientX: number) => {
    if (!plotRef.current || plottedPoints.length === 0) return;
    const rect = plotRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relPct = ((clientX - rect.left) / rect.width) * 100;
    let closestIdx = 0;
    let minDiff = Infinity;
    for (const pt of plottedPoints) {
      const diff = Math.abs(pt.xPct - relPct);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = pt.idx;
      }
    }
    setHoveredIdx(closestIdx);
  };

  return (
    <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-3">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 min-h-[26px] mb-2.5 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-bold text-[#878d97] uppercase tracking-wider truncate">
            {title}
          </span>
          {subtitle && (
            <span className="hidden sm:inline-block text-[9.5px] mono px-2 py-0.5 rounded-full bg-[#1d1d21] text-[#878d97] border border-[#313137] font-semibold whitespace-nowrap">
              {subtitle}
            </span>
          )}
        </div>

        {/* Quiet resting summary when mouse is outside the plot */}
        {!hoveredPoint && fallbackPoint && (
          <div className="mono text-[10.5px] sm:text-[11px] font-bold text-[#c3ccdb] bg-[#151518] px-2 py-0.5 rounded border border-[#27272c] whitespace-nowrap leading-none h-6 flex items-center tabular-nums shrink-0">
            {fallbackPoint.dateLabel} :{' '}
            <span className="text-white ml-1">{formatExactEuro(fallbackPoint.val)}</span>
          </div>
        )}
      </div>

      {/* Main chart grid: Left Y-axis amounts + Plot canvas */}
      <div className="flex items-stretch gap-2">
        {/* Left Y-axis column aligned with the 2 dashed lines (22% and 78%) */}
        <div className={`relative w-[56px] sm:w-[66px] shrink-0 ${heightClassName} select-none`}>
          <span
            style={{ top: '22%' }}
            className="absolute right-0 -translate-y-1/2 mono text-[10px] sm:text-[10.5px] font-bold text-[#9aa7bd] tabular-nums whitespace-nowrap"
          >
            {formatAxisEuro(upperLineVal)}
          </span>
          <span
            style={{ top: '78%' }}
            className="absolute right-0 -translate-y-1/2 mono text-[10px] sm:text-[10.5px] font-bold text-[#9aa7bd] tabular-nums whitespace-nowrap"
          >
            {formatAxisEuro(lowerLineVal)}
          </span>
        </div>

        {/* Plot canvas */}
        <div
          ref={plotRef}
          className={`relative flex-1 min-w-0 ${heightClassName} select-none cursor-crosshair`}
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onMouseLeave={() => setHoveredIdx(null)}
          onTouchStart={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
        >
          {/* Only 2 dashed horizontal lines matching the 2 side amount markers */}
          <div
            style={{ top: '22%' }}
            className="absolute inset-x-0 border-t border-dashed border-[#313137] pointer-events-none"
          />
          <div
            style={{ top: '78%' }}
            className="absolute inset-x-0 border-t border-dashed border-[#313137] pointer-events-none"
          />

          {/* Stretched curve & gradient area only (dots stay crisp HTML circles) */}
          <svg
            viewBox="0 0 1000 400"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {svgAreaD && <path d={svgAreaD} fill={`url(#${gradientId})`} />}
            {svgPathD && (
              <path
                d={svgPathD}
                fill="none"
                stroke={accentColor}
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Vertical guide line accompanying the hovered/selected point */}
          {hoveredPoint && (
            <div
              style={{ left: `${hoveredPoint.xPct}%`, borderColor: `${accentColor}88` }}
              className="absolute top-0 bottom-0 border-l border-dashed pointer-events-none"
            />
          )}

          {/* Active point vertical indicator when no hover (for timeline selection) */}
          {!hoveredPoint && activePointFromProps && (
            <div
              style={{
                left: `${activePointFromProps.xPct}%`,
                top: `${activePointFromProps.yPct}%`,
                borderColor: `${accentColor}77`,
              }}
              className="absolute bottom-0 border-l border-dashed pointer-events-none"
            />
          )}

          {/* Crisp circular data points */}
          {plottedPoints.map((pt) => {
            const isHovered = hoveredIdx === pt.idx;
            const isActive = Boolean(pt.isActive);
            return (
              <button
                key={pt.idx}
                type="button"
                aria-label={`${pt.dateLabel} : ${formatExactEuro(pt.val)}`}
                onClick={() => {
                  setHoveredIdx(pt.idx);
                  pt.onClick?.();
                }}
                style={{
                  left: `${pt.xPct}%`,
                  top: `${pt.yPct}%`,
                  backgroundColor: isHovered ? '#ffffff' : accentColor,
                  borderColor: '#09090b',
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-transform cursor-pointer ${
                  isHovered || isActive ? 'w-3 h-3 scale-110 z-10' : 'w-2 h-2'
                }`}
              />
            );
          })}

          {/* Floating tooltip indicator that accompanies the mouse along the curve */}
          {hoveredPoint && (() => {
            const placeRightEdge = hoveredPoint.xPct > 76;
            const placeLeftEdge = hoveredPoint.xPct < 24;
            const placeBelow = hoveredPoint.yPct < 28;
            const delta = hoveredPoint.profitDelta;

            return (
              <div
                style={{
                  left: `${hoveredPoint.xPct}%`,
                  top: `${hoveredPoint.yPct}%`,
                  borderColor: accentColor,
                  transform: `translate(${
                    placeLeftEdge ? '0%' : placeRightEdge ? '-100%' : '-50%'
                  }, ${placeBelow ? '14px' : 'calc(-100% - 14px)'})`,
                }}
                className="absolute z-20 pointer-events-none rounded-lg bg-[#151518]/95 backdrop-blur-sm border px-2.5 py-1 shadow-lg whitespace-nowrap mono text-[10.5px] sm:text-[11px] font-bold tabular-nums"
              >
                <span className="text-[#9aa7bd]">{hoveredPoint.dateLabel} · </span>
                <span style={{ color: accentColor }} className="font-black">
                  {formatExactEuro(hoveredPoint.val)}
                </span>
                {typeof delta === 'number' && delta !== 0 && (
                  <span
                    className={`ml-1.5 ${
                      delta > 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    ({delta > 0 ? '+' : ''}
                    {delta.toFixed(0)}€)
                  </span>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Bottom X-axis date markers */}
      <div className="flex items-center gap-2 mt-2">
        <div className="w-[56px] sm:w-[66px] shrink-0" />
        <div className="flex-1 min-w-0 flex items-center justify-between gap-2 mono text-[10px] sm:text-[10.5px] font-bold text-[#878d97] tabular-nums">
          {dateMarkers.length === 1 ? (
            <span className="w-full text-center truncate">{dateMarkers[0].label}</span>
          ) : (
            dateMarkers.map((dm, i) => (
              <span
                key={i}
                className={`truncate ${
                  dm.align === 'left'
                    ? 'text-left'
                    : dm.align === 'right'
                    ? 'text-right'
                    : 'text-center'
                }`}
              >
                {dm.label}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
