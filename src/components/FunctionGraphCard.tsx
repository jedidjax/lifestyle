import React, { useId, useMemo } from 'react';

export interface GraphCurveSpec {
  label?: string;
  expression: string;
  color?: string;
}

export interface GraphSpec {
  title?: string;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  curves: GraphCurveSpec[];
}

// Strict zero-eval recursive-descent mathematical expression evaluator
function evaluateMathExpression(rawExpr: string, xVal: number): number | null {
  if (!rawExpr || rawExpr.length > 160) return null;

  // Normalize implicit multiplication and French/common notations
  const normalized = rawExpr
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/,/g, '.')
    .replace(/\s+/g, '')
    .replace(/(\d)(x|\()/gi, '$1*$2')
    .replace(/(x|\))(\d|\()/gi, '$1*$2')
    .replace(/(\))([a-z])/gi, '$1*$2');

  let pos = 0;

  const peek = () => normalized[pos] || '';
  const consume = () => normalized[pos++];

  const parseExpression = (): number => {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  };

  const parseTerm = (): number => {
    let value = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const rhs = parsePower();
      value = op === '*' ? value * rhs : value / rhs;
    }
    return value;
  };

  const parsePower = (): number => {
    let base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    const ch = peek();
    if (ch === '(') {
      consume();
      const inner = parseExpression();
      if (consume() !== ')') throw new Error('UNCLOSED_PAREN');
      return inner;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      while ((peek() >= '0' && peek() <= '9') || peek() === '.') {
        numStr += consume();
      }
      const num = Number(numStr);
      if (!Number.isFinite(num)) throw new Error('INVALID_NUM');
      return num;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (/[a-zA-Z]/.test(peek())) {
        ident += consume();
      }
      const lower = ident.toLowerCase();
      if (lower === 'x') return xVal;
      if (lower === 'pi') return Math.PI;
      if (lower === 'e') return Math.E;

      if (peek() !== '(') throw new Error('UNKNOWN_IDENT');
      consume(); // '('
      const arg = parseExpression();
      if (consume() !== ')') throw new Error('UNCLOSED_FN');

      switch (lower) {
        case 'sin':
          return Math.sin(arg);
        case 'cos':
          return Math.cos(arg);
        case 'tan':
          return Math.tan(arg);
        case 'sqrt':
          return Math.sqrt(arg);
        case 'abs':
          return Math.abs(arg);
        case 'exp':
          return Math.exp(arg);
        case 'ln':
        case 'log':
          return Math.log(arg);
        default:
          throw new Error('UNSUPPORTED_FN');
      }
    }

    throw new Error('UNEXPECTED_CHAR');
  };

  try {
    const res = parseExpression();
    if (pos !== normalized.length || !Number.isFinite(res)) {
      return null;
    }
    return res;
  } catch {
    return null;
  }
}

const DEFAULT_COLORS = ['#159957', '#0284C7', '#D97706', '#7C3AED'];

export const FunctionGraphCard: React.FC<{ spec: GraphSpec }> = ({ spec }) => {
  const clipId = useId();
  const width = 340;
  const height = 220;
  const pad = 28;

  const xMin = Number.isFinite(Number(spec.xMin)) ? Number(spec.xMin) : -5;
  const xMax = Number.isFinite(Number(spec.xMax)) && Number(spec.xMax) > xMin ? Number(spec.xMax) : xMin + 10;
  const yMin = Number.isFinite(Number(spec.yMin)) ? Number(spec.yMin) : -5;
  const yMax = Number.isFinite(Number(spec.yMax)) && Number(spec.yMax) > yMin ? Number(spec.yMax) : yMin + 10;

  const toSvgX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * (width - pad * 2);
  const toSvgY = (y: number) => height - pad - ((y - yMin) / (yMax - yMin)) * (height - pad * 2);

  const paths = useMemo(() => {
    const steps = 140;
    return (spec.curves || []).slice(0, 4).map((curve, idx) => {
      let d = '';
      let penDown = false;
      for (let i = 0; i <= steps; i++) {
        const x = xMin + (i / steps) * (xMax - xMin);
        const y = evaluateMathExpression(curve.expression, x);
        if (y === null || y < yMin - (yMax - yMin) || y > yMax + (yMax - yMin)) {
          penDown = false;
          continue;
        }
        const sx = toSvgX(x);
        const sy = toSvgY(y);
        d += `${penDown ? 'L' : 'M'}${sx.toFixed(1)},${sy.toFixed(1)} `;
        penDown = true;
      }
      return {
        label: curve.label || curve.expression,
        color: curve.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        d: d.trim(),
      };
    });
  }, [spec, xMin, xMax, yMin, yMax]);

  const xAxisY = yMin <= 0 && yMax >= 0 ? toSvgY(0) : null;
  const yAxisX = xMin <= 0 && xMax >= 0 ? toSvgX(0) : null;

  const xTicks = useMemo(() => {
    const step = Math.max(1, Math.round((xMax - xMin) / 6));
    const arr: number[] = [];
    for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x += step) {
      arr.push(x);
    }
    return arr;
  }, [xMin, xMax]);

  const yTicks = useMemo(() => {
    const step = Math.max(1, Math.round((yMax - yMin) / 5));
    const arr: number[] = [];
    for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y += step) {
      arr.push(y);
    }
    return arr;
  }, [yMin, yMax]);

  return (
    <div className="my-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs">
      {spec.title && (
        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-2">
          {spec.title}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto rounded-lg bg-slate-50/70 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800"
        role="img"
        aria-label={spec.title || 'Courbe mathématique'}
      >
        {/* Grid lines */}
        {xTicks.map((x) => (
          <line
            key={`gx-${x}`}
            x1={toSvgX(x)}
            y1={pad}
            x2={toSvgX(x)}
            y2={height - pad}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="0.75"
          />
        ))}
        {yTicks.map((y) => (
          <line
            key={`gy-${y}`}
            x1={pad}
            y1={toSvgY(y)}
            x2={width - pad}
            y2={toSvgY(y)}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="0.75"
          />
        ))}

        {/* Axes */}
        {xAxisY !== null && (
          <line
            x1={pad}
            y1={xAxisY}
            x2={width - pad}
            y2={xAxisY}
            stroke="currentColor"
            className="text-slate-500 dark:text-slate-400"
            strokeWidth="1.2"
          />
        )}
        {yAxisX !== null && (
          <line
            x1={yAxisX}
            y1={pad}
            x2={yAxisX}
            y2={height - pad}
            stroke="currentColor"
            className="text-slate-500 dark:text-slate-400"
            strokeWidth="1.2"
          />
        )}

        {/* Tick labels */}
        {xTicks.map((x) => (
          <text
            key={`tx-${x}`}
            x={toSvgX(x)}
            y={xAxisY !== null ? Math.min(height - 8, xAxisY + 13) : height - 8}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono tabular-nums"
          >
            {x}
          </text>
        ))}
        {yTicks
          .filter((y) => y !== 0 || xAxisY === null)
          .map((y) => (
            <text
              key={`ty-${y}`}
              x={yAxisX !== null ? Math.max(12, yAxisX - 6) : 16}
              y={toSvgY(y) + 3}
              textAnchor="end"
              className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono tabular-nums"
            >
              {y}
            </text>
          ))}

        {/* Curves */}
        <clipPath id={clipId}>
          <rect x={pad} y={pad} width={width - pad * 2} height={height - pad * 2} />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          {paths.map((p, i) =>
            p.d ? (
              <path
                key={i}
                d={p.d}
                fill="none"
                stroke={p.color}
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null
          )}
        </g>
      </svg>

      {paths.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-300">
          {paths.map((p, i) => (
            <div key={i} className="inline-flex items-center gap-1.5 font-mono">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: p.color }}
                aria-hidden="true"
              />
              <span>{p.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
