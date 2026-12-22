import { useState } from 'react';
import {
  BookmarkPlus,
  Bug,
  Check,
  Code2,
  Copy,
  Download,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import { saveProjectLocal } from '../data/blueprints';

interface Props {
  onNotify: (msg: string) => void;
}

const BOARDS = [
  'ESP32',
  'ESP8266',
  'NodeMCU',
  'Arduino Uno',
  'Arduino Mega',
  'Arduino Nano',
  'Raspberry Pi',
];

const PROTOCOLS = ['None', 'Wi-Fi HTTP', 'MQTT', 'Firebase', 'Blynk', 'ThingSpeak'];

function buildFallbackCode(board: string, protocol: string, prompt: string): string {
  if (board === 'Raspberry Pi') {
    return `# NEXORA TECH Python Script for Raspberry Pi
# Task: ${prompt || 'Sensor read & LED control'} | Cloud: ${protocol}
import time

try:
    import RPi.GPIO as GPIO
except ImportError:
    GPIO = None

LED_PIN = 18

def main():
    print("NEXORA Raspberry Pi Node Started (${protocol})")
    if GPIO:
        GPIO.setmode(GPIO.BCM)
        GPIO.setup(LED_PIN, GPIO.OUT)
    try:
        while True:
            print("Reading sensors & updating ${protocol}...")
            if GPIO:
                GPIO.output(LED_PIN, GPIO.HIGH)
                time.sleep(0.5)
                GPIO.output(LED_PIN, GPIO.LOW)
            time.sleep(1.5)
    finally:
        if GPIO:
            GPIO.cleanup()

if __name__ == "__main__":
    main()`;
  }

  const wifiInclude =
    protocol !== 'None'
      ? board.includes('ESP') || board === 'NodeMCU'
        ? `#include <${board === 'ESP32' ? 'WiFi' : 'ESP8266WiFi'}.h>\n`
        : '// Add Ethernet/Wi-Fi shield library for cloud sync\n'
      : '';

  return `// NEXORA TECH Firmware Generator
// Board: ${board} | Protocol: ${protocol}
// Goal : ${prompt || 'Read sensor data and control relay/LED output'}
${wifiInclude}
constexpr int SENSOR_PIN = ${board === 'ESP32' ? '34' : 'A0'};
constexpr int OUTPUT_PIN = ${board === 'ESP32' ? '26' : '7'};
constexpr int THRESHOLD  = 520;

void setup() {
  Serial.begin(${board.includes('ESP') || board === 'NodeMCU' ? '115200' : '9600'});
  pinMode(OUTPUT_PIN, OUTPUT);
  digitalWrite(OUTPUT_PIN, LOW);
  Serial.println("NEXORA ${board} Ready (${protocol})");
}

void loop() {
  int rawValue = analogRead(SENSOR_PIN);
  bool trigger = rawValue > THRESHOLD;
  digitalWrite(OUTPUT_PIN, trigger ? HIGH : LOW);

  Serial.print("Sensor=");
  Serial.print(rawValue);
  Serial.print(" Output=");
  Serial.println(trigger ? "ON" : "OFF");

  // TODO: Dispatch telemetry payload via ${protocol}
  delay(1500);
}`;
}

export function CodeGeneratorPage({ onNotify }: Props) {
  const [board, setBoard] = useState('ESP32');
  const [protocol, setProtocol] = useState('MQTT');
  const [prompt, setPrompt] = useState('Read soil moisture and toggle water pump relay with Wi-Fi status logging');
  const [code, setCode] = useState(() =>
    buildFallbackCode('ESP32', 'MQTT', 'Read soil moisture and toggle water pump relay with Wi-Fi status logging')
  );
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState<'' | 'generate' | 'explain' | 'debug'>('');
  const [copied, setCopied] = useState(false);

  const ext = board === 'Raspberry Pi' ? 'py' : 'ino';
  const filename = `nexora_${board.toLowerCase().replace(/\s+/g, '_')}.${ext}`;

  const callAiCode = async (mode: 'generate' | 'explain' | 'debug') => {
    setLoading(mode);
    if (mode === 'generate') setAnalysis('');
    try {
      const res = await fetch('/api/ai/code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, board, protocol, prompt, code }),
      });
      const data = await res.json();
      if (!res.ok || !data.output) throw new Error(data.error || 'Fallback');
      if (mode === 'generate') {
        setCode(data.output);
        onNotify(`Generated live AI code for ${board}.`);
      } else {
        setAnalysis(data.output);
      }
    } catch {
      if (mode === 'generate') {
        setCode(buildFallbackCode(board, protocol, prompt));
        onNotify(`Generated starter template for ${board} (${protocol}).`);
      } else if (mode === 'explain') {
        setAnalysis(
          `Code Overview (${board} · ${protocol}):\n• Configures sensor input pin and output actuator pin in setup().\n• Samples analog values continuously inside loop() and toggles the output when reading exceeds THRESHOLD.\n• Logs live diagnostics to Serial Monitor so you can calibrate safely before connecting high-current loads.`
        );
      } else {
        setAnalysis(
          `Static Sanity Check (${board}):\n• Logic voltage: confirm sensor output matches ${board === 'ESP32' || board === 'ESP8266' || board === 'NodeMCU' ? '3.3V' : '5V'} GPIO rating.\n• Common ground: verify GND is tied between MCU, sensor, and relay/motor driver.\n• Wi-Fi stability: on ESP32 keep analog reads on ADC1 pins (GPIO 32–39).`
        );
      }
    } finally {
      setLoading('');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onNotify('Code copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${filename}`);
  };

  const handleSave = () => {
    saveProjectLocal({
      id: `code-${Date.now()}`,
      title: `${board} · ${protocol} Firmware`,
      kind: 'code',
      board,
      summary: prompt.slice(0, 120),
      code,
      codeFilename: filename,
      createdAt: new Date().toLocaleDateString('en-IN'),
    });
    onNotify('Saved firmware to My Account → Saved Projects.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="rounded-2xl bg-[#060D1F] border border-[#172544] p-6 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-mono text-[#06B6D4] mb-1">MULTI-BOARD EMBEDDED ASSISTANT</p>
          <h1 className="font-display text-3xl font-extrabold text-white tracking-tight">
            AI Code Generator
          </h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Generate, explain, debug, and download working code for Arduino, ESP32, ESP8266, NodeMCU, and Raspberry Pi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <select
            value={board}
            onChange={(e) => setBoard(e.target.value)}
            aria-label="Target board"
            className="md:col-span-3 px-3.5 py-2.5 text-sm rounded-lg bg-[#0D1A33] border border-[#1E3A5F] text-white"
          >
            {BOARDS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select
            value={protocol}
            onChange={(e) => setProtocol(e.target.value)}
            aria-label="Cloud or protocol"
            className="md:col-span-3 px-3.5 py-2.5 text-sm rounded-lg bg-[#0D1A33] border border-[#1E3A5F] text-white"
          >
            {PROTOCOLS.map((p) => (
              <option key={p} value={p}>{p === 'None' ? 'Standalone (No Cloud)' : p}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => callAiCode('generate')}
            disabled={loading !== ''}
            className="md:col-span-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#060D1F] bg-[#06B6D4] hover:bg-[#22D3EE] rounded-lg transition-colors disabled:opacity-60"
          >
            <Code2 className="w-4 h-4" />
            {loading === 'generate' ? 'Generating Code…' : 'Generate Firmware Code'}
          </button>
        </div>

        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe sensors, actuators, Wi-Fi/MQTT topics, thresholds..."
          className="w-full px-4 py-2.5 text-sm rounded-lg bg-[#0D1A33] border border-[#1E3A5F] text-white placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
        />
      </div>

      {/* Action Bar & Editor */}
      <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">{filename}</span>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#071124] dark:bg-[#13213F] text-white hover:bg-[#2563EB]">
              {copied ? <Check className="w-3.5 h-3.5 text-[#22D3EE]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Code'}
            </button>
            <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]">
              <Download className="w-3.5 h-3.5" />
              Download Code
            </button>
            <button type="button" onClick={() => callAiCode('explain')} disabled={loading !== ''} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]">
              <HelpCircle className="w-3.5 h-3.5 text-[#06B6D4]" />
              {loading === 'explain' ? 'Explaining…' : 'Explain Code'}
            </button>
            <button type="button" onClick={() => callAiCode('debug')} disabled={loading !== ''} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]">
              <Bug className="w-3.5 h-3.5 text-[#F59E0B]" />
              {loading === 'debug' ? 'Checking…' : 'Debug Code'}
            </button>
            <button type="button" onClick={() => callAiCode('generate')} disabled={loading !== ''} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#13213F]">
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate
            </button>
            <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white">
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={16}
          spellCheck={false}
          aria-label="Editable generated code"
          className="w-full rounded-xl bg-[#060D1F] border border-[#172544] p-5 font-mono text-xs sm:text-[13px] leading-relaxed text-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
        />

        {analysis && (
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0D1A33] border border-[#DCE4F0] dark:border-[#1E3A5F] p-5 whitespace-pre-wrap text-sm text-[#334155] dark:text-[#E2E8F0] leading-relaxed">
            {analysis}
          </div>
        )}
      </div>
    </div>
  );
}
