import { useEffect, useRef, useState } from "react";

// Prayer flags hung in swags (the string sags like a "C" between hooks).
// Hover over the flags (or tap them on a phone) and the wind picks up.
const COLORS = ["var(--flag-blue)", "#FFFFFF", "#E4382E", "#1FA561", "#F7C52B"];
const TOP = 3; // where the string is hooked up
const SAG = 16; // how far each swag hangs down in the middle
const FLAG_W = 20;
const FLAG_H = 24;
const HEIGHT = TOP + SAG + FLAG_H + 4;

const useWidth = () => {
  const read = () => document.documentElement.clientWidth || window.innerWidth;
  const [width, setWidth] = useState(read);
  useEffect(() => {
    let frame;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setWidth(read()));
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return width;
};

const Bunting = () => {
  const width = useWidth();
  const [windy, setWindy] = useState(false); // wind strength (eases in and out)
  const [moving, setMoving] = useState(false); // flags are animating
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const blow = () => {
    clearTimeout(timer.current);
    setMoving(true);
    setWindy(true);
  };
  const calm = () => {
    clearTimeout(timer.current);
    setWindy(false);
    // keep animating while the wind dies down, then stop (saves battery)
    timer.current = setTimeout(() => setMoving(false), 1200);
  };
  const tap = () => {
    blow();
    timer.current = setTimeout(calm, 2500);
  };

  const swags = width >= 1000 ? 4 : 3;
  const span = width / swags;
  const sagAt = (u) => TOP + SAG * 4 * u * (1 - u); // parabola, deepest at u = 0.5

  let string = `M0 ${TOP}`;
  const flags = [];
  for (let s = 0; s < swags; s++) {
    string += ` Q${(s + 0.5) * span} ${TOP + 2 * SAG} ${(s + 1) * span} ${TOP}`;
    const count = Math.max(3, Math.round(span / 40));
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const x = s * span + u * span;
      const du = FLAG_W / 2 / span;
      const y = sagAt(u);
      flags.push({
        key: `${s}-${i}`,
        x,
        y,
        d: `M${x - FLAG_W / 2} ${sagAt(u - du)}L${x + FLAG_W / 2} ${sagAt(u + du)}L${x} ${y + FLAG_H}Z`,
        color: COLORS[(flags.length + s) % COLORS.length],
        seconds: 1.3 + ((flags.length * 7) % 5) * 0.12,
        delay: -(x / width) * 1.8,
      });
    }
  }

  return (
    <div
      className={`bunting${moving ? " moving" : ""}${windy ? " windy" : ""}`}
      aria-hidden="true"
    >
      <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`}>
        <g onPointerEnter={blow} onPointerLeave={calm} onClick={tap}>
          {/* wide invisible stroke so the wind also catches the string itself */}
          <path className="string-hit" d={string} />
          <path className="string" d={string} />
          {flags.map((f) => (
            <path
              key={f.key}
              className="flag"
              d={f.d}
              fill={f.color}
              style={{
                transformOrigin: `${f.x}px ${f.y}px`,
                animationDuration: `${f.seconds}s`,
                animationDelay: `${f.delay}s`,
              }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
};
export default Bunting;
