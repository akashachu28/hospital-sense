// All mock data for HospitalSense dashboard

export type Severity = "critical" | "high" | "medium" | "low";
export type IncidentStatus = "New" | "Acknowledged" | "Dispatched" | "Resolved" | "False alarm";
export type IncidentType =
  | "fall" | "violence" | "restricted" | "infant" | "fire"
  | "wandering" | "bedexit" | "crowd" | "duress" | "tamper" | "object";

export interface Incident {
  id: string;
  type: IncidentType;
  title: string;
  severity: Severity;
  status: IncidentStatus;
  zone: string;
  floor: number;
  floorName: string;
  camera: string;
  time: string;      // "HH:MM"
  minsAgo: number;
  confidence: number;
  reason: string;
  signals: string[];
  responder?: string;
}

export interface Camera {
  id: string;
  floor: number;
  floorName: string;
  zone: string;
  status: "online" | "offline" | "degraded";
  fps: number;
  latencyMs: number;
  node: string;
}

export interface DetectionRule {
  id: string;
  type: IncidentType;
  name: string;
  enabled: boolean;
  sensitivityPct: number;
  zones: string;
  schedule: string;
  channels: string[];
  escalationMins: number;
}

export interface AuditEntry {
  id: string;
  time: string;
  user: string;
  role: string;
  action: string;
  object: string;
}

// ─── Incidents (15) ─────────────────────────────────────────────────────────

export const INCIDENTS: Incident[] = [
  {
    id: "INC-2046",
    type: "duress",
    title: "Staff duress signal — Ambulance Bay",
    severity: "high",
    status: "New",
    zone: "Ambulance Bay",
    floor: 0,
    floorName: "Ground",
    camera: "G-R4",
    time: "14:40",
    minsAgo: 2,
    confidence: 90,
    reason: "Panic button pressed and the staff member showed a hands-up defensive posture while a person stood within 1 m.",
    signals: ["Panic button pressed", "Defensive posture", "Person within 1 m", "Staff alone"],
  },
  {
    id: "INC-2045",
    type: "tamper",
    title: "Camera view blocked — Cafeteria",
    severity: "medium",
    status: "Acknowledged",
    zone: "Cafeteria",
    floor: 1,
    floorName: "Level 1",
    camera: "L1-R6",
    time: "14:33",
    minsAgo: 9,
    confidence: 95,
    reason: "More than 90 % of the frame went dark within 4 seconds and has stayed dark. Likely covered or knocked out of position.",
    signals: ["Frame blocked 92 %", "Sudden change", "Lasting 9 min"],
    responder: "Facilities / IT",
  },
  {
    id: "INC-2044",
    type: "fire",
    title: "Open flame detected — Staff Pantry",
    severity: "critical",
    status: "New",
    zone: "Staff Pantry",
    floor: 3,
    floorName: "Level 3",
    camera: "L3-R5",
    time: "14:41",
    minsAgo: 1,
    confidence: 97,
    reason: "Flame-colored region with flicker frequency typical of open fire, plus a rising smoke plume. Area growing 3× in 10 s.",
    signals: ["Flame signature", "Smoke plume rising", "Area growing 3× in 10 s", "No person in frame"],
  },
  {
    id: "INC-2043",
    type: "fall",
    title: "Person down beside bed 4 — ICU",
    severity: "high",
    status: "New",
    zone: "ICU",
    floor: 2,
    floorName: "Level 2",
    camera: "L2-R1",
    time: "14:39",
    minsAgo: 3,
    confidence: 94,
    reason: "Person moved from standing to horizontal on the floor in under 1.2 s and stayed motionless for 8 s beside bed 4.",
    signals: ["Posture: upright to floor", "Motionless 8 s", "No staff within 5 m"],
  },
  {
    id: "INC-2042",
    type: "infant",
    title: "Adult carrying infant approaching exit — Stairwell B",
    severity: "critical",
    status: "Dispatched",
    zone: "Stairwell B Exit",
    floor: 1,
    floorName: "Level 1",
    camera: "L1-R5",
    time: "14:35",
    minsAgo: 7,
    confidence: 96,
    reason: "Adult carrying an infant-sized bundle moved toward Stairwell B exit with no staff escort and no scheduled transfer on this route.",
    signals: ["Infant-sized bundle carried", "Heading to exit perimeter", "No escort pattern", "Door alarm armed"],
    responder: "Maternity Charge Nurse",
  },
  {
    id: "INC-2041",
    type: "violence",
    title: "Physical altercation — ER Waiting",
    severity: "critical",
    status: "Acknowledged",
    zone: "ER Waiting",
    floor: 0,
    floorName: "Ground",
    camera: "G-R1",
    time: "14:30",
    minsAgo: 12,
    confidence: 91,
    reason: "Two people in close contact with rapid arm movement; one was pushed against the wall. Aggression score above threshold for 6 s.",
    signals: ["Rapid arm motion", "Forced contact", "Aggression score 0.91", "Bystanders retreating"],
    responder: "Security Team A",
  },
  {
    id: "INC-2040",
    type: "violence",
    title: "Threatening posture toward front-desk staff — Registration",
    severity: "high",
    status: "Acknowledged",
    zone: "Registration",
    floor: 0,
    floorName: "Ground",
    camera: "G-R6",
    time: "14:21",
    minsAgo: 21,
    confidence: 87,
    reason: "Person leaned over the desk with raised arms and moved toward a staff member, who stepped back. No physical contact yet.",
    signals: ["Raised arms", "Fast approach to staff", "Staff retreating", "Aggression score 0.78"],
    responder: "Security Team B",
  },
  {
    id: "INC-2039",
    type: "wandering",
    title: "Resident crossing ward boundary — Behavioral Health",
    severity: "medium",
    status: "Resolved",
    zone: "Behavioral Health",
    floor: 3,
    floorName: "Level 3",
    camera: "L3-R2",
    time: "14:04",
    minsAgo: 38,
    confidence: 88,
    reason: "Person flagged as high elopement risk crossed the geofence at the corridor door during night hours.",
    signals: ["Geofence crossed", "Night hours", "Walking toward exit"],
    responder: "Behavioral Health Team",
  },
  {
    id: "INC-2038",
    type: "bedexit",
    title: "Fall-risk patient left bed — Ward A",
    severity: "medium",
    status: "Resolved",
    zone: "Ward A",
    floor: 2,
    floorName: "Level 2",
    camera: "L2-R2",
    time: "13:50",
    minsAgo: 52,
    confidence: 90,
    reason: "Patient on the fall-risk list moved from lying to standing without staff present. Alert fired before any fall.",
    signals: ["Lying to standing", "Fall-risk bed", "No staff within 3 m"],
    responder: "Charge Nurse",
  },
  {
    id: "INC-2037",
    type: "fall",
    title: "Possible fall near seating — Family Lounge",
    severity: "medium",
    status: "False alarm",
    zone: "Family Lounge",
    floor: 2,
    floorName: "Level 2",
    camera: "L2-R5",
    time: "13:38",
    minsAgo: 64,
    confidence: 71,
    reason: "Posture dropped quickly toward the floor but the person recovered within 3 s. Below the normal fall confidence threshold.",
    signals: ["Fast posture drop", "Recovered in 3 s", "Low confidence"],
    responder: "Rapid Response Team",
  },
  {
    id: "INC-2036",
    type: "fall",
    title: "Person down — Recovery Bay",
    severity: "high",
    status: "Resolved",
    zone: "Recovery",
    floor: 1,
    floorName: "Level 1",
    camera: "L1-R4",
    time: "13:17",
    minsAgo: 85,
    confidence: 90,
    reason: "Person moved to the floor between two bays and stayed down for 12 s. Staff arrived on scene within 55 s.",
    signals: ["Posture change", "Motionless 12 s"],
    responder: "Rapid Response Team",
  },
  {
    id: "INC-2035",
    type: "violence",
    title: "Escalating argument at the desk — Registration",
    severity: "medium",
    status: "Resolved",
    zone: "Registration",
    floor: 0,
    floorName: "Ground",
    camera: "G-R6",
    time: "13:05",
    minsAgo: 97,
    confidence: 82,
    reason: "Agitated posture and animated arm gestures toward staff. No physical contact. Caught at the earliest escalation stage.",
    signals: ["Agitated posture", "Aggression score 0.55"],
    responder: "Security Team B",
  },
  {
    id: "INC-2034",
    type: "fall",
    title: "Person down in corridor — Ward B",
    severity: "high",
    status: "Resolved",
    zone: "Ward B",
    floor: 2,
    floorName: "Level 2",
    camera: "L2-R3",
    time: "12:18",
    minsAgo: 124,
    confidence: 92,
    reason: "Person transitioned to the floor in the corridor and did not get up within 10 s. Staff reached them in 70 s.",
    signals: ["Posture change", "Motionless 10 s"],
    responder: "Rapid Response Team",
  },
  {
    id: "INC-2033",
    type: "violence",
    title: "Possible shoving near tray line — Cafeteria",
    severity: "low",
    status: "False alarm",
    zone: "Cafeteria",
    floor: 1,
    floorName: "Level 1",
    camera: "L1-R6",
    time: "12:01",
    minsAgo: 141,
    confidence: 66,
    reason: "Brief contact between two people with fast arm movement. Relaxed posture immediately afterwards. Staff confirmed joking.",
    signals: ["Brief contact", "Low confidence"],
  },
  {
    id: "INC-2032",
    type: "violence",
    title: "Raised voices and shoving — ER Waiting",
    severity: "medium",
    status: "Resolved",
    zone: "ER Waiting",
    floor: 0,
    floorName: "Ground",
    camera: "G-R1",
    time: "11:42",
    minsAgo: 160,
    confidence: 84,
    reason: "Two people with agitated posture; one shove detected. Contact ended within 3 s.",
    signals: ["Shove detected", "Aggression score 0.62"],
    responder: "Security Team A",
  },
];

// ─── Cameras (32) ────────────────────────────────────────────────────────────

function makeCameras(): Camera[] {
  const floors: { n: number; name: string; p: string; rooms: string[] }[] = [
    { n: 0, name: "Ground", p: "G", rooms: ["ER Waiting", "Main Entrance", "Pharmacy", "Ambulance Bay", "Radiology", "Registration"] },
    { n: 1, name: "Level 1", p: "L1", rooms: ["Maternity Ward", "NICU", "Operating Theatres", "Recovery", "Stairwell B Exit", "Cafeteria"] },
    { n: 2, name: "Level 2", p: "L2", rooms: ["ICU", "Ward A", "Ward B", "Cardiac Step-down", "Family Lounge", "Nurse Station"] },
    { n: 3, name: "Level 3", p: "L3", rooms: ["Pediatrics", "Behavioral Health", "Server Room", "Admin Offices", "Staff Pantry", "Rooftop Access"] },
  ];
  const cams: Camera[] = [];
  const latencies = [62, 68, 75, 80, 71, 77, 65, 83, 90, 70, 74, 69, 85, 72, 66, 78, 88, 93, 67, 73, 81, 76, 64, 70, 79, 86, 91, 68, 74, 83, 60, 72];
  let li = 0;
  floors.forEach((f) => {
    f.rooms.forEach((zone, i) => {
      cams.push({
        id: `${f.p}-R${i + 1}`,
        floor: f.n,
        floorName: f.name,
        zone,
        status: "online",
        fps: 15,
        latencyMs: latencies[li++ % latencies.length],
        node: `EDGE-0${f.n + 1}`,
      });
    });
    // 2 corridor cameras per floor
    cams.push({
      id: `${f.p}-C1`,
      floor: f.n,
      floorName: f.name,
      zone: "Corridor East",
      status: "online",
      fps: 15,
      latencyMs: latencies[li++ % latencies.length],
      node: `EDGE-0${f.n + 1}`,
    });
    cams.push({
      id: `${f.p}-C2`,
      floor: f.n,
      floorName: f.name,
      zone: "Corridor West",
      status: "online",
      fps: 15,
      latencyMs: latencies[li++ % latencies.length],
      node: `EDGE-0${f.n + 1}`,
    });
  });
  // Apply a few non-online statuses
  const setStatus = (id: string, status: Camera["status"], fps: number) => {
    const c = cams.find((x) => x.id === id);
    if (c) { c.status = status; c.fps = fps; }
  };
  setStatus("L1-C2", "offline", 0);
  setStatus("G-R4", "degraded", 9);
  setStatus("L2-C1", "degraded", 11);
  return cams;
}

export const CAMERAS: Camera[] = makeCameras();

// ─── Detection Rules (11) ────────────────────────────────────────────────────

export const RULES: DetectionRule[] = [
  {
    id: "rule-01",
    type: "fall",
    name: "Patient fall detection",
    enabled: true,
    sensitivityPct: 70,
    zones: "All patient floors",
    schedule: "24 / 7",
    channels: ["Console", "Push", "Nurse-call"],
    escalationMins: 2,
  },
  {
    id: "rule-02",
    type: "bedexit",
    name: "Bed exit — fall-risk beds",
    enabled: true,
    sensitivityPct: 60,
    zones: "ICU, Ward A, Ward B",
    schedule: "24 / 7",
    channels: ["Console", "Nurse-call"],
    escalationMins: 3,
  },
  {
    id: "rule-03",
    type: "wandering",
    name: "Wandering / elopement",
    enabled: true,
    sensitivityPct: 65,
    zones: "Behavioral Health, Pediatrics",
    schedule: "24 / 7",
    channels: ["Console", "Push"],
    escalationMins: 2,
  },
  {
    id: "rule-04",
    type: "violence",
    name: "Violence / aggression",
    enabled: true,
    sensitivityPct: 75,
    zones: "ER, Registration, Entrances",
    schedule: "24 / 7",
    channels: ["Console", "Push", "Pager"],
    escalationMins: 1,
  },
  {
    id: "rule-05",
    type: "restricted",
    name: "Restricted-area access & tailgating",
    enabled: true,
    sensitivityPct: 70,
    zones: "Pharmacy, OT, NICU, Server Room, Rooftop",
    schedule: "24 / 7",
    channels: ["Console", "Push"],
    escalationMins: 3,
  },
  {
    id: "rule-06",
    type: "infant",
    name: "Infant security",
    enabled: true,
    sensitivityPct: 85,
    zones: "Maternity, NICU, Stairwell B",
    schedule: "24 / 7",
    channels: ["Console", "Push", "Pager", "Overhead"],
    escalationMins: 0,
  },
  {
    id: "rule-07",
    type: "fire",
    name: "Fire and smoke",
    enabled: true,
    sensitivityPct: 80,
    zones: "All zones",
    schedule: "24 / 7",
    channels: ["Console", "Push", "Pager", "Overhead"],
    escalationMins: 0,
  },
  {
    id: "rule-08",
    type: "duress",
    name: "Staff duress (panic button + posture)",
    enabled: true,
    sensitivityPct: 75,
    zones: "ER, Ambulance Bay, Registration, Pharmacy",
    schedule: "24 / 7",
    channels: ["Console", "Push", "Pager"],
    escalationMins: 1,
  },
  {
    id: "rule-09",
    type: "tamper",
    name: "Camera tampering & blind spots",
    enabled: true,
    sensitivityPct: 80,
    zones: "All cameras",
    schedule: "24 / 7",
    channels: ["Console"],
    escalationMins: 5,
  },
  {
    id: "rule-10",
    type: "crowd",
    name: "Crowding and queue limits",
    enabled: true,
    sensitivityPct: 50,
    zones: "Main Entrance, ER Waiting",
    schedule: "06:00 – 22:00",
    channels: ["Console"],
    escalationMins: 10,
  },
  {
    id: "rule-11",
    type: "object",
    name: "Unattended object",
    enabled: false,
    sensitivityPct: 55,
    zones: "Main Entrance, Registration",
    schedule: "24 / 7",
    channels: ["Console"],
    escalationMins: 10,
  },
];

// ─── Audit log ───────────────────────────────────────────────────────────────

export const AUDIT: AuditEntry[] = [
  { id: "a1", time: "12:40", user: "S. Whitfield", role: "Risk & Compliance",   action: "Viewed incident report",        object: "INC-2034" },
  { id: "a2", time: "12:54", user: "M. Rivera",    role: "Security Operator",   action: "Exported evidence package",     object: "INC-2036" },
  { id: "a3", time: "13:09", user: "J. Okafor",    role: "Security Manager",    action: "Changed rule sensitivity",      object: "Restricted-area access" },
  { id: "a4", time: "13:15", user: "D. Patel",     role: "Charge Nurse",        action: "Viewed incident clip",          object: "INC-2038" },
  { id: "a5", time: "13:27", user: "M. Rivera",    role: "Security Operator",   action: "Acknowledged incident",         object: "INC-2041" },
  { id: "a6", time: "13:33", user: "S. Whitfield", role: "Risk & Compliance",   action: "Opened audit log",              object: "All users" },
  { id: "a7", time: "14:33", user: "M. Rivera",    role: "Security Operator",   action: "Viewed incident clip",          object: "INC-2042" },
  { id: "a8", time: "14:35", user: "J. Okafor",    role: "Security Manager",    action: "Dispatched response team",      object: "INC-2042" },
  { id: "a9", time: "14:39", user: "D. Patel",     role: "Charge Nurse",        action: "Acknowledged incident",         object: "INC-2043" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0, high: 1, medium: 2, low: 3,
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Critical", high: "High", medium: "Medium", low: "Low",
};

export const TYPE_LABEL: Record<IncidentType, string> = {
  fall: "Patient fall",
  violence: "Violence / aggression",
  restricted: "Restricted-area access",
  infant: "Infant security",
  fire: "Fire / smoke",
  wandering: "Wandering",
  bedexit: "Bed exit",
  crowd: "Crowding",
  duress: "Staff duress",
  tamper: "Camera tampering",
  object: "Unattended object",
};

export function activeIncidents() {
  return INCIDENTS.filter(
    (i) => i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched"
  );
}
