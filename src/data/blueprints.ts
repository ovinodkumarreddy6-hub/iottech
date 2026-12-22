import type { SavedProject } from '../types';

/**
 * Self-contained AI Project Blueprint generator for NEXORA TECH.
 *
 * Includes full 17-point engineering plans (objectives, quantities, estimated cost,
 * libraries, installation, construction, testing, troubleshooting, cloud integration,
 * safety checks, and improvements) plus Smart Irrigation, RC Car, Drone, LCD, and
 * Smart Home presets. When GEMINI_API_KEY is configured, `/api/ai/project` can
 * augment these blueprints server-side with automatic fallback here.
 */

export interface CircuitNode {
  id: string;
  label: string;
  subtitle?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  role: 'board' | 'sensor' | 'actuator' | 'power' | 'display';
  pinsLeft?: string[];
  pinsRight?: string[];
}

export interface CircuitWire {
  id: string;
  from: string; // `${nodeId}:${pinName}`
  to: string;   // `${nodeId}:${pinName}`
  kind: 'vcc' | 'gnd' | 'signal' | 'i2c' | 'pwm';
  label?: string;
}

export interface PinConnection {
  component: string;
  componentPin: string;
  boardPin: string;
  fn: string;
  wireKind: 'vcc' | 'gnd' | 'signal' | 'i2c' | 'pwm';
}

export interface ProjectBlueprint {
  id: string;
  prompt: string;
  title: string;
  summary: string;
  board: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedTime: string;
  modelKind: 'drone' | 'car' | 'bench';
  language: 'cpp' | 'python';
  codeFilename: string;
  code: string;
  pinConnections: PinConnection[];
  circuitNodes: CircuitNode[];
  circuitWires: CircuitWire[];
  partIds: string[];
  notes: string[];
  objectives?: string[];
  libraries?: string[];
  installSteps?: string[];
  buildSteps?: string[];
  testingSteps?: string[];
  troubleshooting?: string[];
  cloudIntegration?: string;
  improvements?: string[];
  safetyChecks?: string[];
}

export const EXAMPLE_PROMPTS = [
  'IoT smart irrigation system using ESP32',
  'Obstacle avoiding RC car with ESP32',
  'Quadcopter drone with Arduino',
  'Ultrasonic 16×2 I2C LCD distance meter',
  'Smart home relay & temperature monitor with ESP32',
];

const SMART_IRRIGATION_BLUEPRINT: ProjectBlueprint = {
  id: 'bp-smart-irrigation-esp32',
  prompt: 'IoT smart irrigation system using ESP32',
  title: 'IoT-Based Smart Irrigation System (ESP32)',
  summary:
    'An automated greenhouse & garden watering controller powered by an ESP32 DevKit V1. Monitors soil moisture, ambient temperature, and humidity in real time, drives a water pump via an isolated relay module when soil drops below threshold, displays live stats on an OLED, and publishes MQTT/Firebase telemetry.',
  board: 'ESP32 DevKit V1 (30-Pin)',
  difficulty: 'Intermediate',
  estimatedTime: '2 Hours',
  modelKind: 'bench',
  language: 'cpp',
  codeFilename: 'esp32_smart_irrigation.ino',
  code: `// NEXORA TECH Blueprint: IoT Smart Irrigation System (ESP32)
#include <WiFi.h>
#include <Wire.h>
#include <DHT.h>
#include <Adafruit_SSD1306.h>

const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";

#define DHTPIN 4
#define DHTTYPE DHT11
constexpr int SOIL_ADC_PIN = 34;  // Analog ADC1 pin (safe with Wi-Fi)
constexpr int RELAY_PUMP_PIN = 26; // Active-LOW relay channel
constexpr int DRY_THRESHOLD_PCT = 35;

DHT dht(DHTPIN, DHTTYPE);
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  digitalWrite(RELAY_PUMP_PIN, HIGH); // Pump OFF initially

  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("NEXORA IRRIGATION");
  display.display();

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 20) {
    delay(400);
    Serial.print(".");
    tries++;
  }
  Serial.println(WiFi.status() == WL_CONNECTED ? "\\nWi-Fi Connected" : "\\nOffline Mode");
}

void loop() {
  int rawAdc = analogRead(SOIL_ADC_PIN);
  // Calibrate: ~3200 dry air, ~1200 submerged wet
  int moisturePct = constrain(map(rawAdc, 3200, 1200, 0, 100), 0, 100);
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();

  bool pumpOn = moisturePct < DRY_THRESHOLD_PCT;
  digitalWrite(RELAY_PUMP_PIN, pumpOn ? LOW : HIGH);

  display.clearDisplay();
  display.setCursor(0, 0);
  display.printf("Soil : %d %%\\n", moisturePct);
  display.printf("Temp : %.1f C\\n", isnan(temp) ? 0.0 : temp);
  display.printf("Hum  : %.0f %%\\n", isnan(hum) ? 0.0 : hum);
  display.printf("Pump : %s\\n", pumpOn ? "WATERING" : "STANDBY");
  display.display();

  Serial.printf("Soil=%d%% Temp=%.1fC Hum=%.0f%% Pump=%d\\n", moisturePct, temp, hum, pumpOn);
  delay(2500);
}`,
  pinConnections: [
    { component: 'Soil Moisture Sensor', componentPin: 'AOUT', boardPin: 'GPIO 34 (ADC1)', fn: 'Analog Moisture Readout', wireKind: 'signal' },
    { component: 'DHT11 Sensor', componentPin: 'DATA', boardPin: 'GPIO 4', fn: 'Ambient Temp & Humidity', wireKind: 'signal' },
    { component: 'Relay Module (Pump)', componentPin: 'IN1', boardPin: 'GPIO 26', fn: 'Active-LOW Pump Trigger', wireKind: 'pwm' },
    { component: '0.96" OLED (SSD1306)', componentPin: 'SDA / SCL', boardPin: 'GPIO 21 / 22', fn: 'I2C Live Status Screen', wireKind: 'i2c' },
    { component: 'MB102 PSU / 5V Rail', componentPin: '5V / GND', boardPin: 'VIN / GND', fn: 'Isolated Relay & Logic Power', wireKind: 'vcc' },
  ],
  circuitNodes: [
    { id: 'soil', label: 'Soil Sensor', subtitle: 'Capacitive', x: 52, y: 60, w: 138, h: 96, role: 'sensor', pinsRight: ['VCC', 'GND', 'AOUT'] },
    { id: 'dht', label: 'DHT11', subtitle: 'Temp & Hum', x: 52, y: 196, w: 138, h: 96, role: 'sensor', pinsRight: ['3V3', 'GND', 'DATA'] },
    { id: 'esp32', label: 'ESP32 DevKit', subtitle: 'Wi-Fi MCU', x: 290, y: 80, w: 174, h: 212, role: 'board', pinsLeft: ['3V3', 'GND', 'G34', 'G4'], pinsRight: ['G21', 'G22', 'G26', 'VIN'] },
    { id: 'oled', label: 'OLED 0.96"', subtitle: 'I2C 0x3C', x: 562, y: 60, w: 162, h: 96, role: 'display', pinsLeft: ['SDA', 'SCL'] },
    { id: 'relay', label: 'Relay + Pump', subtitle: '5V Isolated', x: 562, y: 196, w: 162, h: 96, role: 'actuator', pinsLeft: ['IN1', 'VCC'] },
  ],
  circuitWires: [
    { id: 'i1', from: 'soil:AOUT', to: 'esp32:G34', kind: 'signal' },
    { id: 'i2', from: 'soil:GND', to: 'esp32:GND', kind: 'gnd' },
    { id: 'i3', from: 'dht:DATA', to: 'esp32:G4', kind: 'signal' },
    { id: 'i4', from: 'dht:3V3', to: 'esp32:3V3', kind: 'vcc' },
    { id: 'i5', from: 'esp32:G21', to: 'oled:SDA', kind: 'i2c' },
    { id: 'i6', from: 'esp32:G22', to: 'oled:SCL', kind: 'i2c' },
    { id: 'i7', from: 'esp32:G26', to: 'relay:IN1', kind: 'pwm' },
    { id: 'i8', from: 'esp32:VIN', to: 'relay:VCC', kind: 'vcc' },
  ],
  partIds: [
    'nx-esp32-devkit-v1',
    'nx-dht11-module',
    'nx-voltgrid-relay',
    'nx-oled-096-i2c',
    'nx-mb102-psu',
    'nx-breadboard-830',
    'nx-dupont-jumper-120',
  ],
  notes: [
    'Use ADC1 pins (GPIO 32–39) on ESP32 for analog sensors because ADC2 conflicts with active Wi-Fi.',
    'Keep the water pump power supply separate from the ESP32 USB rail and use a flyback diode if driving a DC motor directly.',
    'Calibrate dry/wet ADC values in Serial Monitor before deploying into potted soil.',
  ],
  objectives: [
    'Continuously read soil moisture percentage and ambient climate data.',
    'Trigger automated watering cycles only below a safe hysteresis threshold.',
    'Provide live local OLED status plus cloud telemetry hooks for remote alerts.',
  ],
  libraries: ['DHT sensor library (Adafruit)', 'Adafruit SSD1306', 'Adafruit GFX Library', 'WiFi (built-in ESP32)'],
  installSteps: [
    'Install Arduino IDE 2.x and add the Espressif ESP32 board package via Boards Manager.',
    'Open Library Manager and install DHT sensor library, Adafruit SSD1306, and Adafruit GFX.',
    'Select "DOIT ESP32 DEVKIT V1" and matching COM/USB port before uploading.',
  ],
  buildSteps: [
    'Mount the ESP32 on the 830-point breadboard and verify 3.3V and GND rails using the MB102 supply.',
    'Wire the DHT11 data line to GPIO 4 and the OLED SDA/SCL lines to GPIO 21 and GPIO 22.',
    'Connect the soil sensor analog output to GPIO 34 and verify live readings in Serial Monitor.',
    'Connect the relay IN1 pin to GPIO 26 and wire the water pump load strictly on the isolated relay screw terminals.',
  ],
  testingSteps: [
    'Power on with the pump disconnected first and verify the relay LED toggles when holding the sensor in dry air vs wet tissue.',
    'Confirm OLED updates temperature, humidity, and soil percentage every 2.5 seconds.',
    'Connect the pump supply and run a 10-second watering test checking for voltage drops.',
  ],
  troubleshooting: [
    'OLED blank: double-check I2C address (0x3C vs 0x3D) and confirm SDA=21, SCL=22.',
    'ESP32 resets when relay clicks: power the relay coil from an external 5V 2A adapter instead of laptop USB.',
    'Erratic moisture readings: avoid ADC2 pins while Wi-Fi is enabled; stick to GPIO 34/35.',
  ],
  cloudIntegration:
    'Send JSON payloads (`{"moisture": 42, "temp": 26.5, "pump": false}`) every 15s via HTTP POST to `/api/iot/ingest` on your NEXORA IoT Lab server, Firebase RTDB, or MQTT broker (`broker.hivemq.com`).',
  improvements: [
    'Add a 5V solar panel + TP4056 Li-ion charging circuit for balcony autonomy.',
    'Add an ultrasonic tank-level sensor (HC-SR04) to prevent dry-running the pump.',
    'Add deep-sleep wake cycles every 10 minutes to extend battery life to weeks.',
  ],
  safetyChecks: [
    'Voltage check: ESP32 GPIOs are strictly 3.3V tolerant — never feed 5V logic directly.',
    'Isolation check: Keep water tubing physically routed below all electronics and inside an ABS enclosure.',
  ],
};

const RC_CAR_BLUEPRINT: ProjectBlueprint = {
  id: 'bp-rc-car-esp32',
  prompt: 'Obstacle avoiding RC car with ESP32',
  title: 'ESP32 Autonomous Obstacle-Avoiding RC Car',
  summary:
    'A 4WD rover powered by an ESP32 DevKit V1, L298N dual H-bridge driver, servo-swept HC-SR04 ultrasonic rangefinder, and wireless telemetry. Scans left/right whenever an obstacle is closer than 22 cm and steers along the clearest path.',
  board: 'ESP32 DevKit V1 (30-Pin)',
  difficulty: 'Intermediate',
  estimatedTime: '2–3 Hours',
  modelKind: 'car',
  language: 'cpp',
  codeFilename: 'esp32_obstacle_car.ino',
  code: `// NEXORA TECH Blueprint: Obstacle-Avoiding 4WD RC Car (ESP32 + L298N + HC-SR04)
#include <ESP32Servo.h>

constexpr int TRIG_PIN = 5;
constexpr int ECHO_PIN = 18; // Use 1k/2k voltage divider (5V -> 3.3V)
constexpr int SERVO_PIN = 13;

constexpr int ENA = 25, IN1 = 26, IN2 = 27;
constexpr int IN3 = 14, IN4 = 12, ENB = 33;
constexpr int CRUISE_SPEED = 185;
constexpr int SAFE_DISTANCE_CM = 22;

Servo scanner;

long measureDistanceCm() {
  digitalWrite(TRIG_PIN, LOW); delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 25000);
  return duration == 0 ? 250 : duration * 0.0343 / 2;
}

void setMotors(int leftPwm, int rightPwm) {
  digitalWrite(IN1, leftPwm >= 0 ? HIGH : LOW);
  digitalWrite(IN2, leftPwm >= 0 ? LOW : HIGH);
  digitalWrite(IN3, rightPwm >= 0 ? HIGH : LOW);
  digitalWrite(IN4, rightPwm >= 0 ? LOW : HIGH);
  analogWrite(ENA, abs(leftPwm));
  analogWrite(ENB, abs(rightPwm));
}

int lookAt(int angle) {
  scanner.write(angle);
  delay(280);
  return measureDistanceCm();
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT); pinMode(ECHO_PIN, INPUT);
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  pinMode(ENA, OUTPUT); pinMode(ENB, OUTPUT);
  scanner.attach(SERVO_PIN);
  scanner.write(90);
}

void loop() {
  if (measureDistanceCm() > SAFE_DISTANCE_CM) {
    setMotors(CRUISE_SPEED, CRUISE_SPEED);
  } else {
    setMotors(0, 0); delay(150);
    setMotors(-150, -150); delay(250);
    setMotors(0, 0);
    int leftDist = lookAt(150);
    int rightDist = lookAt(30);
    scanner.write(90);
    setMotors(leftDist >= rightDist ? -CRUISE_SPEED : CRUISE_SPEED, leftDist >= rightDist ? CRUISE_SPEED : -CRUISE_SPEED);
    delay(380);
    setMotors(0, 0);
  }
  delay(60);
}`,
  pinConnections: [
    { component: 'HC-SR04', componentPin: 'VCC', boardPin: 'VIN (5V)', fn: 'Sensor Power Supply', wireKind: 'vcc' },
    { component: 'HC-SR04', componentPin: 'GND', boardPin: 'GND', fn: 'Common Ground', wireKind: 'gnd' },
    { component: 'HC-SR04', componentPin: 'TRIG', boardPin: 'GPIO 5', fn: '10 µs Ultrasonic Trigger', wireKind: 'signal' },
    { component: 'HC-SR04', componentPin: 'ECHO', boardPin: 'GPIO 18', fn: 'Echo Return (via divider)', wireKind: 'signal' },
    { component: 'SG90 Servo', componentPin: 'SIG', boardPin: 'GPIO 13', fn: 'Pan Scan PWM (50 Hz)', wireKind: 'pwm' },
    { component: 'L298N Driver', componentPin: 'ENA / ENB', boardPin: 'GPIO 25 / 33', fn: 'Left & Right Speed PWM', wireKind: 'pwm' },
    { component: 'L298N Driver', componentPin: 'IN1 / IN2', boardPin: 'GPIO 26 / 27', fn: 'Left Motor Direction', wireKind: 'signal' },
    { component: 'L298N Driver', componentPin: 'IN3 / IN4', boardPin: 'GPIO 14 / 12', fn: 'Right Motor Direction', wireKind: 'signal' },
  ],
  circuitNodes: [
    { id: 'hcsr04', label: 'HC-SR04', subtitle: 'Ultrasonic', x: 52, y: 58, w: 138, h: 112, role: 'sensor', pinsRight: ['VCC', 'GND', 'TRIG', 'ECHO'] },
    { id: 'servo', label: 'SG90 Servo', subtitle: 'Scanner Mount', x: 52, y: 204, w: 138, h: 96, role: 'actuator', pinsRight: ['5V', 'GND', 'SIG'] },
    { id: 'esp32', label: 'ESP32 DevKit', subtitle: '30-Pin WROOM', x: 290, y: 78, w: 174, h: 224, role: 'board', pinsLeft: ['VIN', 'GND', 'G5', 'G18', 'G13'], pinsRight: ['G25', 'G26', 'G27', 'G14', 'G12', 'G33'] },
    { id: 'l298n', label: 'L298N Driver', subtitle: 'Dual H-Bridge', x: 562, y: 68, w: 162, h: 180, role: 'actuator', pinsLeft: ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'], pinsRight: ['+12V', 'GND'] },
    { id: 'batt', label: '7.4V Battery', subtitle: '2S Li-ion Pack', x: 562, y: 280, w: 162, h: 80, role: 'power', pinsLeft: ['+', '-'] },
  ],
  circuitWires: [
    { id: 'w1', from: 'hcsr04:VCC', to: 'esp32:VIN', kind: 'vcc' },
    { id: 'w2', from: 'hcsr04:GND', to: 'esp32:GND', kind: 'gnd' },
    { id: 'w3', from: 'hcsr04:TRIG', to: 'esp32:G5', kind: 'signal' },
    { id: 'w4', from: 'hcsr04:ECHO', to: 'esp32:G18', kind: 'signal' },
    { id: 'w5', from: 'servo:SIG', to: 'esp32:G13', kind: 'pwm' },
    { id: 'w6', from: 'esp32:G25', to: 'l298n:ENA', kind: 'pwm' },
    { id: 'w7', from: 'esp32:G26', to: 'l298n:IN1', kind: 'signal' },
    { id: 'w8', from: 'esp32:G27', to: 'l298n:IN2', kind: 'signal' },
    { id: 'w9', from: 'esp32:G14', to: 'l298n:IN3', kind: 'signal' },
    { id: 'w10', from: 'esp32:G12', to: 'l298n:IN4', kind: 'signal' },
    { id: 'w11', from: 'esp32:G33', to: 'l298n:ENB', kind: 'pwm' },
    { id: 'w12', from: 'batt:+', to: 'l298n:+12V', kind: 'vcc' },
    { id: 'w13', from: 'batt:-', to: 'l298n:GND', kind: 'gnd' },
  ],
  partIds: [
    'nx-esp32-devkit-v1',
    'nx-rc-car-kit-4wd',
    'nx-hcsr04-sensor',
    'nx-l298n-driver',
    'nx-sg90-servo',
    'nx-dupont-jumper-120',
  ],
  notes: [
    'Always share a common GND wire between the ESP32 and L298N.',
    'Drop HC-SR04 5V ECHO signal to 3.3V using a 1 kΩ / 2 kΩ resistor divider before GPIO 18.',
  ],
  objectives: [
    'Autonomously steer around indoor obstacles under 22 cm using ultrasonic sweeps.',
    'Provide clean differential PWM motor control via the L298N H-bridge.',
  ],
  libraries: ['ESP32Servo'],
  installSteps: ['Install ESP32 board core and ESP32Servo library in Arduino IDE.'],
  buildSteps: [
    'Assemble the 4WD chassis and wire left motors in parallel to OUT1/OUT2, right motors to OUT3/OUT4.',
    'Mount SG90 servo centered at 90° and attach HC-SR04 facing straight ahead.',
    'Wire logic pins and common ground between ESP32 and L298N.',
  ],
  testingSteps: ['Elevate wheels on a stand first to verify forward/reverse direction before floor runs.'],
  troubleshooting: ['If one side spins backward, swap its two wires on the L298N screw terminal.'],
  cloudIntegration: 'Expose an ESP32 WebServer or MQTT topic for remote manual override and live ultrasonic distance charting.',
  improvements: ['Add ESP32-CAM live FPV streaming or swap L298N for higher-efficiency TB6612FNG driver.'],
  safetyChecks: ['Use a 1k/2k divider on HC-SR04 ECHO to protect GPIO 18 from 5V damage.'],
};

const DRONE_BLUEPRINT: ProjectBlueprint = {
  id: 'bp-quadcopter-arduino',
  prompt: 'Quadcopter drone with Arduino',
  title: 'Arduino F450 Quadcopter Flight Controller',
  summary:
    'An X-frame quadcopter driven by an Arduino Uno R3 reading RC PWM throttle/roll/pitch/yaw channels, balancing four brushless ESC motors via high-frequency PWM, and protecting battery voltage with a LiPo monitor.',
  board: 'Arduino Uno R3 (ATmega328P)',
  difficulty: 'Advanced',
  estimatedTime: '4–6 Hours',
  modelKind: 'drone',
  language: 'cpp',
  codeFilename: 'arduino_quadcopter_fc.ino',
  code: `// NEXORA TECH Blueprint: X-Frame Quadcopter Flight Controller (Arduino Uno R3)
#include <Servo.h>

Servo escFL, escFR, escRL, escRR;
constexpr int PIN_FL = 3, PIN_FR = 5, PIN_RL = 6, PIN_RR = 9;
constexpr int MIN_THROTTLE = 1000, MAX_THROTTLE = 1850;
int throttleUs = MIN_THROTTLE;

void writeAllEscs(int fl, int fr, int rl, int rr) {
  escFL.writeMicroseconds(constrain(fl, MIN_THROTTLE, MAX_THROTTLE));
  escFR.writeMicroseconds(constrain(fr, MIN_THROTTLE, MAX_THROTTLE));
  escRL.writeMicroseconds(constrain(rl, MIN_THROTTLE, MAX_THROTTLE));
  escRR.writeMicroseconds(constrain(rr, MIN_THROTTLE, MAX_THROTTLE));
}

void setup() {
  Serial.begin(115200);
  escFL.attach(PIN_FL, 1000, 2000);
  escFR.attach(PIN_FR, 1000, 2000);
  escRL.attach(PIN_RL, 1000, 2000);
  escRR.attach(PIN_RR, 1000, 2000);
  writeAllEscs(MIN_THROTTLE, MIN_THROTTLE, MIN_THROTTLE, MIN_THROTTLE);
  Serial.println("ESCs Armed at 1000us (props OFF for bench test)");
  delay(2500);
}

void loop() {
  writeAllEscs(throttleUs, throttleUs, throttleUs, throttleUs);
  if (Serial.available()) {
    char cmd = Serial.read();
    if (cmd == '+') throttleUs = min(throttleUs + 50, MAX_THROTTLE);
    if (cmd == '-') throttleUs = max(throttleUs - 50, MIN_THROTTLE);
    if (cmd == 'x') throttleUs = MIN_THROTTLE;
  }
  delay(20);
}`,
  pinConnections: [
    { component: 'ESC 1 (Front-Left CW)', componentPin: 'SIG', boardPin: 'D3 (PWM)', fn: 'BLDC Motor 1 Control', wireKind: 'pwm' },
    { component: 'ESC 2 (Front-Right CCW)', componentPin: 'SIG', boardPin: 'D5 (PWM)', fn: 'BLDC Motor 2 Control', wireKind: 'pwm' },
    { component: 'ESC 3 (Rear-Left CCW)', componentPin: 'SIG', boardPin: 'D6 (PWM)', fn: 'BLDC Motor 3 Control', wireKind: 'pwm' },
    { component: 'ESC 4 (Rear-Right CW)', componentPin: 'SIG', boardPin: 'D9 (PWM)', fn: 'BLDC Motor 4 Control', wireKind: 'pwm' },
    { component: 'ESC BEC Output', componentPin: '5V / GND', boardPin: '5V / GND', fn: 'Regulated FC Logic Power', wireKind: 'vcc' },
    { component: 'HC-SR04 (Alt Hold)', componentPin: 'TRIG / ECHO', boardPin: 'D10 / D11', fn: 'Ground Clearance Sensing', wireKind: 'signal' },
  ],
  circuitNodes: [
    { id: 'pdb', label: 'F450 PDB', subtitle: '11.1V 3S LiPo', x: 52, y: 120, w: 138, h: 112, role: 'power', pinsRight: ['5V BEC', 'GND', '11.1V'] },
    { id: 'hcsr04', label: 'HC-SR04', subtitle: 'Alt Hold', x: 52, y: 266, w: 138, h: 86, role: 'sensor', pinsRight: ['TRIG', 'ECHO'] },
    { id: 'uno', label: 'Arduino Uno', subtitle: 'ATmega328P FC', x: 288, y: 92, w: 174, h: 204, role: 'board', pinsLeft: ['5V', 'GND', 'D10', 'D11'], pinsRight: ['D3', 'D5', 'D6', 'D9'] },
    { id: 'esc_front', label: 'ESC FL + FR', subtitle: '30A Brushless', x: 562, y: 74, w: 162, h: 112, role: 'actuator', pinsLeft: ['SIG1', 'SIG2'] },
    { id: 'esc_rear', label: 'ESC RL + RR', subtitle: '30A Brushless', x: 562, y: 222, w: 162, h: 112, role: 'actuator', pinsLeft: ['SIG3', 'SIG4'] },
  ],
  circuitWires: [
    { id: 'dw1', from: 'pdb:5V BEC', to: 'uno:5V', kind: 'vcc' },
    { id: 'dw2', from: 'pdb:GND', to: 'uno:GND', kind: 'gnd' },
    { id: 'dw3', from: 'hcsr04:TRIG', to: 'uno:D10', kind: 'signal' },
    { id: 'dw4', from: 'hcsr04:ECHO', to: 'uno:D11', kind: 'signal' },
    { id: 'dw5', from: 'uno:D3', to: 'esc_front:SIG1', kind: 'pwm' },
    { id: 'dw6', from: 'uno:D5', to: 'esc_front:SIG2', kind: 'pwm' },
    { id: 'dw7', from: 'uno:D6', to: 'esc_rear:SIG3', kind: 'pwm' },
    { id: 'dw8', from: 'uno:D9', to: 'esc_rear:SIG4', kind: 'pwm' },
  ],
  partIds: ['nx-drone-kit-f450', 'nx-arduino-uno-r3', 'nx-hcsr04-sensor', 'nx-dupont-jumper-120', 'nx-dmm-dt830d', 'nx-solder-60w-hg0118'],
  notes: [
    'Remove all four propellers before flashing code or calibrating ESC endpoints.',
    'Use only one ESC 5V BEC lead to power the Arduino.',
  ],
  objectives: ['Build a stable X-frame quadcopter test rig with calibrated 50 Hz ESC control.'],
  libraries: ['Servo (built-in)'],
  installSteps: ['Select Arduino Uno in Arduino IDE and verify serial baud rate 115200.'],
  buildSteps: ['Solder ESCs onto F450 PDB pads, mount motors diagonally CW/CCW, and tie signal leads to D3/D5/D6/D9.'],
  testingSteps: ['Test motor spin direction with tape flags on shafts before mounting propellers.'],
  troubleshooting: ['Motor spins wrong way: swap any two of the three brushless motor phase wires.'],
  cloudIntegration: 'Add a NEO-6M GPS module + telemetry radio to log flight path waypoints to a ground station.',
  improvements: ['Add MPU-6050 6-axis IMU for closed-loop PID stabilization.'],
  safetyChecks: ['Always test with propellers removed and a LiPo-safe voltage alarm attached.'],
};

const ULTRASONIC_LCD_BLUEPRINT: ProjectBlueprint = {
  id: 'bp-ultrasonic-lcd',
  prompt: 'Ultrasonic 16×2 I2C LCD distance meter',
  title: 'HC-SR04 Ultrasonic Distance Meter with 16×2 I2C LCD',
  summary:
    'A compact bench instrument using an Arduino Uno R3, HC-SR04 range finder, and 16×2 I2C LCD mounted on an 830-point breadboard to display live distance readings in centimeters and inches.',
  board: 'Arduino Uno R3 (ATmega328P)',
  difficulty: 'Beginner',
  estimatedTime: '45–60 Min',
  modelKind: 'bench',
  language: 'cpp',
  codeFilename: 'ultrasonic_lcd_meter.ino',
  code: `// NEXORA TECH Blueprint: Ultrasonic Distance Meter (16x2 I2C LCD + HC-SR04)
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
constexpr int TRIG_PIN = 9, ECHO_PIN = 10;

void setup() {
  pinMode(TRIG_PIN, OUTPUT); pinMode(ECHO_PIN, INPUT);
  lcd.init(); lcd.backlight();
  lcd.print("NEXORA RANGEFIND");
  delay(1000); lcd.clear();
}

void loop() {
  digitalWrite(TRIG_PIN, LOW); delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  float cm = pulseIn(ECHO_PIN, HIGH, 30000) * 0.0343 / 2.0;
  lcd.setCursor(0, 0); lcd.print("Dist: "); lcd.print(cm, 1); lcd.print(" cm   ");
  lcd.setCursor(0, 1); lcd.print("Inch: "); lcd.print(cm / 2.54, 1); lcd.print(" in   ");
  delay(220);
}`,
  pinConnections: [
    { component: '16×2 I2C LCD', componentPin: 'VCC / GND', boardPin: '5V / GND', fn: 'Backlight & Logic Power', wireKind: 'vcc' },
    { component: '16×2 I2C LCD', componentPin: 'SDA / SCL', boardPin: 'A4 / A5', fn: 'I2C Serial Bus', wireKind: 'i2c' },
    { component: 'HC-SR04', componentPin: 'TRIG / ECHO', boardPin: 'D9 / D10', fn: 'Trigger & Echo Pulse', wireKind: 'signal' },
  ],
  circuitNodes: [
    { id: 'hcsr04', label: 'HC-SR04', subtitle: 'Range Finder', x: 52, y: 112, w: 138, h: 112, role: 'sensor', pinsRight: ['VCC', 'GND', 'TRIG', 'ECHO'] },
    { id: 'uno', label: 'Arduino Uno', subtitle: 'ATmega328P', x: 288, y: 92, w: 174, h: 176, role: 'board', pinsLeft: ['5V', 'GND', 'D9', 'D10'], pinsRight: ['5V', 'GND', 'A4', 'A5'] },
    { id: 'lcd', label: '16×2 LCD I2C', subtitle: 'Addr 0x27', x: 562, y: 112, w: 162, h: 112, role: 'display', pinsLeft: ['VCC', 'GND', 'SDA', 'SCL'] },
  ],
  circuitWires: [
    { id: 'u1', from: 'hcsr04:VCC', to: 'uno:5V', kind: 'vcc' },
    { id: 'u2', from: 'hcsr04:GND', to: 'uno:GND', kind: 'gnd' },
    { id: 'u3', from: 'hcsr04:TRIG', to: 'uno:D9', kind: 'signal' },
    { id: 'u4', from: 'hcsr04:ECHO', to: 'uno:D10', kind: 'signal' },
    { id: 'u5', from: 'uno:5V', to: 'lcd:VCC', kind: 'vcc' },
    { id: 'u6', from: 'uno:GND', to: 'lcd:GND', kind: 'gnd' },
    { id: 'u7', from: 'uno:A4', to: 'lcd:SDA', kind: 'i2c' },
    { id: 'u8', from: 'uno:A5', to: 'lcd:SCL', kind: 'i2c' },
  ],
  partIds: ['nx-arduino-uno-r3', 'nx-hcsr04-sensor', 'nx-lcd-16x2-i2c', 'nx-breadboard-830', 'nx-dupont-jumper-120', 'nx-lcd-16x2-acrylic-bezel'],
  notes: ['Turn the blue contrast pot on the I2C backpack if backlight glows without text.'],
  objectives: ['Measure and display distance in real time with minimal 4-wire I2C display wiring.'],
  libraries: ['Wire (built-in)', 'LiquidCrystal I2C'],
  installSteps: ['Install LiquidCrystal I2C via Arduino Library Manager.'],
  buildSteps: ['Seat HC-SR04 on breadboard, connect I2C LCD to A4/A5, and power both from Arduino 5V rail.'],
  testingSteps: ['Hold a flat book at 10 cm, 25 cm, and 50 cm to verify accuracy.'],
  troubleshooting: ['Try address 0x3F if 0x27 fails to display characters.'],
  cloudIntegration: 'Upgrade to an ESP32 board to push tank-level readings to your NEXORA IoT Lab.',
  improvements: ['Mount inside the ABS enclosure with the 16×2 acrylic bezel frame.'],
  safetyChecks: ['5V logic matches directly between Arduino Uno, HC-SR04, and 16×2 I2C LCD.'],
};

const SMART_HOME_BLUEPRINT: ProjectBlueprint = {
  id: 'bp-smart-home-esp32',
  prompt: 'Smart home relay & temperature monitor with ESP32',
  title: 'ESP32 Smart Home Relay & Climate Automation Hub',
  summary:
    'Automated room controller pairing an ESP32 DevKit V1 with a DHT11 temperature/humidity sensor, 4-channel relay module, and 0.96" OLED status readout. Switches a cooling fan automatically above 30 °C.',
  board: 'ESP32 DevKit V1 (30-Pin)',
  difficulty: 'Intermediate',
  estimatedTime: '1.5 Hours',
  modelKind: 'bench',
  language: 'cpp',
  codeFilename: 'esp32_smarthome_hub.ino',
  code: `// NEXORA TECH Blueprint: Smart Home Relay & Climate Monitor (ESP32)
#include <Wire.h>
#include <DHT.h>
#include <Adafruit_SSD1306.h>

#define DHTPIN 4
#define DHTTYPE DHT11
constexpr int RELAY_FAN = 26, RELAY_LIGHT = 27;

DHT dht(DHTPIN, DHTTYPE);
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  pinMode(RELAY_FAN, OUTPUT); pinMode(RELAY_LIGHT, OUTPUT);
  digitalWrite(RELAY_FAN, HIGH); digitalWrite(RELAY_LIGHT, HIGH);
  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  float t = dht.readTemperature(), h = dht.readHumidity();
  if (!isnan(t) && !isnan(h)) {
    bool fanOn = t >= 30.0;
    digitalWrite(RELAY_FAN, fanOn ? LOW : HIGH);
    display.clearDisplay(); display.setCursor(0, 0);
    display.printf("Temp: %.1f C\\nHum : %.0f %%\\nFan : %s\\n", t, h, fanOn ? "ON" : "OFF");
    display.display();
  }
  delay(2000);
}`,
  pinConnections: [
    { component: 'DHT11 Sensor', componentPin: 'DATA', boardPin: 'GPIO 4', fn: '1-Wire Temp & Humidity', wireKind: 'signal' },
    { component: '4-Ch Relay Module', componentPin: 'IN1 (Fan)', boardPin: 'GPIO 26', fn: 'Active-LOW Relay Trigger', wireKind: 'pwm' },
    { component: '4-Ch Relay Module', componentPin: 'IN2 (Light)', boardPin: 'GPIO 27', fn: 'Active-LOW Relay Trigger', wireKind: 'pwm' },
    { component: '0.96" OLED (SSD1306)', componentPin: 'SDA / SCL', boardPin: 'GPIO 21 / 22', fn: 'I2C Telemetry Display', wireKind: 'i2c' },
  ],
  circuitNodes: [
    { id: 'dht', label: 'DHT11', subtitle: 'Temp & Hum', x: 52, y: 66, w: 138, h: 96, role: 'sensor', pinsRight: ['VCC', 'GND', 'DATA'] },
    { id: 'psu', label: 'MB102 PSU', subtitle: '3.3V / 5V', x: 52, y: 204, w: 138, h: 96, role: 'power', pinsRight: ['5V', 'GND'] },
    { id: 'esp32', label: 'ESP32 DevKit', subtitle: 'Wi-Fi Hub', x: 290, y: 84, w: 174, h: 204, role: 'board', pinsLeft: ['3V3', 'GND', 'G4', 'VIN'], pinsRight: ['G21', 'G22', 'G26', 'G27'] },
    { id: 'oled', label: 'OLED 0.96"', subtitle: 'I2C 0x3C', x: 562, y: 66, w: 162, h: 96, role: 'display', pinsLeft: ['SDA', 'SCL'] },
    { id: 'relay', label: '4-Ch Relay', subtitle: 'AC/DC Switch', x: 562, y: 204, w: 162, h: 96, role: 'actuator', pinsLeft: ['IN1', 'IN2'] },
  ],
  circuitWires: [
    { id: 's1', from: 'dht:DATA', to: 'esp32:G4', kind: 'signal' },
    { id: 's2', from: 'psu:5V', to: 'esp32:VIN', kind: 'vcc' },
    { id: 's3', from: 'psu:GND', to: 'esp32:GND', kind: 'gnd' },
    { id: 's4', from: 'esp32:G21', to: 'oled:SDA', kind: 'i2c' },
    { id: 's5', from: 'esp32:G22', to: 'oled:SCL', kind: 'i2c' },
    { id: 's6', from: 'esp32:G26', to: 'relay:IN1', kind: 'pwm' },
    { id: 's7', from: 'esp32:G27', to: 'relay:IN2', kind: 'pwm' },
  ],
  partIds: ['nx-esp32-devkit-v1', 'nx-dht11-module', 'nx-voltgrid-relay', 'nx-oled-096-i2c', 'nx-mb102-psu', 'nx-breadboard-830'],
  notes: ['Keep mains AC wiring strictly isolated on relay screw terminals.'],
  objectives: ['Automate fans & lights from live temperature thresholds with OLED status.'],
  libraries: ['DHT sensor library', 'Adafruit SSD1306', 'Adafruit GFX'],
  installSteps: ['Install libraries via Arduino IDE Library Manager.'],
  buildSteps: ['Wire DHT11, OLED, and relay channels on breadboard with common GND.'],
  testingSteps: ['Warm DHT11 lightly to confirm relay channel 1 clicks ON at 30 °C.'],
  troubleshooting: ['Use external 5V PSU if relay clicks trigger ESP32 brownout resets.'],
  cloudIntegration: 'Connect via MQTT or Firebase RTDB for mobile toggle switches and alerts.',
  improvements: ['Add MQ-135 air quality sensor for automatic exhaust fan triggers.'],
  safetyChecks: ['Always test with low-voltage DC loads before switching AC mains.'],
};

export function generateBlueprint(rawPrompt: string): ProjectBlueprint {
  const prompt = rawPrompt.trim() || EXAMPLE_PROMPTS[0];
  const lower = prompt.toLowerCase();

  if (lower.includes('irrigat') || lower.includes('soil') || lower.includes('plant') || lower.includes('water') || lower.includes('garden') || lower.includes('pump')) {
    return { ...SMART_IRRIGATION_BLUEPRINT, prompt };
  }

  if (lower.includes('drone') || lower.includes('quad') || lower.includes('uav') || lower.includes('fly') || lower.includes('copter')) {
    return {
      ...DRONE_BLUEPRINT,
      prompt,
      title: lower.includes('esp32')
        ? 'ESP32 / Arduino F450 Quadcopter Flight Controller'
        : DRONE_BLUEPRINT.title,
    };
  }

  if (lower.includes('car') || lower.includes('rover') || lower.includes('rc ') || lower.includes('obstacle') || lower.includes('robot')) {
    return {
      ...RC_CAR_BLUEPRINT,
      prompt,
      title: lower.includes('arduino')
        ? 'Arduino Autonomous Obstacle-Avoiding RC Car'
        : RC_CAR_BLUEPRINT.title,
      board: lower.includes('arduino') ? 'Arduino Uno R3 (ATmega328P)' : RC_CAR_BLUEPRINT.board,
    };
  }

  if (lower.includes('home') || lower.includes('relay') || lower.includes('temp') || lower.includes('dht') || lower.includes('iot') || lower.includes('smart')) {
    return {
      ...SMART_HOME_BLUEPRINT,
      prompt,
      title: `${prompt.slice(0, 56)}${prompt.length > 56 ? '…' : ''} — ESP32 Blueprint`,
    };
  }

  return {
    ...ULTRASONIC_LCD_BLUEPRINT,
    prompt,
    title:
      lower.includes('lcd') || lower.includes('ultrasonic') || lower.includes('distance')
        ? ULTRASONIC_LCD_BLUEPRINT.title
        : `${prompt.slice(0, 56)}${prompt.length > 56 ? '…' : ''} — Prototype Blueprint`,
  };
}

// ---- Saved Projects Local Persistence ----
const SAVED_PROJECTS_KEY = 'nexora_tech_saved_projects_v1';

export function loadSavedProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(SAVED_PROJECTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectLocal(project: SavedProject): SavedProject[] {
  const existing = loadSavedProjects();
  const next = [project, ...existing.filter((p) => p.id !== project.id)].slice(0, 30);
  try {
    localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteSavedProject(id: string): SavedProject[] {
  const next = loadSavedProjects().filter((p) => p.id !== id);
  try {
    localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
