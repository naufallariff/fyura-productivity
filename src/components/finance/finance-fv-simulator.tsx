"use client";

import { useMemo, useState } from "react";
import { formatIdrCompact, formatIdrFull } from "./finance-bento-charts";

function computeFutureValue(
  principal: number,
  monthlyDca: number,
  annualPct: number,
  years: number,
) {
  const r = annualPct / 100 / 12;
  const n = Math.max(1, years) * 12;
  if (Math.abs(r) < 1e-7) return principal + monthlyDca * n;
  const factor = Math.pow(1 + r, n);
  return principal * factor + monthlyDca * ((factor - 1) / r);
}

export function FinanceFvSimulator({
  marketValue,
  costBasis,
}: {
  marketValue: number;
  costBasis: number;
}) {
  const [principal, setPrincipal] = useState(() => Math.max(0, Math.round(marketValue)));
  const [monthlyDca, setMonthlyDca] = useState(750_000);
  const [annualReturn, setAnnualReturn] = useState(11);
  const [horizonYears, setHorizonYears] = useState(5);

  const series = useMemo(() => {
    const points: { year: number; fv: number; invested: number }[] = [];
    for (let y = 0; y <= horizonYears; y += 1) {
      const invested = principal + monthlyDca * y * 12;
      const fv = y === 0 ? principal : computeFutureValue(principal, monthlyDca, annualReturn, y);
      points.push({ year: y, fv, invested });
    }
    return points;
  }, [principal, monthlyDca, annualReturn, horizonYears]);

  const finalPoint = series[series.length - 1] ?? { fv: principal, invested: principal };
  const compoundGain = finalPoint.fv - finalPoint.invested;
  const maxVal = Math.max(1, ...series.map((p) => Math.max(p.fv, p.invested)));

  const width = 560;
  const height = 220;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 24;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const toX = (year: number) => padL + (year / Math.max(1, horizonYears)) * innerW;
  const toY = (val: number) => padT + innerH - (Math.max(0, val) / maxVal) * innerH;

  const fvPath = series
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.year).toFixed(1)},${toY(p.fv).toFixed(1)}`)
    .join(" ");
  const fvAreaPath = `${fvPath} L${toX(horizonYears).toFixed(1)},${(padT + innerH).toFixed(1)} L${toX(0).toFixed(1)},${(padT + innerH).toFixed(1)} Z`;
  const invPath = series
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.year).toFixed(1)},${toY(p.invested).toFixed(1)}`)
    .join(" ");

  const presets = [
    { label: "RDPU 6% (5y)", p: Math.round(marketValue), dca: 500_000, rate: 6, years: 5 },
    { label: "Balanced 11% (5y)", p: Math.round(marketValue), dca: 750_000, rate: 11, years: 5 },
    { label: "Cost Basis + DCA 16%", p: Math.round(costBasis), dca: 1_000_000, rate: 16, years: 5 },
    { label: "Stress -5% (3y)", p: Math.round(marketValue), dca: 250_000, rate: -5, years: 3 },
  ];

  return (
    <div className="fin-card fin-fv-card">
      <div className="fin-fv-head">
        <h3>Growth Simulator</h3>

        <div className="fin-fv-presets" role="group" aria-label="Return scenario presets">
          {presets.map((preset) => {
            const active = annualReturn === preset.rate && horizonYears === preset.years;
            return (
              <button
                key={preset.label}
                type="button"
                className={active ? "is-active" : ""}
                onClick={() => {
                  setPrincipal(preset.p);
                  setMonthlyDca(preset.dca);
                  setAnnualReturn(preset.rate);
                  setHorizonYears(preset.years);
                }}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="fin-fv-grid">
        <div className="fin-fv-controls">
          <div className="fin-slider-box">
            <div className="fin-slider-head">
              <label htmlFor="fv-principal-num">Starting Amount</label>
              <div className="fin-num-input-wrap">
                <span>Rp</span>
                <input
                  id="fv-principal-num"
                  type="number"
                  min={0}
                  step={100_000}
                  className="fin-num-input fin-num"
                  value={principal}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setPrincipal(Number.isFinite(next) ? Math.max(0, next) : 0);
                  }}
                />
              </div>
            </div>
            <input
              id="fv-principal"
              aria-label="Starting Amount slider"
              className="fyura-slider"
              type="range"
              min={0}
              max={Math.max(30_000_000, Math.round(marketValue * 2), principal)}
              step={100_000}
              value={principal}
              onChange={(e) => setPrincipal(Number(e.target.value))}
            />
            <div className="fin-slider-quick">
              <button type="button" onClick={() => setPrincipal(Math.round(marketValue))}>
                Current ({formatIdrCompact(marketValue)})
              </button>
              <button type="button" onClick={() => setPrincipal(Math.round(costBasis))}>
                Invested ({formatIdrCompact(costBasis)})
              </button>
            </div>
          </div>

          <div className="fin-slider-box">
            <div className="fin-slider-head">
              <label htmlFor="fv-dca-num">Monthly Deposit</label>
              <div className="fin-num-input-wrap">
                <span>Rp</span>
                <input
                  id="fv-dca-num"
                  type="number"
                  min={0}
                  step={50_000}
                  className="fin-num-input fin-lime fin-num"
                  value={monthlyDca}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setMonthlyDca(Number.isFinite(next) ? Math.max(0, next) : 0);
                  }}
                />
              </div>
            </div>
            <input
              id="fv-dca"
              aria-label="Monthly Deposit slider"
              className="fyura-slider"
              type="range"
              min={0}
              max={Math.max(5_000_000, monthlyDca)}
              step={50_000}
              value={monthlyDca}
              onChange={(e) => setMonthlyDca(Number(e.target.value))}
            />
          </div>

          <div className="fin-fv-pair">
            <div className="fin-slider-box">
              <div className="fin-slider-head">
                <label htmlFor="fv-rate-num">Yearly Return</label>
                <div className="fin-num-input-wrap is-short">
                  <input
                    id="fv-rate-num"
                    type="number"
                    step={0.5}
                    className="fin-num-input fin-aqua fin-num"
                    value={annualReturn}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setAnnualReturn(Number.isFinite(next) ? next : 0);
                    }}
                  />
                  <span>%</span>
                </div>
              </div>
              <input
                id="fv-rate"
                aria-label="Yearly Return slider"
                className="fyura-slider"
                type="range"
                min={Math.min(-10, annualReturn)}
                max={Math.max(25, annualReturn)}
                step={0.5}
                value={annualReturn}
                onChange={(e) => setAnnualReturn(Number(e.target.value))}
              />
            </div>

            <div className="fin-slider-box">
              <div className="fin-slider-head">
                <label htmlFor="fv-horizon-num">Duration</label>
                <div className="fin-num-input-wrap is-short">
                  <input
                    id="fv-horizon-num"
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    className="fin-num-input fin-num"
                    value={horizonYears}
                    onChange={(e) => {
                      const next = Math.round(Number(e.target.value));
                      setHorizonYears(Number.isFinite(next) ? Math.max(1, Math.min(50, next)) : 1);
                    }}
                  />
                  <span>yrs</span>
                </div>
              </div>
              <input
                id="fv-horizon"
                aria-label="Duration slider"
                className="fyura-slider"
                type="range"
                min={1}
                max={Math.max(20, horizonYears)}
                step={1}
                value={horizonYears}
                onChange={(e) => setHorizonYears(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="fin-fv-output">
            <span className="fin-fv-output-label">Projected Total</span>
            <strong>{formatIdrFull(finalPoint.fv)}</strong>
            <div className="fin-fv-output-meta">
              <span>
                Deposited: <strong>{formatIdrFull(finalPoint.invested)}</strong>
              </span>
              <span>
                Growth:{" "}
                <strong className={compoundGain >= 0 ? "fin-lime" : "fin-rose"}>
                  {compoundGain >= 0 ? "+" : ""}
                  {formatIdrFull(compoundGain)}
                </strong>
              </span>
            </div>
          </div>
        </div>

        <div className="fin-fv-chart-col">
          <div className="fin-fv-legend">
            <span>
              <i className="is-fv" /> Projected Total
            </span>
            <span>
              <i className="is-inv" /> Total Deposited
            </span>
          </div>
          <svg
            className="fin-fv-svg"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Projected growth curve"
          >
            <defs>
              <linearGradient id="fvAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--lime)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--lime)" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((ratio) => {
              const y = toY(maxVal * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="var(--rim)"
                    strokeDasharray="3 3"
                  />
                  <text x={padL - 8} y={y + 3} textAnchor="end" fill="var(--muted)" fontSize="10">
                    {formatIdrCompact(maxVal * ratio)}
                  </text>
                </g>
              );
            })}
            <path d={fvAreaPath} fill="url(#fvAreaGrad)" />
            <path
              d={invPath}
              fill="none"
              stroke="var(--aqua)"
              strokeWidth="2.2"
              strokeDasharray="4 4"
            />
            <path
              d={fvPath}
              fill="none"
              stroke="var(--lime)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {series.map((p) => (
              <g key={p.year}>
                <circle cx={toX(p.year)} cy={toY(p.fv)} r="3.5" fill="var(--lime)" />
                <text
                  x={toX(p.year)}
                  y={height - 4}
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontSize="10"
                >
                  {p.year === 0 ? "Now" : `Yr ${p.year}`}
                </text>
              </g>
            ))}
          </svg>

          <div className="fin-fv-milestones">
            {[1, 3, 5, 10].map((yr) => (
              <div key={yr} className="fin-fv-milestone">
                <small>Year {yr}</small>
                <strong>
                  {formatIdrCompact(computeFutureValue(principal, monthlyDca, annualReturn, yr))}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
