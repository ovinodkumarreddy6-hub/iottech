import { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  RefreshCw,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EXAMPLE_PROMPTS, generateBlueprint, saveProjectLocal, type ProjectBlueprint } from '../data/blueprints';
import { CircuitDiagramSvg } from '../components/CircuitDiagramSvg';

interface Props {
  onNotify: (msg: string) => void;
}

const CIRCUIT_TEMPLATES = [
  'IoT smart irrigation system using ESP32',
  'Obstacle avoiding RC car with ESP32',
  'Ultrasonic 16×2 I2C LCD distance meter',
  'Smart home relay & temperature monitor with ESP32',
  'Quadcopter drone with Arduino',
];

export function CircuitDesignerPage({ onNotify }: Props) {
  const [prompt, setPrompt] = useState(EXAMPLE_PROMPTS[0]);
  const [blueprint, setBlueprint] = useState<ProjectBlueprint>(() => generateBlueprint(EXAMPLE_PROMPTS[0]));
  const [zoom, setZoom] = useState(100);
  const svgContainerRef = useRef<HTMLDivElement | null>(null);

  const handleGenerate = (custom?: string) => {
    const q = (custom ?? prompt).trim();
    if (!q) return;
    if (custom) setPrompt(custom);
    setBlueprint(generateBlueprint(q));
    setZoom(100);
    onNotify('Circuit schematic & safety checks updated.');
  };

  const handleDownloadSvg = () => {
    const svg = svgContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${blueprint.id}-schematic.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded circuit diagram SVG.');
  };

  const handleSave = () => {
    saveProjectLocal({
      id: `circ-${Date.now()}`,
      title: `${blueprint.title} (Circuit)`,
      kind: 'circuit',
      board: blueprint.board,
      summary: blueprint.summary,
      createdAt: new Date().toLocaleDateString('en-IN'),
    });
    onNotify('Circuit saved to My Account → Saved Projects.');
  };

  const safetyItems = blueprint.safetyChecks || blueprint.notes;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-2xl bg-[#060D1F] border border-[#172544] p-6 sm:p-8">
        <p className="text-xs font-mono text-[#06B6D4] mb-2">AI CIRCUIT DIAGRAM STUDIO</p>
        <h1 className="font-display text-3xl font-extrabold text-white tracking-tight mb-2">
          AI Circuit Diagram Generator
        </h1>
        <p className="text-sm text-[#CBD5E1] max-w-2xl mb-5">
          Describe your sensors, displays, relays, or motors to generate a pin-labeled schematic with voltage validation and electrical safety checks.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerate();
          }}
          className="flex flex-col sm:flex-row gap-3 mb-4"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Connect ESP32 with DHT11, 4-channel relay, and 0.96 OLED..."
            className="flex-1 px-4 py-3 text-sm rounded-lg bg-[#0D1A33] border border-[#1E3A5F] text-white placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#060D1F] bg-[#06B6D4] hover:bg-[#22D3EE] rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            Generate Circuit
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {CIRCUIT_TEMPLATES.map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => handleGenerate(tpl)}
              className="px-3 py-1.5 text-xs text-[#CBD5E1] bg-[#0D1A33] hover:bg-[#172C54] border border-[#1E3A5F] rounded-lg transition-colors"
            >
              {tpl}
            </button>
          ))}
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F1F5F9] dark:border-[#172544]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#071124] dark:text-white">
              {blueprint.title}
            </h2>
            <p className="text-xs font-mono text-[#2563EB] dark:text-[#06B6D4]">
              Controller: {blueprint.board} · Zoom {zoom}%
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(70, z - 15))}
              aria-label="Zoom out"
              className="p-2 rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              className="px-3 py-2 text-xs font-mono rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]"
            >
              100%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(160, z + 15))}
              aria-label="Zoom in"
              className="p-2 rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <Download className="w-3.5 h-3.5" />
              Download SVG
            </button>
          </div>
        </div>

        <div className="overflow-auto rounded-xl">
          <div
            ref={svgContainerRef}
            style={{ width: `${zoom}%`, minWidth: '640px' }}
            className="transition-all duration-200"
          >
            <CircuitDiagramSvg blueprint={blueprint} />
          </div>
        </div>
      </div>

      {/* Safety Validation & Pinout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#071124] dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            Voltage &amp; Safety Validation
          </h3>
          <ul className="space-y-2.5 text-sm text-[#475569] dark:text-[#CBD5E1] list-disc pl-5">
            {safetyItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 overflow-x-auto">
          <h3 className="font-display text-base font-bold text-[#071124] dark:text-white mb-4">
            Pin-to-Pin Connection Table
          </h3>
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE4F0] dark:border-[#1E3A5F] text-xs uppercase text-[#64748B]">
                <th className="py-2 pr-3">Component</th>
                <th className="py-2 px-3">Pin</th>
                <th className="py-2 px-3">Board Pin</th>
                <th className="py-2 pl-3">Function</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#172544]">
              {blueprint.pinConnections.map((c, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-3 font-medium text-[#071124] dark:text-white">{c.component}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-[#475569] dark:text-[#CBD5E1]">{c.componentPin}</td>
                  <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#2563EB] dark:text-[#06B6D4]">{c.boardPin}</td>
                  <td className="py-2.5 pl-3 text-[#475569] dark:text-[#94A3B8]">{c.fn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
