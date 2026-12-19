export type RiskLevel = 'low' | 'medium' | 'high' | 'inconclusive';

export type ScanCategory =
  | 'url'
  | 'email'
  | 'whatsapp'
  | 'file'
  | 'image'
  | 'video';

export type UserRole = 'user' | 'analyst' | 'admin' | 'guest';

export type ReviewStatus =
  | 'needs_review'
  | 'confirmed_threat'
  | 'false_positive'
  | 'inconclusive'
  | 'resolved';

export interface ScanIndicator {
  id: string;
  category: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'info';
  confidence?: number;
  evidenceSnippet?: string;
}

export interface TechnicalDetails {
  domainAge?: string;
  registrar?: string;
  dnsRecords?: string[];
  sslIssuer?: string;
  sslValidUntil?: string;
  ipAddress?: string;
  geoCountry?: string;
  asn?: string;
  fileEntropy?: number;
  fileSignature?: string;
  extractedLinks?: string[];
  senderHeaderAuth?: {
    spf: 'pass' | 'fail' | 'neutral' | 'none';
    dkim: 'pass' | 'fail' | 'neutral' | 'none';
    dmarc: 'pass' | 'fail' | 'neutral' | 'none';
  };
  qrCodeUrl?: string;
  detectedVisualText?: string;
  videoDurationSec?: number;
  sampledFramesCount?: number;
  suspiciousFrameTimestamps?: string[];
}

export interface ScanRecord {
  id: string;
  scanNumber: string;
  category: ScanCategory;
  target: string;
  targetDisplay: string;
  timestamp: string;
  riskLevel: RiskLevel;
  riskScore: number; // 0 to 100
  summary: string;
  verdictTitle: string;
  indicators: ScanIndicator[];
  evidence: string[];
  recommendations: string[];
  technicalDetails?: TechnicalDetails;
  fileMeta?: {
    name: string;
    size: number;
    type: string;
    sha256?: string;
    md5?: string;
  };
  emailMeta?: {
    sender: string;
    subject: string;
    recipient?: string;
  };
  whatsappMeta?: {
    mode: 'message' | 'link';
    senderPattern?: string;
    extractedLinkCount?: number;
  };
  imageMeta?: {
    dimensions?: string;
    hasQrCode?: boolean;
    extractedText?: string;
  };
  videoMeta?: {
    duration?: string;
    resolution?: string;
    framesAnalyzed?: number;
    analysisMode?: string;
    sha256?: string;
  };
  userId?: string;
  reportedAsFalsePositive?: boolean;
}

export interface InvestigationRecord {
  id: string;
  scanId: string;
  scanRecord: ScanRecord;
  target: string;
  scanType: ScanCategory;
  riskLevel: RiskLevel;
  reviewStatus: ReviewStatus;
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignedAnalyst: string;
  firstSeen: string;
  lastActivity: string;
  notes: {
    id: string;
    author: string;
    role: string;
    timestamp: string;
    text: string;
  }[];
  verdictExplanation?: string;
  tags: string[];
}

export interface ThreatIntelIndicator {
  id: string;
  indicator: string;
  type: 'domain' | 'url' | 'ipv4' | 'sha256' | 'sender_pattern';
  risk: RiskLevel;
  source: string;
  status: 'active' | 'monitoring' | 'deprecated';
  confidenceScore: number;
  lastUpdated: string;
  associatedCampaign?: string;
  notes: string;
}

export interface FalsePositiveReport {
  id: string;
  scanId: string;
  target: string;
  category: ScanCategory;
  originalClassification: RiskLevel;
  userExplanation: string;
  submittedAt: string;
  submittedBy: string;
  userId?: string;
  status: 'pending' | 'approved' | 'rejected';
  analystDecisionNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface AnalystCase {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'escalated' | 'closed';
  assignedTo: string;
  relatedScanIds: string[];
  findingsSummary: string;
  createdAt: string;
  updatedAt: string;
  timeline: {
    id: string;
    timestamp: string;
    author: string;
    action: string;
    details?: string;
  }[];
}

export interface UserPreferences {
  plainEnglishMode: boolean;
  autoWarnHighRisk: boolean;
  emailAlerts: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'active' | 'suspended' | 'pending';
  scansCount: number;
  createdAt: string;
  lastActive: string;
  twoFactorEnabled: boolean;
  department?: string;
  preferences?: UserPreferences;
}

export interface DetectionRule {
  id: string;
  name: string;
  category: 'url_heuristics' | 'content_analysis' | 'credential_harvesting' | 'file_entropy' | 'qr_redirection' | 'message_bombing';
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'enabled' | 'disabled';
  lastModified: string;
  author: string;
  matchesCount24h: number;
}

export interface SystemIntegration {
  id: string;
  name: string;
  service: string;
  category: 'threat_intel' | 'antivirus' | 'url_reputation' | 'ai_inference' | 'storage';
  status: 'connected' | 'unavailable' | 'needs_configuration';
  latencyMs?: number;
  lastSync: string;
  description: string;
  endpointMasked: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: UserRole;
  action: string;
  target: string;
  status: 'success' | 'failure' | 'warning';
  ipAddress: string;
  details?: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  version: string;
  category: string;
  deploymentStatus: 'production' | 'staging' | 'deprecated';
  evaluationDate: string;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
  avgLatencyMs: number;
  trainingSamples: number;
  notes: string;
}

export interface DatasetInfo {
  id: string;
  name: string;
  category: string;
  recordCount: number;
  validationStatus: 'validated' | 'processing' | 'flagged';
  lastUpdated: string;
  duplicateRatePct: number;
  unlabeledRatePct: number;
  source: string;
}

export interface IncidentInfo {
  id: string;
  title: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'mitigated' | 'resolved';
  owner: string;
  createdAt: string;
  resolvedAt?: string;
  affectedAssets: string[];
  timeline: {
    timestamp: string;
    message: string;
    author: string;
  }[];
}

export interface MessagingAlert {
  id: string;
  platform: 'whatsapp' | 'instagram';
  type: 'repeated_message' | 'message_bombing' | 'suspicious_link' | 'abnormal_velocity';
  senderId: string;
  senderName: string;
  messageCount: number;
  timeWindow: string;
  sampleText: string;
  riskLevel: RiskLevel;
  timestamp: string;
  recommendations: string[];
  status: 'active' | 'mitigated' | 'dismissed';
}

export interface BrowserProtectionEvent {
  id: string;
  url: string;
  domain: string;
  riskLevel: RiskLevel;
  timestamp: string;
  reason: string;
  actionTaken: 'warned' | 'bypassed' | 'returned_to_safety';
}

export interface BackupSnapshot {
  id: string;
  timestamp: string;
  size: string;
  type: string;
  status: 'success' | 'verified';
  checksum: string;
}

export interface ScannerSettings {
  maxFileSizeMb: string;
  supportedExtensions: string;
  scanTimeoutSec: string;
  guestScanLimitPerHour: string;
  urlRateLimitPerMin: string;
  highRiskThreshold: string;
  mediumRiskThreshold: string;
  historyRetentionDays: string;
}

export interface FeedbackItem {
  id: string;
  user: string;
  date: string;
  category: string;
  message: string;
  rating: number;
  status: 'pending' | 'reviewed' | 'action_taken';
}
