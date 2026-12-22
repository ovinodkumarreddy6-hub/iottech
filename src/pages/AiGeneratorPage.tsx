import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  BookOpenCheck,
  Box,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  GitBranch,
  PackageCheck,
  ShoppingCart,
  Sparkles,
  TableProperties,
} from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../data/catalog';
import { EXAMPLE_PROMPTS, generateBlueprint, saveProjectLocal, type ProjectBlueprint } from '../data/blueprints';
import { CircuitDiagramSvg } from '../components/CircuitDiagramSvg';
import { Blueprint3DPreview } from '../components/Blueprint3DPreview';
import { ProductMedia } from '../components/ProductMedia';

type BlueprintTab = 'circuit' | 'preview3d' | 'pins' | 'code' | 'parts' | 'guide';

interface Props {
  products: Product[];
  onAddToCart: (product: Product) => void;
  onAddManyToCart: (products: Product[]) => void;
  onSelectProduct: (product: Product) => void;
}

const TABS: Array<{ id: BlueprintTab; label: string; icon: typeof GitBranch }> = [
  { id: 'circuit', label: 'Circuit Diagram', icon: GitBranch },
  { id: 'preview3d', label: '3D Preview', icon: Box },
  { id: 'pins', label: 'Pin Connections', icon: TableProperties },
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'parts', label: 'Required Parts', icon: PackageCheck },
  { id: 'guide', label: 'Build & Cloud Guide', icon: BookOpenCheck },
];

const WIRE_BADGE: Record<string, string> = {
  vcc: 'text-[#DC2626] dark:text-[#F87171]',
  gnd: 'text-[#475569] dark:text-[#94A3B8]',
  signal: 'text-[#0284C7] dark:text-[#22D3EE]',
  i2c: 'text-[#D97706] dark:text-[#FBBF24]',
  pwm: 'text-[#2563EB] dark:text-[#60A5FA]',
};

export function AiGeneratorPage({ products, onAddToCart, onAddManyToCart, onSelectProduct }: Props) {
  const [prompt, setPrompt] = useState(EXAMPLE_PROMPTS[0]);
  const [blueprint, setBlueprint] = useState<ProjectBlueprint>(() => generateBlueprint(EXAMPLE_PROMPTS[0]));
  const [activeTab, setActiveTab] = useState<BlueprintTab>('circuit');
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const matchedParts = useMemo(() => {
    return blueprint.partIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [blueprint.partIds, products]);

  const totalPartsPrice = matchedParts.reduce((sum, p) => {
    const unit = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
    return sum + unit;
  }, 0);

  const handleGenerate = (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text) return;
    if (customPrompt) setPrompt(customPrompt);
    setGenerating(true);
    setCopied(false);
    // Clean async boundary so a live `/api/ai/blueprint` proxy can be dropped in later
    window.setTimeout(() => {
      setBlueprint(generateBlueprint(text));
      setGenerating(false);
    }, 320);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(blueprint.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveProject = () => {
    saveProjectLocal({
      id: `bp-${Date.now()}`,
      title: blueprint.title,
      kind: 'blueprint',
      board: blueprint.board,
      summary: blueprint.summary,
      code: blueprint.code,
      codeFilename: blueprint.codeFilename,
      createdAt: new Date().toLocaleDateString('en-IN'),
    });
  };

  const handleDownloadReport = () => {
    const report = [
      `# ${blueprint.title}`,
      `Board: ${blueprint.board} | Difficulty: ${blueprint.difficulty} | Time: ${blueprint.estimatedTime}`,
      `Estimated Parts Subtotal: INR ${totalPartsPrice}`,
      '',
      '## Description',
      blueprint.summary,
      '',
      '## Objectives',
      ...(blueprint.objectives || ['Prototype & verify sensor-to-actuator control.']).map((x) => `- ${x}`),
      '',
      '## Required Parts',
      ...matchedParts.map((p) => `- 1x ${p.name} (${p.modelNumber || p.id})`),
      '',
      '## Pin Connections',
      ...blueprint.pinConnections.map((c) => `- ${c.component} ${c.componentPin} -> ${c.boardPin} (${c.fn})`),
      '',
      '## Required Libraries',
      ...(blueprint.libraries || ['Standard board core']).map((x) => `- ${x}`),
      '',
      '## Installation & Build Steps',
      ...(blueprint.installSteps || []).map((x, i) => `${i + 1}. ${x}`),
      ...(blueprint.buildSteps || []).map((x, i) => `${i + 1}. ${x}`),
      '',
      '## Testing & Troubleshooting',
      ...(blueprint.testingSteps || []).map((x) => `- Test: ${x}`),
      ...(blueprint.troubleshooting || []).map((x) => `- Fix: ${x}`),
      '',
      '## IoT Cloud Integration',
      blueprint.cloudIntegration || 'Connect via Wi-Fi / MQTT / HTTP POST to your NEXORA IoT Lab.',
      '',
      '## Firmware Code',
      '```cpp',
      blueprint.code,
      '```',
    ].join('\n');
    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${blueprint.id}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Input Card */}
      <div className="rounded-2xl bg-[#060D1F] border border-[#172544] p-6 sm:p-10 mb-8">
        <div className="flex items-center gap-2 text-xs font-mono text-[#06B6D4] mb-3">
          <Sparkles className="w-4 h-4" />
          <span>NEXORA ENGINEERING BLUEPRINT ENGINE</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
          AI Project Idea Generator
        </h1>
        <p className="text-sm sm:text-base text-[#CBD5E1] max-w-2xl mb-6">
          Describe an embedded systems, robotics, or IoT project idea to generate a circuit diagram, interactive 3D assembly, pin connection table, starter code, and auto-matched component list.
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
            placeholder="e.g. Obstacle avoiding RC car with ESP32 or Quadcopter drone with Arduino"
            className="flex-1 px-4 py-3 text-sm rounded-lg bg-[#0D1A33] border border-[#1E3A5F] text-white placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#060D1F] bg-[#06B6D4] hover:bg-[#22D3EE] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Cpu className="w-4 h-4" />
            {generating ? 'Generating…' : 'Generate Blueprint'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#94A3B8] mr-1">Try:</span>
          {EXAMPLE_PROMPTS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => handleGenerate(example)}
              className="px-3 py-1.5 text-xs text-[#CBD5E1] bg-[#0D1A33] hover:bg-[#172C54] border border-[#1E3A5F] rounded-lg transition-colors"
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      {/* Blueprint Summary Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono text-[#2563EB] dark:text-[#06B6D4] mb-1">
            {blueprint.board} · {blueprint.difficulty} · {blueprint.estimatedTime}
          </p>
          <h2 className="font-display text-2xl font-bold text-[#071124] dark:text-white tracking-tight">
            {blueprint.title}
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-3xl mt-1 leading-relaxed">
            {blueprint.summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleSaveProject}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#13213F] whitespace-nowrap"
          >
            <BookmarkPlus className="w-4 h-4 text-[#06B6D4]" />
            Save
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#13213F] whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
            Report (.md)
          </button>
          <button
            type="button"
            onClick={() => onAddManyToCart(matchedParts)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            Add All {matchedParts.length} Parts ({formatINR(totalPartsPrice)})
          </button>
        </div>
      </div>

      {/* 5 Output Tabs */}
      <div
        className="flex overflow-x-auto border-b border-[#DCE4F0] dark:border-[#1E3A5F] gap-1 mb-6"
        role="tablist"
        aria-label="Blueprint output views"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#2563EB] dark:border-[#06B6D4] text-[#2563EB] dark:text-[#06B6D4]'
                  : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#071124] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-5 sm:p-7">
        {activeTab === 'circuit' && (
          <div className="space-y-5">
            <CircuitDiagramSvg blueprint={blueprint} />
            {blueprint.notes.length > 0 && (
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0D1A33] border border-[#DCE4F0] dark:border-[#1E3A5F] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#071124] dark:text-white mb-2">
                  Wiring &amp; Safety Notes
                </h3>
                <ul className="space-y-1.5 text-sm text-[#475569] dark:text-[#CBD5E1] list-disc pl-5">
                  {blueprint.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'preview3d' && (
          <Blueprint3DPreview modelKind={blueprint.modelKind} title={blueprint.title} />
        )}

        {activeTab === 'pins' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4F0] dark:border-[#1E3A5F] text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-3 pr-4">Component</th>
                  <th className="py-3 px-4">Component Pin</th>
                  <th className="py-3 px-4">Board Pin</th>
                  <th className="py-3 pl-4">Function</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#172544]">
                {blueprint.pinConnections.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F8FAFC] dark:hover:bg-[#0D1A33]">
                    <td className="py-3 pr-4 font-medium text-[#071124] dark:text-white">{row.component}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#334155] dark:text-[#CBD5E1]">{row.componentPin}</td>
                    <td className={`py-3 px-4 font-mono text-xs font-semibold ${WIRE_BADGE[row.wireKind] || ''}`}>
                      {row.boardPin}
                    </td>
                    <td className="py-3 pl-4 text-[#475569] dark:text-[#94A3B8]">{row.fn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                {blueprint.codeFilename} · {blueprint.language === 'cpp' ? 'C++ / Arduino' : 'Python'}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#071124] dark:bg-[#06B6D4] text-white dark:text-[#060D1F] hover:bg-[#2563EB] dark:hover:bg-[#22D3EE] transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-[#060D1F] border border-[#172544] p-5 text-xs sm:text-[13px] leading-relaxed font-mono text-[#E2E8F0]">
              <code>{blueprint.code}</code>
            </pre>
          </div>
        )}

        {activeTab === 'parts' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F1F5F9] dark:border-[#172544]">
              <div>
                <p className="text-sm font-semibold text-[#071124] dark:text-white">
                  Auto-Matched NEXORA Catalog Parts ({matchedParts.length})
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Estimated bundle subtotal: <span className="font-semibold tabular-nums text-[#071124] dark:text-white">{formatINR(totalPartsPrice)}</span> (before GST)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddManyToCart(matchedParts)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Add All to Cart
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {matchedParts.map((part) => {
                const unit = part.discountPrice && part.discountPrice < part.price ? part.discountPrice : part.price;
                return (
                  <div
                    key={part.id}
                    className="flex gap-3.5 p-3.5 rounded-xl border border-[#DCE4F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#0D1A33]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(part)}
                      className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#EDF2F7] dark:bg-[#060D1F]"
                    >
                      <ProductMedia product={part} />
                    </button>
                    <div className="flex flex-col flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(part)}
                        className="text-left text-sm font-semibold text-[#071124] dark:text-white hover:text-[#2563EB] dark:hover:text-[#06B6D4] line-clamp-2 leading-snug"
                      >
                        {part.name}
                      </button>
                      <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">
                        {part.modelNumber || part.brand}
                      </span>
                      <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#071124] dark:text-white tabular-nums">
                          {formatINR(unit)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddToCart(part)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#071124] dark:bg-[#06B6D4] text-white dark:text-[#060D1F] hover:bg-[#2563EB] dark:hover:bg-[#22D3EE]"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'guide' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1A33] border border-[#DCE4F0] dark:border-[#1E3A5F]">
                <h3 className="font-semibold text-[#071124] dark:text-white mb-2">Objectives &amp; Libraries</h3>
                <ul className="list-disc pl-5 space-y-1 text-[#475569] dark:text-[#CBD5E1]">
                  {(blueprint.objectives || ['Validate hardware wiring and live readings.']).map((o) => <li key={o}>{o}</li>)}
                </ul>
                <p className="text-xs font-mono text-[#2563EB] dark:text-[#06B6D4] mt-3">
                  Libraries: {(blueprint.libraries || ['Standard Arduino core']).join(' · ')}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1A33] border border-[#DCE4F0] dark:border-[#1E3A5F]">
                <h3 className="font-semibold text-[#071124] dark:text-white mb-2">Installation &amp; Construction</h3>
                <ol className="list-decimal pl-5 space-y-1.5 text-[#475569] dark:text-[#CBD5E1]">
                  {[...(blueprint.installSteps || []), ...(blueprint.buildSteps || [])].map((step) => <li key={step}>{step}</li>)}
                </ol>
              </div>
            </div>
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1A33] border border-[#DCE4F0] dark:border-[#1E3A5F]">
                <h3 className="font-semibold text-[#071124] dark:text-white mb-2">Testing &amp; Troubleshooting</h3>
                <ul className="list-disc pl-5 space-y-1 text-[#475569] dark:text-[#CBD5E1]">
                  {(blueprint.testingSteps || []).map((t) => <li key={t}><strong className="text-[#071124] dark:text-white">Test:</strong> {t}</li>)}
                  {(blueprint.troubleshooting || []).map((t) => <li key={t}><strong className="text-[#071124] dark:text-white">Fix:</strong> {t}</li>)}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1A33] border border-[#DCE4F0] dark:border-[#1E3A5F] space-y-2">
                <h3 className="font-semibold text-[#071124] dark:text-white">IoT Cloud Integration &amp; Upgrades</h3>
                <p className="text-[#475569] dark:text-[#CBD5E1]">{blueprint.cloudIntegration}</p>
                <ul className="list-disc pl-5 space-y-1 text-[#475569] dark:text-[#CBD5E1] pt-1">
                  {(blueprint.improvements || []).map((imp) => <li key={imp}>{imp}</li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
