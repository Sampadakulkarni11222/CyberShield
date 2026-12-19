const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const outputPath = path.join(__dirname, 'CyberShield_Complete_Role_and_Feature_Guide.pdf');

// Create document with standard margins
const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 50, bottom: 50, left: 45, right: 45 },
  bufferPages: true,
  info: {
    Title: 'CyberShield - Complete Role, Feature and Tab Architecture Guide',
    Author: 'CyberShield Security Architecture Team',
    Subject: 'Comprehensive Specification and Operational Manual',
    Keywords: 'Cybersecurity, Threat Detection, RBAC, Scanners, AI, Architecture',
    CreationDate: new Date(),
  }
});

const writeStream = fs.createWriteStream(outputPath);
doc.pipe(writeStream);

// Design Palette
const C_BG_DARK = '#030712';
const C_PRIMARY = '#00838F'; // Printable deep cyan
const C_PRIMARY_ACCENT = '#00ACC1';
const C_SECONDARY = '#3949AB'; // Printable indigo
const C_TEXT_MAIN = '#1E293B';
const C_TEXT_MUTED = '#64748B';
const C_LINE = '#CBD5E1';
const C_CARD_BG = '#F8FAFC';
const C_CARD_BORDER = '#E2E8F0';
const C_RISK_HIGH = '#DC2626';
const C_RISK_MED = '#D97706';
const C_RISK_LOW = '#059669';

// Helpers
function addSectionHeader(title, subtitle = null) {
  doc.addPage();
  
  // Decorative top accent bar
  doc.rect(45, 50, 505, 3).fill(C_PRIMARY_ACCENT);
  
  doc.moveDown(0.8);
  doc.font('Helvetica-Bold').fontSize(18).fillColor(C_PRIMARY).text(title);
  if (subtitle) {
    doc.font('Helvetica-Oblique').fontSize(10).fillColor(C_TEXT_MUTED).text(subtitle);
  }
  doc.moveDown(0.6);
  doc.strokeColor(C_LINE).lineWidth(0.8).moveTo(45, doc.y).lineTo(550, doc.y).stroke();
  doc.moveDown(0.8);
}

function addSubSection(title) {
  doc.moveDown(0.6);
  doc.font('Helvetica-Bold').fontSize(13).fillColor(C_SECONDARY).text(title);
  doc.moveDown(0.3);
}

function addSubSubSection(title) {
  doc.moveDown(0.4);
  doc.font('Helvetica-Bold').fontSize(10.5).fillColor(C_TEXT_MAIN).text(title);
  doc.moveDown(0.2);
}

function addParagraph(text) {
  doc.font('Helvetica').fontSize(9.5).fillColor(C_TEXT_MAIN).lineGap(2.5).text(text);
  doc.moveDown(0.4);
}

function addBullet(title, desc) {
  const currentY = doc.y;
  doc.font('Helvetica-Bold').fontSize(9).fillColor(C_PRIMARY).text('• ', 55, currentY, { continued: true });
  doc.font('Helvetica-Bold').fillColor(C_TEXT_MAIN).text(`${title}: `, { continued: true });
  doc.font('Helvetica').fillColor(C_TEXT_MAIN).text(desc);
  doc.moveDown(0.25);
}

function addCalloutBox(title, text, type = 'info') {
  const boxY = doc.y + 4;
  const padding = 10;
  const width = 505;
  
  let borderColor = C_PRIMARY_ACCENT;
  let bgColor = '#F0FDFA';
  if (type === 'danger') {
    borderColor = C_RISK_HIGH;
    bgColor = '#FEF2F2';
  } else if (type === 'warning') {
    borderColor = C_RISK_MED;
    bgColor = '#FFFBEB';
  }
  
  doc.font('Helvetica-Bold').fontSize(9.5);
  const titleHeight = doc.heightOfString(title, { width: width - 24 });
  doc.font('Helvetica').fontSize(8.5);
  const textHeight = doc.heightOfString(text, { width: width - 24 });
  const totalHeight = titleHeight + textHeight + padding * 2 + 4;
  
  if (doc.y + totalHeight > 740) {
    doc.addPage();
  }
  
  const startY = doc.y + 2;
  doc.rect(45, startY, width, totalHeight).fillAndStroke(bgColor, borderColor);
  doc.rect(45, startY, 4, totalHeight).fill(borderColor);
  
  doc.fillColor(borderColor).font('Helvetica-Bold').fontSize(9.5).text(title, 56, startY + padding);
  doc.fillColor(C_TEXT_MAIN).font('Helvetica').fontSize(8.5).text(text, 56, startY + padding + titleHeight + 2, { width: width - 24 });
  
  doc.y = startY + totalHeight + 8;
}

function addTable(headers, rows, colWidths) {
  const startX = 45;
  const rowHeight = 20;
  
  // Header
  let currentY = doc.y + 4;
  doc.rect(startX, currentY, 505, rowHeight).fill('#E2E8F0');
  
  let currentX = startX;
  headers.forEach((h, i) => {
    doc.fillColor(C_TEXT_MAIN).font('Helvetica-Bold').fontSize(8.5)
       .text(h, currentX + 6, currentY + 5, { width: colWidths[i] - 12, align: 'left' });
    currentX += colWidths[i];
  });
  
  currentY += rowHeight;
  
  // Rows
  rows.forEach((row, rowIndex) => {
    if (currentY > 740) {
      doc.addPage();
      currentY = 55;
    }
    
    const isEven = rowIndex % 2 === 0;
    if (isEven) {
      doc.rect(startX, currentY, 505, rowHeight).fill('#F8FAFC');
    }
    doc.strokeColor(C_LINE).lineWidth(0.5).moveTo(startX, currentY + rowHeight).lineTo(startX + 505, currentY + rowHeight).stroke();
    
    currentX = startX;
    row.forEach((cell, cellIndex) => {
      doc.fillColor(C_TEXT_MAIN).font('Helvetica').fontSize(8)
         .text(cell, currentX + 6, currentY + 5, { width: colWidths[cellIndex] - 12, align: 'left' });
      currentX += colWidths[cellIndex];
    });
    
    currentY += rowHeight;
  });
  
  doc.y = currentY + 10;
}

// ============================================================================
// 1. COVER PAGE
// ============================================================================
doc.rect(0, 0, 595, 842).fill('#030712');

// Geometric tech accents on cover
doc.rect(45, 45, 505, 4).fill('#00F2FE');
doc.rect(45, 53, 140, 2).fill('#818CF8');

doc.moveDown(5);
doc.font('Helvetica-Bold').fontSize(36).fillColor('#FFFFFF').text('CyberShield');
doc.moveDown(0.2);
doc.font('Helvetica-Bold').fontSize(18).fillColor('#00F2FE').text('AI-Based Pre-Open Cyber Threat Detection & Protection System');
doc.moveDown(0.4);
doc.font('Helvetica').fontSize(12).fillColor('#94A3B8')
   .text('Complete Operational Architecture, Role Specifications & Feature Manual');

doc.moveDown(3);
doc.strokeColor('#1E293B').lineWidth(1).moveTo(45, doc.y).lineTo(550, doc.y).stroke();
doc.moveDown(1.5);

// Key Highlights on Cover Box
doc.rect(45, doc.y, 505, 140).fillAndStroke('#0C1425', '#1E293B');
const boxInnerY = doc.y + 16;
doc.fillColor('#00F2FE').font('Helvetica-Bold').fontSize(11).text('DOCUMENT SPECIFICATION METADATA', 60, boxInnerY);
doc.fillColor('#F8FAFC').font('Helvetica').fontSize(9.5).lineGap(4);
doc.text('• System Version: CyberShield v3.4 (Next.js 14 App Router, TypeScript, Tailwind CSS)', 60, boxInnerY + 22);
doc.text('• Scope: End-to-End Architectural Reference covering all 4 Roles and 18 Tabs', 60, boxInnerY + 40);
doc.text('• Core Paradigm: Pre-Open Air-Gapped Sandbox Inspection (Zero-Execution Guarantee)', 60, boxInnerY + 58);
doc.text('• Roles Defined: Guest (Public), Standard User, Security Analyst (SOC), and System Admin', 60, boxInnerY + 76);
doc.text('• Publication Date: November 2026 | Document Classification: Technical Specification', 60, boxInnerY + 94);

doc.y = boxInnerY + 130;
doc.moveDown(6);

doc.font('Helvetica-Bold').fontSize(9).fillColor('#64748B')
   .text('PROPRIETARY TECHNICAL ARCHITECTURE DOCUMENTATION — NOT FOR REDISTRIBUTION', 45, 760, { align: 'center', width: 505 });

// ============================================================================
// 2. EXECUTIVE SUMMARY & SYSTEM OVERVIEW
// ============================================================================
addSectionHeader('1. Executive Summary & Core Paradigm', 'Mission, Philosophy, and Technical Tenets');

addParagraph('CyberShield is an enterprise-grade pre-interaction cyber defense platform designed to inspect, evaluate, and neutralize suspicious digital assets before human users interact with them. In modern attack surfaces, over 91% of successful corporate breaches originate from spear-phishing emails, brand-impersonation URLs, weaponized documents with embedded macros, or social-engineered messaging lures.');

addCalloutBox(
  'THE "PRE-OPEN" PARADIGM & ZERO-EXECUTION GUARANTEE',
  'Unlike traditional post-infection antivirus software that reacts after an executable is run or after a browser lands on a malicious server, CyberShield evaluates the digital fingerprint in an isolated client-side sandbox. Submitted URLs are never navigated to by the user\'s workstation, and uploaded binaries are strictly parsed in memory without OS process spawning.',
  'info'
);

addSubSection('Multi-Vector Surface Coverage');
addParagraph('CyberShield consolidates six specialized inspection engines into a unified interface:');
addBullet('Web Links & Domains', 'Typosquatting Levenshtein distance, WHOIS registration age, SSL x509 issuer integrity, and dynamic form credential-harvesting heuristics.');
addBullet('Email Phishing & BEC', 'RFC-822 header parsing, SPF/DKIM/DMARC cryptographic validation, and psychological coercion scoring.');
addBullet('WhatsApp Messaging', 'Viral broadcast chain detection, URL shortener unpacking, carrier reward scams, and OTP theft lures.');
addBullet('File Risk & Binaries', 'Shannon binary entropy evaluation (0.00 to 8.00), disguised double extensions (.pdf.exe), macro AST extraction, and SHA-256 fingerprinting.');
addBullet('QR Codes (Quishing)', 'Visual OCR, physical sticker tampering detection, and destination validation for mobile parking and payment codes.');
addBullet('Video Safety', 'Frame-by-frame deepfake boundary analysis, voice cloning indicators, and deceptive cryptocurrency stream overlays.');

addSubSection('Visual Identity & Psychological UX Design');
addParagraph('The platform employs a Dark Midnight Void (#030712) background with Laser Cyan (#00F2FE), Cyber Violet (#818CF8), Hyper Emerald (#00FF9D), and Laser Crimson (#FF2A55). Every result features both an immediate plain-English explanation for non-technical users and an in-depth forensic view for security analysts.');

// ============================================================================
// 3. ROLE-BASED ACCESS CONTROL (RBAC) ARCHITECTURE
// ============================================================================
addSectionHeader('2. Role-Based Access Control (RBAC) Architecture', 'Four Distinct User Personas & Access Boundaries');

addParagraph('CyberShield strictly enforces access segmentation across four operational tiers. Each tier provides specialized views, telemetry depth, and operational privileges:');

addSubSection('1. Guest / Public User (Unauthenticated)');
addBullet('Primary Purpose', 'Frictionless evaluation of public web links without requiring credentials.');
addBullet('Accessible Tabs', 'Public Landing Page (/), Quick URL Scanner (/scanner/url), Sign In (/auth/login), and Register (/auth/register).');
addBullet('Operational Boundaries', 'Cannot upload local files or `.eml` archives. Scan records are stored temporarily in session memory only and are not permanently saved.');

addSubSection('2. Standard User (Consumer & Corporate Employee)');
addBullet('Primary Purpose', 'Self-service pre-interaction verification of links, emails, files, WhatsApp messages, and QR codes encountered during daily work.');
addBullet('Accessible Tabs', 'User Security Dashboard, all 6 Scanners, Scan History, Browser Extension Preview, Messaging Protection, and User Profile & Safety Hub.');
addBullet('Key UX Tenet', 'Plain-English translation of threat indicators, clear safety badges, and actionable next steps.');

addSubSection('3. Security Analyst (SOC Operator & Incident Responder)');
addBullet('Primary Purpose', 'Triaging high-risk dossiers, correlating multi-vector attack campaigns, analyzing IOCs, and resolving user false-positive reports.');
addBullet('Accessible Tabs', 'Analyst SOC Console, Priority Investigation Queue, Case Dossier Inspector, Threat Intelligence Feed, False Positive Review Stream, and SOC Incident Reports.');
addBullet('Key Capabilities', 'Can reclassify threat levels, assign investigations to team members, add forensic notes, and update global indicators.');

addSubSection('4. System Administrator (Platform & Governance Manager)');
addBullet('Primary Purpose', 'Global platform orchestration, user privilege management, AI model evaluation, detection rule calibration, and audit compliance.');
addBullet('Accessible Tabs', 'Admin Governance Console, User Management, Analyst Directory, Detection Rules Engine, Core Integrations, AI Models, System Health, and Audit Logs.');

addSubSection('Role Permission Comparison Matrix');
const rbacHeaders = ['Platform Capability', 'Guest', 'User', 'Analyst', 'Admin'];
const rbacWidths = [185, 75, 75, 85, 85];
const rbacRows = [
  ['Public URL Scanner', 'Yes (Session)', 'Yes (Saved)', 'Yes', 'Yes'],
  ['Multi-Vector Scanners (File/Email/WA)', 'No', 'Yes', 'Yes', 'Yes'],
  ['Scan History & CSV Export', 'No', 'Yes (Self)', 'Yes (All)', 'Yes (All)'],
  ['Browser & Messaging Protection', 'No', 'Yes', 'Yes', 'Yes'],
  ['Investigation Queue & Dossiers', 'No', 'No', 'Full Access', 'Full Access'],
  ['Threat Intelligence IOC Feed', 'No', 'No', 'Read/Write', 'Read/Write'],
  ['False Positive Triage', 'Submit Only', 'Submit Only', 'Approve/Reject', 'Approve/Reject'],
  ['Detection Rules Configuration', 'No', 'No', 'View Only', 'Full Control'],
  ['AI Model & Dataset Governance', 'No', 'No', 'View Only', 'Full Control'],
  ['User Role & Permission Management', 'No', 'No', 'No', 'Full Control'],
  ['System Health & Tamper Audit Logs', 'No', 'No', 'View Only', 'Full Control'],
];
addTable(rbacHeaders, rbacRows, rbacWidths);

// ============================================================================
// 4. PUBLIC & GUEST EXPERIENCE
// ============================================================================
addSectionHeader('3. Public & Guest Experience', 'Landing Page, Guest Scanning, and Authentication Flow');

addSubSection('Public Landing Page (/)');
addParagraph('The public landing page acts as both the product conversion portal and the educational front door for CyberShield:');
addBullet('Hero & Live Scanner Simulator', 'Features an interactive cyber terminal demonstrating real-time URL inspection, step checklists, and risk score generation.');
addBullet('Global Cyber Radar Grid', '3D holographic wireframe globe showing real-time threat intercept arcs between global defense nodes (Tokyo, US-East, Frankfurt).');
addBullet('Live Threat Intercept Marquee', 'Continuous streaming ticker of blocked attack vectors across geographic regions.');
addBullet('6 Threat Vector Cards', 'Interactive cards explaining everyday scam scenarios with one-click direct links into individual scanners.');
addBullet('Workflow Pipeline', 'Five clear steps: 1. Paste/Upload, 2. Safe Bubble Testing, 3. Spotting Tricks, 4. Safety Score, 5. Next Steps.');
addBullet('Trust & Transparency Banner', 'Prominent disclaimer reminding users that scan outputs are heuristic indicators and cannot replace defense-in-depth.');

addSubSection('Guest URL Scanner (/scanner/url)');
addParagraph('Allows any anonymous visitor to paste a URL and receive instant heuristic analysis. If the visitor wants to save the report or test files, a non-intrusive banner invites them to register a free account.');

addSubSection('Authentication Portals (/auth/login, /auth/register, /auth/forgot-password)');
addBullet('Multi-Role Quick Login', 'Provides pre-configured one-click credentials for User (user@demo.com), Analyst (analyst@demo.com), and Admin (admin@demo.com) with the uniform demo password "Demo@1234".');
addBullet('Registration Engine', 'Validates email syntax, enforces 8-character password security, and automatically provisions new signups with standard User privileges.');
addBullet('Forgot Password Simulator', 'Demonstrates secure password reset dispatch with client-side feedback.');

// ============================================================================
// 5. STANDARD USER ROLE — FEATURES & TABS BREAKDOWN (PART 1)
// ============================================================================
addSectionHeader('4. Standard User Role — Features & Tabs (Part 1)', 'Dashboards, Scanners & Core Workflows');

addSubSection('Tab 1: User Security Dashboard (/dashboard)');
addParagraph('The operational home screen for standard users, presenting security status in an intuitive, jargon-free format:');
addBullet('3-Step Beginner Guide', 'Visual prompt instructing users on how to copy suspicious links, submit them for air-gapped inspection, and read the verdict.');
addBullet('Core Protection Metrics', 'Four animated telemetry cards tracking Links Tested, Files Examined, Emails Checked, and Scams Stopped.');
addBullet('360° Perimeter Radar HUD', 'Circular animated radar displaying live threat blips and active defensive status.');
addBullet('Attack Surface Monitor', 'Real-time latency and health indicators for DNS Shield, TLS Validator, and Heuristic Engines.');
addBullet('Active Threat Callout Banner', 'Prominently highlights recently flagged dangerous items with direct "Review" links.');
addBullet('Inspection Launchpad', 'Six quick-action cards categorized for everyday non-technical scenarios.');
addBullet('Understandable Safety Breakdown', 'Progress bar indicators visualizing the percentage of Dangerous (Red), Caution (Yellow), Safe (Green), and Unconfirmed (Gray) scans.');
addBullet('Filterable Recent Table', 'Searchable table with risk filter chips (Dangerous, Caution, Safe) and quick "View Advice" buttons.');

addSubSection('Tab 2: Web Link / URL Scanner (/scanner/url)');
addParagraph('Evaluates suspicious hyperlinks before navigation occurs:');
addBullet('Inspection Engine', 'Examines destination domain age, WHOIS registrar data, certificate authority mismatch, and character Levenshtein distance.');
addBullet('Live Scanning HUD', 'Displays dynamic progress bar with sequential checkmarks for DNS routing, TLS audit, brand similarity, and form exfiltration checks.');
addBullet('Pre-loaded Quick Samples', 'One-click test samples: Fake PayPal Login (High Risk), Official GitHub Docs (Safe), and Fake Delivery SMS (Suspicious).');
addBullet('Dual-Mode Scan Result Panel', 'Offers "Simple Guide (For Everyone)" with plain-English meaning and actionable safety steps, alongside "Technical Details (For IT)" with raw DNS A/MX records and SSL issuer attributes.');

addSubSection('Tab 3: Email Phishing & BEC Scanner (/scanner/email)');
addParagraph('Detects Business Email Compromise (BEC), CEO impersonation, and sender spoofing:');
addBullet('Dual Input Modes', 'Users can paste raw headers and email body text or upload a standard `.eml` message file.');
addBullet('Cryptographic Authentication', 'Evaluates SPF, DKIM, and DMARC alignment status to identify sender domain spoofing.');
addBullet('Linguistic Coercion Engine', 'Scans for artificial urgency keywords ("confidential NDA", "wire immediately", "buy gift cards").');
addBullet('Sample BEC Dispatch', 'Pre-loaded button loads an executive wire transfer lure impersonating CEO David Vance.');

addSubSection('Tab 4: WhatsApp Message & Link Guard (/scanner/whatsapp)');
addParagraph('Guards against viral messaging fraud without reading private chats:');
addBullet('Message Text vs. Shared Link Tabs', 'Dedicated inputs tailored for forwarded WhatsApp broadcast texts or standalone group invite links.');
addBullet('Viral Forwarding Heuristics', 'Identifies viral loop phrasing ("forward to 5 groups to unlock $500 gift card").');
addBullet('URL Shortener Unpacker', 'Extracts and follows nested redirects from bit.ly, tinyurl, and vercel.app links.');

// ============================================================================
// 6. STANDARD USER ROLE — FEATURES & TABS BREAKDOWN (PART 2)
// ============================================================================
addSectionHeader('5. Standard User Role — Features & Tabs (Part 2)', 'Files, Vision, History, Protection & Profile');

addSubSection('Tab 5: File Risk & Malware Vault (/scanner/file)');
addParagraph('Enables safe static file examination without running code:');
addBullet('Air-Gapped Dropzone', 'Accepts files up to 50 MB across 10 extensions (.pdf, .docx, .xlsx, .exe, .zip, .dll, .ps1, .jar, .scr, .msi).');
addBullet('Shannon Entropy Analysis', 'Calculates binary randomness on a 0.00 to 8.00 scale. Compressed malicious payloads typically register above 7.50.');
addBullet('Disguised Extension Detection', 'Identifies double extensions such as "Quarterly_Tax_Statement_2026.pdf.exe" designed to trick operating system hiding settings.');
addBullet('Cryptographic Hashing', 'Computes SHA-256 and MD5 hashes for threat database cross-referencing.');

addSubSection('Tab 6: Image & QR-Code / Quishing Scanner (/scanner/image)');
addParagraph('Guards against physical and visual QR code attacks:');
addBullet('Optical Character Recognition (OCR)', 'Extracts embedded textual instructions and payment prompts from screenshots and camera uploads.');
addBullet('Quishing Decoupling', 'Decodes the raw URL contained inside the QR code and pipes it through the URL threat heuristic engine.');
addBullet('Parking Meter Tamper Sample', 'Simulates physical parking sticker tampering with fraudulent payment collection endpoints.');

addSubSection('Tab 7: Video Safety & Deepfake Scanner (/scanner/video)');
addParagraph('Inspects video files for synthetic manipulation:');
addBullet('Deepfake Frame Analysis', 'Inspects facial boundary coherence, eye-blink frequency, and synthetic speech synchronization.');
addBullet('Crypto Stream Lure Detector', 'Identifies unauthorized celebrity footage overlaid with promotional QR codes.');

addSubSection('Tab 8: Scan History (/history)');
addParagraph('Central archive of all previous scans generated during the session:');
addBullet('Search & Multi-Filter', 'Filter by scan ID, target string, category, risk level, or date range.');
addBullet('Export Capabilities', 'Export records directly to formatted CSV files for corporate reporting.');
addBullet('Re-inspection Launcher', 'One-click button re-opens any historical scan record directly in its respective scanner.');

addSubSection('Tab 9: Browser Extension Prototype (/browser-protection & /warning)');
addParagraph('Preview of the proposed client extension and blocking workflow:');
addBullet('Compact Extension Popup', 'Simulates a 360px browser toolbar action popup displaying real-time tab reputation and threat score.');
addBullet('Interstitial Warning Page', 'Simulates a full-page browser block screen explaining why a page was intercepted with "Return to Safety" and "Override" buttons.');

addSubSection('Tab 10: Defensive Messaging Guard (/messaging-protection)');
addParagraph('Protects WhatsApp Web and Instagram Web from spam floods:');
addBullet('Spam-Bombing Mitigation', 'Detects rapid burst messaging from automated bots and allows one-click notification silencing.');

addSubSection('Tab 11: User Profile & Personal Safety Hub (/profile)');
addParagraph('A friendly personal protection control center:');
addBullet('Safety Level Meter', 'Visual progress indicator displaying high protection status.');
addBullet('Everyday Safety Guide', 'Practical rules of thumb for spotting fake links, emergency CEO requests, and double extensions.');
addBullet('Display Preferences', 'Switches for Plain-English Mode, Automatic High-Risk Warning, and Scan Notifications.');

// ============================================================================
// 7. SECURITY ANALYST ROLE — SOC CONSOLE & INVESTIGATIONS
// ============================================================================
addSectionHeader('6. Security Analyst Role — SOC Operations', 'Console, Investigation Queue, Threat Intel & Cases');

addSubSection('Tab 1: SOC Command Dashboard (/analyst/dashboard)');
addParagraph('The primary operations hub for Tier 1 and Tier 2 Security Operations Center (SOC) analysts:');
addBullet('Threat Level Indicator', 'Prominently flashes "THREAT LEVEL: ELEVATED" based on aggregate heuristic signals.');
addBullet('Operational Metrics', 'Tracks Total Dossiers (4 added past 24h), Awaiting Review (immediate analyst sign-off), Active SOC Cases (Critical priority), and Pending False Positives.');
addBullet('Priority Investigation Queue', 'Displays high-impact threat dossiers requiring analyst classification with one-click "Triage" buttons.');
addBullet('IOC Ingest Stream', 'Real-time telemetry feed of ingested indicators across domains, URLs, and hashes.');
addBullet('Active Security Cases & False Positive Reviews', 'Quick access cards to open incident response cases and user appeal submissions.');

addSubSection('Tab 2: Investigation Queue & Case Dossier (/analyst/investigations & /[id])');
addParagraph('Full forensic review suite for suspicious telemetry:');
addBullet('Investigation Queue Table', 'Filter dossiers by Review Status (Needs Review, Confirmed Threat, False Positive, Inconclusive, Resolved), Risk Level, and Assigned Analyst.');
addBullet('Comprehensive Case Dossier', 'Detailed examination panel displaying:');
doc.font('Helvetica').fontSize(8.5).fillColor(C_TEXT_MAIN)
   .text('   - Evaluated target string, category, threat score, and submission timestamp.\n' +
         '   - Extracted heuristic indicators with severity ratings and evidence snippets.\n' +
         '   - Observable telemetry notes (WHOIS age, dynamic DNS, ASN routing, Shannon entropy).\n' +
         '   - Technical DNS resolution records and SSL x509 handshake parameters.\n' +
         '   - Interactive Analyst Sign-off Buttons: "Confirm Threat", "Mark False Positive", "Mark Inconclusive", "Resolve".\n' +
         '   - SOC Internal Notes Log with timestamp, author name, and analyst role tags.');

addSubSection('Tab 3: Threat Intelligence Feed (/analyst/threat-intelligence)');
addParagraph('Searchable repository of Indicators of Compromise (IOCs):');
addBullet('Indicator Types', 'Covers domain, url, ipv4, sha256, and sender_pattern.');
addBullet('Confidence Scoring', 'Every indicator carries a verified confidence score from 0 to 100 based on multi-source correlation.');
addBullet('Associated Campaigns', 'Links indicators to recognized threat campaigns (e.g., "Operation SilentPayroll", "CryptoLocker Variant B").');

addSubSection('Tab 4: False Positive Review Stream (/analyst/false-positives)');
addParagraph('Dedicated triage queue for user-contested classifications:');
addBullet('Appeal Review', 'Compares the original automated heuristic classification against the user\'s submitted explanation.');
addBullet('Analyst Decisioning', 'Analyst can approve the appeal (re-calibrating the heuristic rule) or reject it with explanatory notes.');

addSubSection('Tab 5: Security Cases & Incident Response (/analyst/cases)');
addParagraph('Multi-scan correlated incident tracking for complex threat campaigns:');
addBullet('Case Grouping', 'Aggregates multiple related scan IDs into an overarching incident with priority classification (Critical, High, Medium, Low).');
addBullet('Case Timeline & Findings', 'Tracks chronological response milestones and investigative summaries.');

addSubSection('Tab 6 & 7: Reports, Feedback & Analyst Profile (/analyst/reports, /feedback, /profile)');
addParagraph('Reporting tools for executive threat briefings, heuristic accuracy feedback loops, and analyst credentials management.');

// ============================================================================
// 8. SYSTEM ADMINISTRATOR ROLE — GOVERNANCE & OPERATIONS
// ============================================================================
addSectionHeader('7. System Administrator Role — Platform Governance', 'User Management, Rules Engine, AI Models & Auditing');

addSubSection('Tab 1: Platform Administration Console (/admin/dashboard)');
addParagraph('Executive dashboard displaying platform health, governance parameters, and system infrastructure:');
addBullet('Executive Metrics', 'Tracks Registered Users (with pending approval count), Total Scans Ingested, Active Detection Rules (497 matches / 24h), and Integrations Online.');
addBullet('Core Service Connectors Grid', 'Monitors real-time latencies (ms) and connection states for multi-engine clusters.');
addBullet('Administrative Audit Stream', 'Live feed of administrative actions, role updates, and rule modifications.');

addSubSection('Tab 2: User & Role Management (/admin/users, /[id], /analysts, /roles)');
addParagraph('Comprehensive user access control and credential administration:');
addBullet('User Directory Table', 'Search, filter, and view user details, roles, departments, and MFA enrollment status.');
addBullet('Role Escalation & Suspension', 'Admins can promote standard Users to Security Analysts, suspend malicious accounts, or reset credentials.');
addBullet('Analyst Directory (/admin/analysts)', 'Tracks analyst operational quotas, specialization areas, and active dossier load.');
addBullet('Roles & Permissions Matrix (/admin/roles)', 'Configures global permissions across Guest, User, Analyst, and Administrator tiers.');

addSubSection('Tab 3: Detection Rules Engine (/admin/detection-rules)');
addParagraph('Live tuning and configuration of underlying heuristic detection algorithms:');
addBullet('Rule Inventory', 'Manage rules for Brand Typosquat Distance, Shannon Entropy Limits, Macro Blockers, and Quishing Thresholds.');
addBullet('Dynamic Controls', 'Toggle rules on/off, change severity weighting (High, Medium, Low), and review 24-hour match counts.');

addSubSection('Tab 4: Core Integrations & Cluster Health (/admin/integrations & /system-health)');
addParagraph('Monitors operational status of supporting backend microservices:');
addBullet('Service Registry', 'Tracks Sandbox Cluster A, WHOIS Database Replica, Reverse DNS Resolver, and SSL Cert Transparency Monitor.');
addBullet('Health Telemetry', 'Displays response latencies (e.g., 4ms, 12ms, 28ms), endpoint masking, and CPU/Memory utilization.');

addSubSection('Tab 5: AI Models, Datasets & Governance (/admin/models, /datasets, /model-evaluation)');
addParagraph('Machine learning model monitoring and evaluation metrics:');
addBullet('Model Registry', 'Tracks PhishGuard-NLP v3.2, VisionQuish-OCR v2.1, and DeepfakeGuard-Vision v1.8.');
addBullet('Performance Benchmarking', 'Monitors F1-score (98.4%), Precision (98.9%), Recall (97.9%), and dataset training versions.');

addSubSection('Tab 6: Operations, Audit Logs & Incidents (/admin/audit-logs, /incidents, /backup-recovery)');
addParagraph('Tamper-evident governance and disaster recovery:');
addBullet('Immutable Audit Trail', 'Cryptographically ordered log tracking Actor, Action, Target, and ISO-8601 Timestamp.');
addBullet('Backup & Snapshots', 'Generates automated telemetry backups and disaster recovery snapshots.');

// ============================================================================
// 9. ARCHITECTURAL ROADMAP FOR FUTURE BACKEND
// ============================================================================
addSectionHeader('8. Future Backend & AI/ML Integration Roadmap', 'Path from Frontend Demonstration to Live Threat Engine');

addParagraph('CyberShield was engineered from inception with strict TypeScript interfaces, decoupled data stores, and standardized payload models. Transitioning from the current demonstration layer to a full production backend requires zero frontend refactoring.');

addSubSection('Phase 1: RESTful API & Microservices Schema');
addParagraph('The client dispatchers in `src/lib/store.tsx` are designed to directly map to a Python FastAPI or Node.js microservice architecture:');
addBullet('POST /api/v1/scans/url', 'Accepts `{ url: string }`, returns fully populated `ScanRecord` payload with live WHOIS and TLS parsing.');
addBullet('POST /api/v1/scans/file', 'Accepts `multipart/form-data`, routes file to isolated Cuckoo / Firejail sandbox, returns entropy and AST macro analysis.');
addBullet('POST /api/v1/scans/email', 'Accepts RFC-822 string or `.eml`, executes live DNS SPF/DMARC resolution, returns BEC score.');

addSubSection('Phase 2: Database Persistence & Message Queues');
addBullet('Relational Persistence', 'PostgreSQL database utilizing the exact schema defined in `src/types/index.ts` for users, scans, investigations, and audit logs.');
addBullet('Asynchronous Analysis Queue', 'Redis and Celery / BullMQ workers to handle heavy file sandbox execution and video deepfake neural inference asynchronously.');

addSubSection('Phase 3: Live Threat Intelligence Connectors');
addBullet('External Threat Feeds', 'Automated webhook ingestion from AlienVault OTX, VirusTotal v3, AbuseIPDB, and CIRCL MISP.');
addBullet('Real-Time Browser Extension', 'Native Chromium Manifest v3 extension communicating with the CyberShield API via secure WebSockets.');

// ============================================================================
// FOOTER & PAGE NUMBERING (Applied to all pages)
// ============================================================================
const range = doc.bufferedPageRange();
for (let i = range.start; i < range.start + range.count; i++) {
  doc.switchToPage(i);
  
  // Skip cover page for numbering
  if (i > 0) {
    // Disable bottom margin check so footer text never triggers an auto page-break
    doc.page.margins.bottom = 0;
    
    // Header
    doc.strokeColor(C_LINE).lineWidth(0.5).moveTo(45, 36).lineTo(550, 36).stroke();
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C_PRIMARY).text('CYBERSHIELD // ARCHITECTURAL SPECIFICATION', 45, 24, { lineBreak: false });
    doc.font('Helvetica').fontSize(7.5).fillColor(C_TEXT_MUTED).text('AI-Based Pre-Open Threat Protection', 380, 24, { align: 'right', width: 170, lineBreak: false });
    
    // Footer
    doc.strokeColor(C_LINE).lineWidth(0.5).moveTo(45, 805).lineTo(550, 805).stroke();
    doc.font('Helvetica').fontSize(7.5).fillColor(C_TEXT_MUTED).text('CyberShield Security Platform · Confidential & Proprietary', 45, 812, { lineBreak: false });
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C_PRIMARY).text(`Page ${i + 1} of ${range.count}`, 450, 812, { align: 'right', width: 100, lineBreak: false });
  }
}

doc.end();

writeStream.on('finish', () => {
  console.log(`SUCCESS: PDF generated successfully at ${outputPath}`);
});
