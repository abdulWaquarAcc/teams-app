// Generates DynamoDB batch-write request files with 30 sample projects.
// Usage: node backend/seed-gen.mjs  ->  backend/seed-batch-1.json, seed-batch-2.json
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const TABLE = 'hiltom-poc-projects';

const projects = [
  ['Nova Design System 3.0', 'Vanguard Digital', 'Design Systems', 'Active', 'Critical', 84500, '2026-12-28', 'Multi-brand Figma token architecture, accessible React component primitives, and automated Storybook documentation.'],
  ['Predictive Churn Engine', 'FinPulse Corp', 'AI & Data', 'Active', 'High', 125000, '2027-01-15', 'Real-time customer telemetry pipeline with gradient-boosted retention scoring and CRM webhook triggers.'],
  ['Zero-Trust Mesh Migration', 'Aether Cloud', 'Cloud Infra', 'Pending', 'Critical', 96000, '2027-01-09', 'Migrating 42 microservices across multi-region Kubernetes clusters with mTLS service mesh enforcement.'],
  ['Global Q1 Brand Campaign', 'Lumina Health', 'Marketing', 'Completed', 'Medium', 48000, '2026-11-30', 'Interactive product launch microsite, video motion assets, and attribution analytics dashboard.'],
  ['Checkout Latency Optimization', 'CartSphere Retail', 'Engineering', 'Active', 'High', 62000, '2026-12-22', 'Edge caching strategy and GraphQL persisted queries targeting sub-120ms global checkout responsiveness.'],
  ['Executive BI Telemetry Portal', 'Stratos Logistics', 'AI & Data', 'On Hold', 'Low', 39500, '2027-02-14', 'Unified warehouse KPI visualization and fleet route efficiency forecasting. Paused pending ERP API v2 release.'],
  ['Mobile Biometric Auth SDK', 'NeoBank Europe', 'Engineering', 'Pending', 'High', 74000, '2027-01-20', 'Passkey and WebAuthn native wrapper for iOS and Android banking applications.'],
  ['Enterprise Accessibility Audit', 'CivicWorks Gov', 'Design Systems', 'Completed', 'Medium', 31000, '2026-12-05', 'Full WCAG 2.2 AA compliance remediation, screen-reader testing, and high-contrast theme tokens.'],
  ['Data Lake Consolidation', 'Meridian Energy', 'Cloud Infra', 'Active', 'High', 142000, '2027-03-01', 'Merge six regional data warehouses into a single governed lakehouse with column-level access control.'],
  ['Customer 360 Profile Service', 'BrightPath Telecom', 'Engineering', 'Active', 'Critical', 118000, '2027-02-10', 'Unified customer identity graph exposed through a low-latency GraphQL gateway.'],
  ['Holiday Email Personalization', 'Lumina Health', 'Marketing', 'Pending', 'Medium', 27500, '2027-01-05', 'Segment-driven email journeys with send-time optimization and A/B subject testing.'],
  ['Fraud Signal Scoring Model', 'NeoBank Europe', 'AI & Data', 'Active', 'Critical', 156000, '2027-02-28', 'Streaming feature store and ensemble model for real-time card transaction risk scoring.'],
  ['Design Token Pipeline', 'Vanguard Digital', 'Design Systems', 'Completed', 'Low', 22000, '2026-11-15', 'Automated sync from Figma variables to CSS, iOS, and Android token packages.'],
  ['Kubernetes Cost Governance', 'Aether Cloud', 'Cloud Infra', 'Active', 'Medium', 58000, '2027-01-31', 'Namespace-level cost allocation, right-sizing recommendations, and budget alerts.'],
  ['Loyalty App Redesign', 'CartSphere Retail', 'Design Systems', 'Pending', 'High', 69000, '2027-03-15', 'End-to-end redesign of the rewards mobile experience with new onboarding and tier visualization.'],
  ['Supply Chain Digital Twin', 'Stratos Logistics', 'AI & Data', 'On Hold', 'Medium', 133000, '2027-04-30', 'Simulation model of warehouse and fleet operations. Waiting on sensor data licensing.'],
  ['API Gateway Modernization', 'CivicWorks Gov', 'Engineering', 'Active', 'High', 87000, '2027-02-05', 'Replace legacy SOAP endpoints with rate-limited REST and OAuth 2.0 client credentials.'],
  ['Brand Refresh Launch Event', 'Meridian Energy', 'Marketing', 'Completed', 'Medium', 41000, '2026-10-20', 'Hybrid launch event with livestream production, press kit, and social campaign.'],
  ['Observability Platform Rollout', 'BrightPath Telecom', 'Cloud Infra', 'Pending', 'High', 91000, '2027-02-20', 'Centralized tracing, metrics, and log pipelines with SLO dashboards for 60 services.'],
  ['Conversational Support Assistant', 'FinPulse Corp', 'AI & Data', 'Active', 'High', 109000, '2027-03-10', 'Retrieval-augmented chat assistant for tier-1 support with human handoff and audit logging.'],
  ['Payments Reconciliation Service', 'CartSphere Retail', 'Engineering', 'Active', 'Critical', 97500, '2026-12-30', 'Automated daily reconciliation across three payment providers with exception queues.'],
  ['Partner Portal UX Overhaul', 'Aether Cloud', 'Design Systems', 'On Hold', 'Low', 35000, '2027-05-12', 'Redesign of partner onboarding and deal registration flows. Paused pending budget review.'],
  ['Paid Search Optimization', 'NeoBank Europe', 'Marketing', 'Active', 'Medium', 52000, '2027-01-25', 'Keyword restructuring, bid automation, and conversion tracking cleanup across 9 markets.'],
  ['Disaster Recovery Automation', 'Meridian Energy', 'Cloud Infra', 'Completed', 'Critical', 76000, '2026-11-08', 'Cross-region failover runbooks codified as infrastructure code with quarterly game days.'],
  ['Demand Forecasting Revamp', 'Stratos Logistics', 'AI & Data', 'Pending', 'Medium', 88000, '2027-03-25', 'Hierarchical time-series forecasting replacing spreadsheet-based planning.'],
  ['Mobile Performance Tuning', 'BrightPath Telecom', 'Engineering', 'Completed', 'Low', 29500, '2026-12-01', 'Startup time and memory profiling across Android and iOS apps with release-gate budgets.'],
  ['Component Library Migration', 'CivicWorks Gov', 'Design Systems', 'Active', 'Medium', 46000, '2027-02-18', 'Move legacy jQuery widgets to a typed component library with visual regression tests.'],
  ['Influencer Content Program', 'Lumina Health', 'Marketing', 'On Hold', 'Low', 33000, '2027-04-08', 'Creator partnership program with tracked referral codes. Waiting on compliance approval.'],
  ['Secrets Management Rollout', 'FinPulse Corp', 'Cloud Infra', 'Active', 'High', 64000, '2027-01-18', 'Central vault with dynamic database credentials and automated rotation for all services.'],
  ['Search Relevance Tuning', 'Vanguard Digital', 'Engineering', 'Pending', 'Medium', 54000, '2027-03-05', 'Learning-to-rank pipeline and synonym management for the product catalog search.'],
];

const now = Date.now();
const items = projects.map(([name, client, category, status, priority, budget, dueDate, notes], i) => {
  // Spread creation times over the last 30 days so the default sort looks natural.
  const ts = new Date(now - (projects.length - i) * 20 * 3600 * 1000).toISOString();
  return {
    id: { S: randomUUID() },
    name: { S: name },
    client: { S: client },
    category: { S: category },
    status: { S: status },
    priority: { S: priority },
    budget: { N: String(budget) },
    dueDate: { S: dueDate },
    notes: { S: notes },
    createdAt: { S: ts },
    updatedAt: { S: ts },
  };
});

const toBatch = (chunk) => ({ [TABLE]: chunk.map((Item) => ({ PutRequest: { Item } })) });
writeFileSync('backend/seed-batch-1.json', JSON.stringify(toBatch(items.slice(0, 25))));
writeFileSync('backend/seed-batch-2.json', JSON.stringify(toBatch(items.slice(25))));
console.log(`Generated ${items.length} items`);
