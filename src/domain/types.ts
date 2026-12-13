// Names follow the entities in PROJECT_SPEC section 10. This is sample data held in the browser.

export type LatLng = { lat: number; lng: number };

export type RequestStatus =
  | 'requested'
  | 'offered'
  | 'accepted'
  | 'en_route'
  | 'reached_patient'
  | 'picked_up'
  | 'going_to_hospital'
  | 'handed_over'
  | 'closed'
  | 'cancelled'
  | 'patient_not_found'
  | 'unfulfilled';

export type EmergencyType = 'accident' | 'cardiac' | 'breathing' | 'pregnancy' | 'other';

export type Facility = 'emergency' | 'icu' | 'trauma' | 'cardiac' | 'maternity';

export type Role = 'caller' | 'driver' | 'dispatcher' | 'hospital' | 'system';

export type Actor = { role: Role; nameKey?: string };

/** One movement of an ambulance. Position is worked out from the start time. */
export type Leg = {
  from: LatLng;
  to: LatLng;
  startedAt: number;
  durationMs: number;
  etaSeconds: number;
};

export type EmergencyRequest = {
  id: number;
  type: EmergencyType;
  status: RequestStatus;
  callerPhone: string;
  enteredBy: 'caller' | 'dispatcher';
  forSelf: boolean;
  familyPhone?: string;
  location: LatLng;
  createdAt: number;
  updatedAt: number;
  ambulanceId?: string;
  hospitalId?: string;
  token?: string;
  excludedAmbulances: string[];
  declinedHospitals: string[];
  duplicate: boolean;
  verified: boolean;
  ambulanceChanged: boolean;
  leg?: Leg;
  patient?: { name?: string; age?: string; note?: string };
  closeReason?: string;
  /** Background sample requests stay still until someone acts on them. */
  frozen?: boolean;
};

export type OfferResponse = 'accepted' | 'rejected' | 'timeout' | 'withdrawn';

export type Offer = {
  id: number;
  requestId: number;
  ambulanceId: string;
  sentAt: number;
  response?: OfferResponse;
  respondedAt?: number;
};

export type Ambulance = {
  id: string;
  vehicle: string;
  driverKey: string;
  driverPhone: string;
  available: boolean;
  lockedBy: number | null;
  position: LatLng;
  /** Set when updates stopped. Otherwise a new location arrives every few seconds. */
  gpsLostAt?: number;
};

export type Hospital = {
  id: string;
  nameKey: string;
  location: LatLng;
  beds: number;
  facilities: Facility[];
  updatedAt: number;
};

export type HospitalAlert = {
  id: number;
  requestId: number;
  hospitalId: string;
  sentAt: number;
  response: 'pending' | 'accepted' | 'declined' | 'no_reply';
  respondedAt?: number;
};

export type NotificationKind = 'offer' | 'accepted' | 'changed' | 'prearrival' | 'tracking';

export type Notification = {
  id: number;
  requestId: number;
  to: string;
  channel: 'sms' | 'push';
  kind: NotificationKind;
  attempts: { at: number; ok: boolean }[];
  status: 'delivered' | 'failed';
  token?: string;
};

export type DispatcherAlertKind =
  | 'no_ambulance'
  | 'cancel_after_pickup'
  | 'breakdown_after_pickup'
  | 'no_hospital'
  | 'hospital_declined'
  | 'hospital_no_reply'
  | 'message_failed'
  | 'breakdown'
  | 'offline_updates';

export type DispatcherAlert = {
  id: number;
  requestId: number;
  kind: DispatcherAlertKind;
  at: number;
  resolved: boolean;
};

export type AuditEntry = {
  id: number;
  at: number;
  actor: Actor;
  action: string;
  requestId?: number;
  reason?: string;
};

export type User = { name?: string; nameKey?: string; phone: string; emergencyContact: string };

export type Sessions = {
  caller?: { phone: string; location?: 'granted' | 'denied' };
  driver?: { ambulanceId: string };
  dispatcher?: { phone: string; lastSeenAt: number };
  hospital?: { hospitalId: string; lastSeenAt: number };
};

export type AppData = {
  /** Changes on every reset. */
  epoch: number;
  nextId: number;
  nextRequestId: number;
  callers: User[];
  requests: EmergencyRequest[];
  offers: Offer[];
  ambulances: Ambulance[];
  hospitals: Hospital[];
  hospitalAlerts: HospitalAlert[];
  notifications: Notification[];
  dispatcherAlerts: DispatcherAlert[];
  audit: AuditEntry[];
  sessions: Sessions;
};
