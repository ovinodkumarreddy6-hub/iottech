import type { CircuitNode, ProjectBlueprint } from '../data/blueprints';

interface Props {
  blueprint: ProjectBlueprint;
}

const WIRE_COLORS = {
  vcc: '#EF4444',
  gnd: '#64748B',
  signal: '#06B6D4',
  i2c: '#F59E0B',
  pwm: '#3B82F6',
} as const;

const ROLE_STYLES: Record<CircuitNode['role'], { fill: string; stroke: string; accent: string }> = {
  board: { fill: '#0B152B', stroke: '#06B6D4', accent: '#06B6D4' },
  sensor: { fill: '#0F2540', stroke: '#3B82F6', accent: '#60A5FA' },
  actuator: { fill: '#172033', stroke: '#F59E0B', accent: '#FBBF24' },
  power: { fill: '#2B161B', stroke: '#EF4444', accent: '#F87171' },
  display: { fill: '#0D2930', stroke: '#10B981', accent: '#34D399' },
};

function getPinAnchor(node: CircuitNode, pinName: string): { x: number; y: number; side: 'left' | 'right' } | null {
  const leftIdx = node.pinsLeft?.indexOf(pinName) ?? -1;
  if (leftIdx >= 0 && node.pinsLeft) {
    const step = (node.h - 46) / Math.max(1, node.pinsLeft.length);
    return { x: node.x, y: node.y + 42 + step * leftIdx + step / 2, side: 'left' };
  }
  const rightIdx = node.pinsRight?.indexOf(pinName) ?? -1;
  if (rightIdx >= 0 && node.pinsRight) {
    const step = (node.h - 46) / Math.max(1, node.pinsRight.length);
    return { x: node.x + node.w, y: node.y + 42 + step * rightIdx + step / 2, side: 'right' };
  }
  return null;
}

export function CircuitDiagramSvg({ blueprint }: Props) {
  const nodeMap = new Map(blueprint.circuitNodes.map((n) => [n.id, n]));

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-[#DCE4F0] dark:border-[#1E3A5F] bg-[#071124]">
        <svg
          viewBox="0 0 780 390"
          className="w-full min-w-[640px] h-auto block"
          role="img"
          aria-label={`Circuit schematic for ${blueprint.title}`}
        >
          <defs>
            <pattern id="nx-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1E293B" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="780" height="390" fill="#060D1F" />
          <rect width="780" height="390" fill="url(#nx-grid)" opacity="0.65" />

          {/* Header tag */}
          <text x="20" y="26" fill="#94A3B8" fontSize="11" fontFamily="ui-monospace, monospace">
            SCHEMATIC // {blueprint.board.toUpperCase()}
          </text>

          {/* Wires rendered beneath nodes */}
          {blueprint.circuitWires.map((wire, idx) => {
            const [fromId, fromPin] = wire.from.split(':');
            const [toId, toPin] = wire.to.split(':');
            const fromNode = nodeMap.get(fromId);
            const toNode = nodeMap.get(toId);
            if (!fromNode || !toNode) return null;
            const p1 = getPinAnchor(fromNode, fromPin);
            const p2 = getPinAnchor(toNode, toPin);
            if (!p1 || !p2) return null;

            const offset = ((idx % 4) - 1.5) * 8;
            const midX = (p1.x + p2.x) / 2 + offset;
            const color = WIRE_COLORS[wire.kind];
            const d = `M ${p1.x} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${p2.x} ${p2.y}`;

            return (
              <g key={wire.id}>
                <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeOpacity="0.92" strokeLinecap="round" />
                <circle cx={p1.x} cy={p1.y} r="3.5" fill={color} stroke="#060D1F" strokeWidth="1" />
                <circle cx={p2.x} cy={p2.y} r="3.5" fill={color} stroke="#060D1F" strokeWidth="1" />
              </g>
            );
          })}

          {/* Component Blocks */}
          {blueprint.circuitNodes.map((node) => {
            const style = ROLE_STYLES[node.role];
            return (
              <g key={node.id}>
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="10"
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth="1.8"
                />
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height="34"
                  rx="10"
                  fill={style.stroke}
                  fillOpacity="0.16"
                />
                <text
                  x={node.x + node.w / 2}
                  y={node.y + 16}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="12"
                  fontWeight="700"
                >
                  {node.label}
                </text>
                {node.subtitle && (
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + 29}
                    textAnchor="middle"
                    fill={style.accent}
                    fontSize="9.5"
                    fontFamily="ui-monospace, monospace"
                  >
                    {node.subtitle}
                  </text>
                )}

                {node.pinsLeft?.map((pin, idx) => {
                  const step = (node.h - 46) / Math.max(1, node.pinsLeft!.length);
                  const py = node.y + 42 + step * idx + step / 2;
                  return (
                    <g key={`l-${pin}`}>
                      <circle cx={node.x} cy={py} r="4" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.2" />
                      <text x={node.x + 10} y={py + 3.5} fill="#E2E8F0" fontSize="10" fontFamily="ui-monospace, monospace">
                        {pin}
                      </text>
                    </g>
                  );
                })}

                {node.pinsRight?.map((pin, idx) => {
                  const step = (node.h - 46) / Math.max(1, node.pinsRight!.length);
                  const py = node.y + 42 + step * idx + step / 2;
                  return (
                    <g key={`r-${pin}`}>
                      <circle cx={node.x + node.w} cy={py} r="4" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.2" />
                      <text
                        x={node.x + node.w - 10}
                        y={py + 3.5}
                        textAnchor="end"
                        fill="#E2E8F0"
                        fontSize="10"
                        fontFamily="ui-monospace, monospace"
                      >
                        {pin}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-5 text-xs text-[#475569] dark:text-[#94A3B8]">
        {[
          { label: 'Power (VCC / VIN)', color: WIRE_COLORS.vcc },
          { label: 'Ground (GND)', color: WIRE_COLORS.gnd },
          { label: 'Digital Signal', color: WIRE_COLORS.signal },
          { label: 'PWM Control', color: WIRE_COLORS.pwm },
          { label: 'I2C Bus (SDA / SCL)', color: WIRE_COLORS.i2c },
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-2">
            <span className="w-4 h-0.5 rounded-full inline-block" style={{ backgroundColor: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
