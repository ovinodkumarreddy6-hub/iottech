import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ---- IoT Live Device State (ESP32 / ESP8266 / Arduino HTTP & MQTT Bridge) ----
interface IoTReading {
  time: string;
  temperature: number;
  humidity: number;
  airQualityPpm: number;
  distanceCm: number;
}

interface IoTDeviceState {
  deviceId: string;
  name: string;
  boardType: 'ESP32' | 'ESP8266' | 'Arduino';
  sensorTypes: string[];
  location: string;
  status: 'online' | 'offline' | 'warning';
  temperature: number;
  humidity: number;
  airQualityPpm: number;
  distanceCm: number;
  motionDetected: boolean;
  gasPpm: number;
  voltage: number;
  signalRssi: number;
  tempLimitHigh: number;
  humidityLimitHigh: number;
  airQualityLimitHigh: number;
  history: IoTReading[];
  updatedAt: string;
}

interface IoTAlert {
  id: string;
  deviceId: string;
  deviceName: string;
  message: string;
  severity: 'warning' | 'critical';
  timestamp: string;
}

interface ActivityLog {
  id: string;
  source: string;
  message: string;
  timestamp: string;
}

function makeHistory(baseTemp: number, baseHum: number, baseAqi: number, baseDist: number): IoTReading[] {
  const now = Date.now();
  const points: IoTReading[] = [];
  for (let i = 11; i >= 0; i--) {
    const t = new Date(now - i * 5 * 60 * 1000);
    const label = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
    points.push({
      time: label,
      temperature: Number((baseTemp + Math.sin(i * 0.7) * 1.1).toFixed(1)),
      humidity: Number(Math.min(98, Math.max(15, baseHum + Math.cos(i * 0.6) * 2.5)).toFixed(1)),
      airQualityPpm: Math.max(180, Math.round(baseAqi + Math.sin(i * 0.9) * 35)),
      distanceCm: Math.max(4, Math.round(baseDist + Math.cos(i * 0.5) * 6)),
    });
  }
  return points;
}

const iotDevices: IoTDeviceState[] = [
  {
    deviceId: 'esp32-devkit-01',
    name: 'Lab Bench Env Node',
    boardType: 'ESP32',
    sensorTypes: ['DHT22', 'MQ-135', 'PIR'],
    location: 'Embedded Lab A',
    status: 'online',
    temperature: 23.6,
    humidity: 47.4,
    airQualityPpm: 412,
    distanceCm: 48,
    motionDetected: false,
    gasPpm: 185,
    voltage: 3.31,
    signalRssi: -55,
    tempLimitHigh: 30,
    humidityLimitHigh: 70,
    airQualityLimitHigh: 750,
    history: makeHistory(23.5, 47.2, 410, 48),
    updatedAt: new Date().toISOString(),
  },
  {
    deviceId: 'esp32-storage-02',
    name: 'LiPo Vault Monitor',
    boardType: 'ESP32',
    sensorTypes: ['DHT11', 'MQ-2', 'Ultrasonic'],
    location: 'Battery Bay B',
    status: 'warning',
    temperature: 31.2,
    humidity: 55.8,
    airQualityPpm: 620,
    distanceCm: 22,
    motionDetected: false,
    gasPpm: 390,
    voltage: 3.29,
    signalRssi: -63,
    tempLimitHigh: 29,
    humidityLimitHigh: 65,
    airQualityLimitHigh: 700,
    history: makeHistory(30.4, 55.0, 600, 23),
    updatedAt: new Date().toISOString(),
  },
  {
    deviceId: 'esp8266-qa-03',
    name: 'Solder Fume Sensor',
    boardType: 'ESP8266',
    sensorTypes: ['MQ-135', 'DHT22'],
    location: 'PCB Rework Station',
    status: 'online',
    temperature: 24.4,
    humidity: 43.2,
    airQualityPpm: 538,
    distanceCm: 80,
    motionDetected: true,
    gasPpm: 240,
    voltage: 3.30,
    signalRssi: -51,
    tempLimitHigh: 32,
    humidityLimitHigh: 70,
    airQualityLimitHigh: 800,
    history: makeHistory(24.1, 43.5, 520, 80),
    updatedAt: new Date().toISOString(),
  },
  {
    deviceId: 'arduino-dock-04',
    name: 'Warehouse Level Gate',
    boardType: 'Arduino',
    sensorTypes: ['HC-SR04', 'PIR', 'DHT11'],
    location: 'Shipping Bay North',
    status: 'online',
    temperature: 25.0,
    humidity: 58.1,
    airQualityPpm: 380,
    distanceCm: 134,
    motionDetected: true,
    gasPpm: 160,
    voltage: 5.01,
    signalRssi: -69,
    tempLimitHigh: 33,
    humidityLimitHigh: 75,
    airQualityLimitHigh: 800,
    history: makeHistory(24.9, 57.5, 375, 132),
    updatedAt: new Date().toISOString(),
  },
];

const iotAlerts: IoTAlert[] = [
  {
    id: 'alt-seed-1',
    deviceId: 'esp32-storage-02',
    deviceName: 'LiPo Vault Monitor',
    message: 'Temperature 31.2°C exceeded configured limit of 29°C in Battery Bay B.',
    severity: 'warning',
    timestamp: new Date().toISOString(),
  },
];

const activityLogs: ActivityLog[] = [
  {
    id: 'log-1',
    source: 'esp32-devkit-01',
    message: 'Telemetry packet synced (23.6°C · 47.4% RH · 412 PPM)',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'log-2',
    source: 'esp32-storage-02',
    message: 'Threshold alert triggered: Battery Bay B temperature at 31.2°C',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'log-3',
    source: 'arduino-dock-04',
    message: 'HC-SR04 distance updated to 134 cm · PIR motion active',
    timestamp: new Date().toISOString(),
  },
];

function pushLog(source: string, message: string) {
  activityLogs.unshift({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    source,
    message,
    timestamp: new Date().toISOString(),
  });
  if (activityLogs.length > 40) activityLogs.length = 40;
}

function formatTimeNow(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function evaluateDeviceStatus(device: IoTDeviceState): void {
  if (device.status === 'offline') return;
  const breaches: string[] = [];
  if (device.temperature > device.tempLimitHigh) {
    breaches.push(`Temp ${device.temperature}°C > ${device.tempLimitHigh}°C`);
  }
  if (device.humidity > device.humidityLimitHigh) {
    breaches.push(`Humidity ${device.humidity}% > ${device.humidityLimitHigh}%`);
  }
  if (device.airQualityPpm > device.airQualityLimitHigh) {
    breaches.push(`Air Quality ${device.airQualityPpm} PPM > ${device.airQualityLimitHigh} PPM`);
  }
  if (breaches.length > 0) {
    device.status = 'warning';
    const msg = `${breaches.join(' · ')} at ${device.location}.`;
    iotAlerts.unshift({
      id: `alt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      deviceId: device.deviceId,
      deviceName: device.name,
      message: msg,
      severity: device.temperature > device.tempLimitHigh + 4 || device.airQualityPpm > device.airQualityLimitHigh + 200 ? 'critical' : 'warning',
      timestamp: new Date().toISOString(),
    });
    if (iotAlerts.length > 30) iotAlerts.length = 30;
    pushLog(device.deviceId, `Alert: ${msg}`);
  } else {
    device.status = 'online';
  }
}

function sanitizeJsonText(raw: string): string {
  return raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, brand: 'NEXORA TECH', model: GEMINI_MODEL });
  });

  // ---- IoT Endpoints ----
  app.get('/api/iot/devices', (_req, res) => {
    res.json({
      devices: iotDevices,
      alerts: iotAlerts.slice(0, 15),
      logs: activityLogs.slice(0, 20),
    });
  });

  app.post('/api/iot/ingest', (req, res) => {
    const {
      deviceId,
      temperature,
      humidity,
      airQualityPpm,
      distanceCm,
      motionDetected,
      gasPpm,
      voltage,
      signalRssi,
      name,
      boardType,
      location,
    } = req.body ?? {};
    if (typeof deviceId !== 'string' || !/^[a-zA-Z0-9_-]{2,64}$/.test(deviceId)) {
      res.status(400).json({ error: 'Invalid deviceId format.' });
      return;
    }
    const temp = Number(temperature);
    const hum = Number(humidity);
    if (!Number.isFinite(temp) || temp < -40 || temp > 125) {
      res.status(400).json({ error: 'Temperature must be between -40 and 125 °C.' });
      return;
    }
    if (!Number.isFinite(hum) || hum < 0 || hum > 100) {
      res.status(400).json({ error: 'Humidity must be between 0 and 100 %.' });
      return;
    }

    let device = iotDevices.find((d) => d.deviceId === deviceId);
    if (!device) {
      device = {
        deviceId,
        name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : `Node ${deviceId}`,
        boardType: boardType === 'ESP8266' || boardType === 'Arduino' ? boardType : 'ESP32',
        sensorTypes: ['DHT22', 'MQ-135'],
        location: typeof location === 'string' && location.trim() ? location.trim().slice(0, 100) : 'Remote Site',
        status: 'online',
        temperature: temp,
        humidity: hum,
        airQualityPpm: Number.isFinite(Number(airQualityPpm)) ? Math.round(Number(airQualityPpm)) : 400,
        distanceCm: Number.isFinite(Number(distanceCm)) ? Math.round(Number(distanceCm)) : 50,
        motionDetected: Boolean(motionDetected),
        gasPpm: Number.isFinite(Number(gasPpm)) ? Math.round(Number(gasPpm)) : 180,
        voltage: Number.isFinite(Number(voltage)) ? Number(voltage) : 3.3,
        signalRssi: Number.isFinite(Number(signalRssi)) ? Math.round(Number(signalRssi)) : -60,
        tempLimitHigh: 30,
        humidityLimitHigh: 70,
        airQualityLimitHigh: 750,
        history: [],
        updatedAt: new Date().toISOString(),
      };
      iotDevices.push(device);
    }

    device.temperature = Number(temp.toFixed(1));
    device.humidity = Number(hum.toFixed(1));
    if (Number.isFinite(Number(airQualityPpm))) device.airQualityPpm = Math.round(Number(airQualityPpm));
    if (Number.isFinite(Number(distanceCm))) device.distanceCm = Math.round(Number(distanceCm));
    if (typeof motionDetected === 'boolean') device.motionDetected = motionDetected;
    if (Number.isFinite(Number(gasPpm))) device.gasPpm = Math.round(Number(gasPpm));
    if (Number.isFinite(Number(voltage))) device.voltage = Number(Number(voltage).toFixed(2));
    if (Number.isFinite(Number(signalRssi))) device.signalRssi = Math.round(Number(signalRssi));
    device.status = 'online';
    device.updatedAt = new Date().toISOString();
    device.history.push({
      time: formatTimeNow(),
      temperature: device.temperature,
      humidity: device.humidity,
      airQualityPpm: device.airQualityPpm,
      distanceCm: device.distanceCm,
    });
    if (device.history.length > 24) device.history = device.history.slice(-24);
    evaluateDeviceStatus(device);
    pushLog(device.deviceId, `Ingest: ${device.temperature}°C, ${device.humidity}% RH, ${device.airQualityPpm} PPM`);

    res.json({ device, alerts: iotAlerts.slice(0, 15), logs: activityLogs.slice(0, 20) });
  });

  app.post('/api/iot/devices', (req, res) => {
    const { deviceId, name, boardType, location, tempLimitHigh, humidityLimitHigh, airQualityLimitHigh } = req.body ?? {};
    if (typeof deviceId !== 'string' || !/^[a-zA-Z0-9_-]{2,64}$/.test(deviceId)) {
      res.status(400).json({ error: 'Device ID must be alphanumeric with hyphens or underscores.' });
      return;
    }
    if (iotDevices.some((d) => d.deviceId === deviceId)) {
      res.status(409).json({ error: 'A device with that ID already exists.' });
      return;
    }
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Device name is required.' });
      return;
    }
    const newDevice: IoTDeviceState = {
      deviceId,
      name: name.trim().slice(0, 80),
      boardType: boardType === 'ESP8266' || boardType === 'Arduino' ? boardType : 'ESP32',
      sensorTypes: ['DHT22', 'MQ-135', 'HC-SR04'],
      location: typeof location === 'string' && location.trim() ? location.trim().slice(0, 100) : 'Lab Bench',
      status: 'online',
      temperature: 23.2,
      humidity: 46.5,
      airQualityPpm: 395,
      distanceCm: 64,
      motionDetected: false,
      gasPpm: 175,
      voltage: boardType === 'Arduino' ? 5.0 : 3.3,
      signalRssi: -58,
      tempLimitHigh: Number.isFinite(Number(tempLimitHigh)) ? Number(tempLimitHigh) : 30,
      humidityLimitHigh: Number.isFinite(Number(humidityLimitHigh)) ? Number(humidityLimitHigh) : 70,
      airQualityLimitHigh: Number.isFinite(Number(airQualityLimitHigh)) ? Number(airQualityLimitHigh) : 750,
      history: makeHistory(23.2, 46.5, 395, 64),
      updatedAt: new Date().toISOString(),
    };
    iotDevices.push(newDevice);
    pushLog(deviceId, `Registered new ${newDevice.boardType} node: ${newDevice.name}`);
    res.status(201).json({ device: newDevice });
  });

  app.patch('/api/iot/devices/:deviceId', (req, res) => {
    const device = iotDevices.find((d) => d.deviceId === req.params.deviceId);
    if (!device) {
      res.status(404).json({ error: 'Device not found.' });
      return;
    }
    const { name, location, status, tempLimitHigh, humidityLimitHigh, airQualityLimitHigh } = req.body ?? {};
    if (typeof name === 'string' && name.trim()) device.name = name.trim().slice(0, 80);
    if (typeof location === 'string' && location.trim()) device.location = location.trim().slice(0, 100);
    if (status === 'online' || status === 'offline') device.status = status;
    if (Number.isFinite(Number(tempLimitHigh))) device.tempLimitHigh = Number(tempLimitHigh);
    if (Number.isFinite(Number(humidityLimitHigh))) device.humidityLimitHigh = Number(humidityLimitHigh);
    if (Number.isFinite(Number(airQualityLimitHigh))) device.airQualityLimitHigh = Number(airQualityLimitHigh);
    device.updatedAt = new Date().toISOString();
    evaluateDeviceStatus(device);
    pushLog(device.deviceId, `Updated settings (status=${device.status}, maxTemp=${device.tempLimitHigh}°C)`);
    res.json({ device, alerts: iotAlerts.slice(0, 15), logs: activityLogs.slice(0, 20) });
  });

  app.delete('/api/iot/devices/:deviceId', (req, res) => {
    const idx = iotDevices.findIndex((d) => d.deviceId === req.params.deviceId);
    if (idx === -1) {
      res.status(404).json({ error: 'Device not found.' });
      return;
    }
    const removed = iotDevices[idx];
    iotDevices.splice(idx, 1);
    pushLog(removed.deviceId, `Removed device ${removed.name}`);
    res.json({ ok: true });
  });

  app.post('/api/iot/simulate-tick', (_req, res) => {
    const timeLabel = formatTimeNow();
    for (const device of iotDevices) {
      if (device.status === 'offline') continue;
      device.temperature = Number(Math.max(12, Math.min(48, device.temperature + (Math.random() - 0.45) * 2.1)).toFixed(1));
      device.humidity = Number(Math.max(20, Math.min(92, device.humidity + (Math.random() - 0.48) * 3.5)).toFixed(1));
      device.airQualityPpm = Math.max(180, Math.min(1200, Math.round(device.airQualityPpm + (Math.random() - 0.47) * 55)));
      device.distanceCm = Math.max(3, Math.min(350, Math.round(device.distanceCm + (Math.random() - 0.5) * 14)));
      device.gasPpm = Math.max(100, Math.min(950, Math.round(device.gasPpm + (Math.random() - 0.48) * 30)));
      device.motionDetected = Math.random() > 0.65;
      device.signalRssi = Math.max(-92, Math.min(-38, device.signalRssi + Math.round((Math.random() - 0.5) * 5)));
      device.updatedAt = new Date().toISOString();
      device.history.push({
        time: timeLabel,
        temperature: device.temperature,
        humidity: device.humidity,
        airQualityPpm: device.airQualityPpm,
        distanceCm: device.distanceCm,
      });
      if (device.history.length > 24) device.history = device.history.slice(-24);
      evaluateDeviceStatus(device);
    }
    pushLog('telemetry-sync', `Sampled readings from ${iotDevices.filter((d) => d.status !== 'offline').length} online nodes.`);
    res.json({ devices: iotDevices, alerts: iotAlerts.slice(0, 15), logs: activityLogs.slice(0, 20) });
  });

  // ---- Server-Side Gemini AI Electronics Assistant ----
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { messages, catalog, userContext } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const catalogSummary = Array.isArray(catalog)
        ? catalog.slice(0, 30).map((p: Record<string, unknown>) =>
            `- ${p.name} [${p.modelNumber || p.id}] | Category: ${p.category} | Price: ₹${p.discountPrice || p.price} | Voltage: ${p.operatingVoltage || 'N/A'} | Stock: ${p.stock}`
          ).join('\n')
        : 'No catalog context supplied.';

      const transcript = messages
        .slice(-8)
        .map((m: { role?: string; content?: string }) => `${m.role === 'assistant' ? 'Assistant' : 'Customer'}: ${String(m.content || '').slice(0, 800)}`)
        .join('\n');

      const systemInstruction = [
        'You are the NEXORA TECH AI Electronics Engineer & Shopping Assistant.',
        'Help customers select compatible ESP32, ESP8266, Arduino, Raspberry Pi, STM32 boards, sensors (HC-SR04, DHT11/22, MQ-135, PIR), motor drivers (L298N), relays, displays (0.96" OLED), and power modules.',
        'When asked to build a project (e.g. smart home, line follower, air quality monitor), recommend a clear Bill of Materials (BOM) citing exact product names, model numbers, and ₹ prices from the catalog below, explain pin wiring cleanly, and include concise Arduino IDE or ESP32 sample code when helpful.',
        'Also answer questions about GST (18%), shipping, coupons, payments (COD, UPI, Razorpay), and 7-stage delivery tracking. Keep responses crisp and structured.',
        userContext ? `Customer context: ${String(userContext).slice(0, 240)}` : '',
        `Catalog:\n${catalogSummary}`,
      ].filter(Boolean).join('\n\n');

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: transcript,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      res.json({ reply: interaction.output_text || 'I could not generate a response right now. Please try again.' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unexpected AI error.';
      console.error('AI chat error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/search', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { queryText, catalog } = req.body ?? {};
      if (typeof queryText !== 'string' || !queryText.trim()) {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }
      if (!Array.isArray(catalog) || catalog.length === 0) {
        res.json({ matchedIds: [], summary: 'No products available to search.' });
        return;
      }

      const compactCatalog = catalog.slice(0, 35).map((p: Record<string, unknown>) => ({
        id: p.id,
        name: p.name,
        modelNumber: p.modelNumber,
        category: p.category,
        brand: p.brand,
        price: p.discountPrice || p.price,
        operatingVoltage: p.operatingVoltage,
        description: String(p.description || '').slice(0, 140),
        tags: Array.isArray(p.tags) ? p.tags.slice(0, 8) : [],
      }));

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: `Customer search intent: "${queryText.trim().slice(0, 220)}"\n\nCatalog JSON:\n${JSON.stringify(compactCatalog)}`,
        system_instruction: 'Return the IDs of up to 8 most relevant electronic components ordered by relevance, plus one concise sentence explaining why they match.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              matchedIds: { type: 'array', items: { type: 'string' } },
              summary: { type: 'string' },
            },
            required: ['matchedIds', 'summary'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(sanitizeJsonText(interaction.output_text || '{}'));
      res.json({
        matchedIds: Array.isArray(parsed.matchedIds) ? parsed.matchedIds.slice(0, 8) : [],
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'AI search failed.';
      console.error('AI search error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/recommendations', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { interests, recentOrders, cartItems, catalog } = req.body ?? {};
      if (!Array.isArray(catalog) || catalog.length === 0) {
        res.json({ recommendations: [] });
        return;
      }

      const compactCatalog = catalog.slice(0, 30).map((p: Record<string, unknown>) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.discountPrice || p.price,
        description: String(p.description || '').slice(0, 120),
      }));

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: JSON.stringify({
          interests: Array.isArray(interests) ? interests.slice(0, 8) : [],
          recentOrders: Array.isArray(recentOrders) ? recentOrders.slice(0, 5) : [],
          cartItems: Array.isArray(cartItems) ? cartItems.slice(0, 10) : [],
          catalog: compactCatalog,
        }),
        system_instruction: 'Recommend 3 compatible electronics/IoT components from the catalog with a 1-sentence engineering reason for each.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    productId: { type: 'string' },
                    reason: { type: 'string' },
                  },
                  required: ['productId', 'reason'],
                },
              },
            },
            required: ['recommendations'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(sanitizeJsonText(interaction.output_text || '{}'));
      res.json({
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations.slice(0, 3) : [],
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load recommendations.';
      console.error('AI recommendations error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/sales-insights', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { metrics, topProducts, alertCount } = req.body ?? {};
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: JSON.stringify({ metrics, topProducts, activeIoTAlerts: alertCount }),
        system_instruction: 'You are an operations analyst for NEXORA TECH, an AI + IoT electronics components marketplace. Provide a sharp executive summary and 3 concrete actions covering revenue, low-stock replenishment, and IoT warehouse safety.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              highlights: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    detail: { type: 'string' },
                  },
                  required: ['title', 'detail'],
                },
              },
            },
            required: ['summary', 'highlights'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(sanitizeJsonText(interaction.output_text || '{}'));
      res.json({
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights.slice(0, 4) : [],
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to generate AI sales analysis.';
      console.error('AI sales insights error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/code', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server; using built-in template.',
        });
        return;
      }

      const { mode = 'generate', board = 'ESP32', protocol = 'None', prompt = '', code = '' } = req.body ?? {};
      const taskText =
        mode === 'explain'
          ? `Explain this ${board} electronics code clearly in concise bullet points covering pins, libraries, logic flow, and power notes:\n\n${String(code).slice(0, 5000)}`
          : mode === 'debug'
          ? `Review and debug this ${board} code. Identify pin conflicts, voltage issues (3.3V vs 5V), missing libraries, or syntax bugs, and provide the corrected version:\n\n${String(code).slice(0, 5000)}`
          : `Generate complete, commented, ready-to-upload firmware for ${board} using protocol/cloud "${protocol}" for the following request:\n"${String(prompt).slice(0, 500)}"\nInclude required libraries, pin configuration comments, error handling, and concise Serial Monitor debug output. Return raw code only without markdown backticks.`;

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: taskText,
        system_instruction: 'You are a senior embedded systems engineer for NEXORA TECH specializing in Arduino, ESP32, ESP8266, NodeMCU, and Raspberry Pi.',
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      res.json({ output: (interaction.output_text || '').replace(/^```[\w]*\s*/i, '').replace(/```\s*$/i, '').trim() });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'AI code generation error.';
      console.error('AI code error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // ---- Vite Dev Middleware / Production Static Serve ----
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA TECH server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
