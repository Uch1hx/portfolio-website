import React, { useLayoutEffect, useRef } from 'react';
import rough from 'roughjs';

export const INK = '#2a2a2e';
export const GRAPHITE = '#8b877e';
export const BLUE = '#3d6fb0';
export const YELLOW = '#e9c654';

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const pencil = (o = {}) => ({
  stroke: INK,
  strokeWidth: 1.3,
  roughness: 1.4,
  bowing: 1.2,
  seed: 7,
  ...o,
});

// Hides every stroke, then "draws" it in when the sketch scrolls into view.
function animateDraw(svg, delay) {
  if (reduceMotion()) return () => {};
  const paths = [...svg.querySelectorAll('path')];
  const texts = [...svg.querySelectorAll('text')];
  paths.forEach((p, i) => {
    const len = Math.ceil(p.getTotalLength()) + 2;
    p.style.strokeDasharray = `${len} ${len}`;
    p.style.strokeDashoffset = len;
    const dur = Math.min(1.8, 0.35 + len / 700);
    p.style.transition = `stroke-dashoffset ${dur}s cubic-bezier(.45,.05,.3,1) ${delay + i * 0.035}s`;
  });
  texts.forEach((t) => {
    t.style.opacity = 0;
    t.style.transition = `opacity .8s ease ${delay + paths.length * 0.035}s`;
  });
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      paths.forEach((p) => (p.style.strokeDashoffset = 0));
      texts.forEach((t) => (t.style.opacity = 1));
      io.disconnect();
    },
    { threshold: 0.25 }
  );
  io.observe(svg);
  return () => io.disconnect();
}

/** A fixed-size pencil drawing. `draw(rc, add)` adds rough.js shapes. */
export function Sketch({ viewBox, draw, className = '', delay = 0, label, style }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const svg = ref.current;
    svg.replaceChildren();
    const rc = rough.svg(svg);
    const add = (n) => svg.appendChild(n);
    draw(rc, add, svg);
    return animateDraw(svg, delay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      className={`sketch ${className}`}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

/** Wraps children in a hand-drawn box/circle that follows their size. */
export function Frame({ children, shape = 'rect', className = '', as: Tag = 'div', pad = 4, opts = {}, ...rest }) {
  const wrap = useRef(null);
  const svgRef = useRef(null);
  useLayoutEffect(() => {
    const el = wrap.current;
    const svg = svgRef.current;
    let first = true;
    let cleanup = () => {};
    const redraw = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w || !h) return;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.replaceChildren();
      const rc = rough.svg(svg);
      const o = pencil({ roughness: 1.1, seed: (w + h) % 97, ...opts });
      if (shape === 'ellipse') svg.appendChild(rc.ellipse(w / 2, h / 2, w - pad, h - pad, o));
      else if (shape === 'underline') svg.appendChild(rc.line(pad, h - 3, w - pad, h - 5, o));
      else svg.appendChild(rc.rectangle(pad, pad, w - pad * 2, h - pad * 2, o));
      if (first) {
        cleanup = animateDraw(svg, 0.1);
        first = false;
      }
    };
    redraw();
    let last = `${el.offsetWidth}x${el.offsetHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${el.offsetWidth}x${el.offsetHeight}`;
      if (now !== last) {
        last = now;
        redraw();
      }
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Tag ref={wrap} className={`frame frame-${shape} ${className}`} {...rest}>
      <svg ref={svgRef} className="frame-svg" aria-hidden="true" preserveAspectRatio="none" />
      {children}
    </Tag>
  );
}

/** SVG <text> in the handwritten font. */
export function hand(svg, x, y, str, { size = 22, fill = INK, rotate = 0, anchor = 'start' } = {}) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('x', x);
  t.setAttribute('y', y);
  t.setAttribute('font-family', 'Caveat, cursive');
  t.setAttribute('font-size', size);
  t.setAttribute('font-weight', 600);
  t.setAttribute('fill', fill);
  t.setAttribute('text-anchor', anchor);
  if (rotate) t.setAttribute('transform', `rotate(${rotate} ${x} ${y})`);
  t.textContent = str;
  svg.appendChild(t);
  return t;
}
