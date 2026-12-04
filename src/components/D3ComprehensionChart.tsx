import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { PedagogicalSession } from '../types';

interface D3ComprehensionChartProps {
  sessions: PedagogicalSession[];
}

export const D3ComprehensionChart: React.FC<D3ComprehensionChartProps> = ({ sessions }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const sorted = [...sessions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    if (sorted.length === 0) return;

    const width = 620;
    const height = 240;
    const margin = { top: 20, right: 24, bottom: 36, left: 42 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3
      .scalePoint<number>()
      .domain(sorted.map((_, idx) => idx))
      .range([0, innerWidth])
      .padding(0.2);

    const y = d3.scaleLinear().domain([0, 100]).range([innerHeight, 0]);

    // Horizontal grid lines
    g.append('g')
      .attr('class', 'grid')
      .selectAll('line')
      .data([20, 40, 60, 80, 100])
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => y(d))
      .attr('y2', (d) => y(d))
      .attr('stroke', '#e2e8f0')
      .attr('stroke-dasharray', '3,3');

    // Area gradient
    const defs = svg.append('defs');
    const grad = defs
      .append('linearGradient')
      .attr('id', 'd3ScoreGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    grad.append('stop').attr('offset', '0%').attr('stop-color', '#159957').attr('stop-opacity', 0.28);
    grad.append('stop').attr('offset', '100%').attr('stop-color', '#159957').attr('stop-opacity', 0.02);

    const area = d3
      .area<PedagogicalSession>()
      .x((_, i) => x(i) ?? 0)
      .y0(innerHeight)
      .y1((d) => y(d.rating.calculatedScore))
      .curve(d3.curveMonotoneX);

    const line = d3
      .line<PedagogicalSession>()
      .x((_, i) => x(i) ?? 0)
      .y((d) => y(d.rating.calculatedScore))
      .curve(d3.curveMonotoneX);

    g.append('path').datum(sorted).attr('fill', 'url(#d3ScoreGrad)').attr('d', area);

    g.append('path')
      .datum(sorted)
      .attr('fill', 'none')
      .attr('stroke', '#159957')
      .attr('stroke-width', 2.8)
      .attr('d', line);

    g.selectAll('circle.point')
      .data(sorted)
      .join('circle')
      .attr('class', 'point')
      .attr('cx', (_, i) => x(i) ?? 0)
      .attr('cy', (d) => y(d.rating.calculatedScore))
      .attr('r', 4.5)
      .attr('fill', '#ffffff')
      .attr('stroke', '#159957')
      .attr('stroke-width', 2.5);

    // X Axis
    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(
        d3
          .axisBottom(x)
          .tickFormat((idx) => {
            const s = sorted[Number(idx)];
            return s ? s.date.slice(5) : '';
          })
      )
      .selectAll('text')
      .attr('fill', '#64748b')
      .style('font-size', '10px');

    // Y Axis
    g.append('g')
      .call(d3.axisLeft(y).ticks(5))
      .selectAll('text')
      .attr('fill', '#64748b')
      .style('font-size', '10px');
  }, [sessions]);

  if (sessions.length === 0) {
    return (
      <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
        Enregistrez au moins une séance pour visualiser l'évolution des cotations (D3.js).
      </div>
    );
  }

  return <svg ref={svgRef} className="w-full h-auto max-h-[260px]" />;
};
