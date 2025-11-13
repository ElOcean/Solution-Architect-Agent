/**
 * Core type definitions for M-Files Solution Architect Agent
 */

// ============================================================================
// Section and Document Types
// ============================================================================

export type SectionStatus = 'draft' | 'complete' | 'needs_review';

export interface SectionMetadata {
  status: SectionStatus;
  completeness: number; // 0-100
  tbc_count: number; // Count of [TBC] tags
  last_updated: string; // ISO timestamp
  version: number;
  author_agent: 'extraction' | 'drafting' | 'technical' | 'orchestrator';
  word_count: number;
  qa_passed: boolean;
  qa_score?: number;
}

export interface Section {
  id: string; // e.g., "3.2_workflows"
  title: string;
  content: string; // Markdown content
  metadata: SectionMetadata;
  subsections?: Section[];
}

export interface SolutionDocument {
  id: string;
  name: string;
  customer_name?: string;
  project_id?: string;
  sections: Map<string, Section>;
  created_at: string;
  updated_at: string;
  overall_completeness: number;
  overall_qa_score: number;
}

// ============================================================================
// Extraction Types
// ============================================================================

export type EntityType = 'person' | 'organization' | 'system' | 'date' | 'money' | 'number';

export interface Entity {
  text: string;
  type: EntityType;
  role?: string; // For person entities
  confidence: number; // 0-1
  context?: string;
}

export interface ExtractedData {
  participants: string[];
  stakeholders: Entity[];
  systems: Entity[];
  requirements: {
    functional: string[];
    non_functional: string[];
  };
  timeline: {
    milestones: Array<{ date: string; description: string }>;
    target_golive?: string;
  };
  budget?: {
    amount: number;
    currency: string;
  };
  key_points: string[];
  decisions: string[];
  action_items: string[];
  questions_raised: string[];
  context: Record<string, any>;
}

export interface SectionMapping {
  section_id: string;
  confidence: number;
  data: Record<string, any>;
}

// ============================================================================
// M-Files Configuration Types
// ============================================================================

export interface WorkflowState {
  id: string;
  name: string;
  is_initial?: boolean;
  is_final?: boolean;
  color?: string;
}

export interface WorkflowTransition {
  from_state: string;
  to_state: string;
  name?: string;
  conditions?: string[];
  actions?: string[];
}

export interface WorkflowDefinition {
  name: string;
  object_type: string;
  states: WorkflowState[];
  transitions: WorkflowTransition[];
  permissions: Record<string, string[]>; // state_id -> roles
  notifications?: Record<string, string[]>; // state_id -> notification configs
}

export interface PropertyDefinition {
  id: string;
  name: string;
  data_type: 'text' | 'number' | 'date' | 'boolean' | 'lookup' | 'multi_select_lookup';
  required: boolean;
  validation_rules?: string[];
  value_list?: string;
  automatic_value?: string;
}

export interface MFilesConfig {
  object_types: Array<{ id: string; name: string }>;
  classes: Array<{ id: string; name: string; object_type: string }>;
  properties: PropertyDefinition[];
  workflows: WorkflowDefinition[];
  value_lists: Array<{ id: string; name: string; items: string[] }>;
}

// ============================================================================
// Validation Types
// ============================================================================

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  severity: ValidationSeverity;
  category: 'workflow' | 'integration' | 'metadata' | 'performance' | 'security' | 'general';
  message: string;
  location?: string;
  recommendation?: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  warnings: ValidationIssue[];
  suggestions: string[];
  compatibility?: {
    m_files_version: 'supported' | 'unsupported' | 'partial';
    cloud_compatible: boolean;
  };
}

// ============================================================================
// QA Types
// ============================================================================

export type QALevel = 'quick' | 'full' | 'technical_only';

export interface QASectionResult {
  section_id: string;
  completeness: number;
  issues: ValidationIssue[];
  passed: boolean;
  score: number;
}

export interface CompletenessReport {
  overall_completeness: number;
  sections_checked: number;
  total_tbc_count: number;
  section_results: QASectionResult[];
  critical: Array<{ section: string; issues: ValidationIssue[] }>;
  passed: boolean;
}

export interface TechnicalReport {
  technical_validity: number;
  issues_found: ValidationIssue[];
  best_practices_violations: string[];
  risks: string[];
  passed: boolean;
}

export interface ConsistencyReport {
  consistency_score: number;
  inconsistencies: Array<{
    type: 'terminology' | 'timeline' | 'cross_reference' | 'logical';
    locations: string[];
    issue: string;
    recommendation: string;
  }>;
  terminology_variants: Record<string, string[]>;
  passed: boolean;
}

export interface QAReport {
  qa_session_id: string;
  timestamp: string;
  qa_level: QALevel;
  sections_validated: string[] | 'all';
  overall_score: number;
  reports: {
    completeness: CompletenessReport | null;
    technical: TechnicalReport | null;
    consistency: ConsistencyReport | null;
  };
  critical_issues: ValidationIssue[];
  recommendations: string[];
  pass: boolean;
}

// ============================================================================
// Effort Estimation Types
// ============================================================================

export interface EffortEstimate {
  total_hours: number;
  breakdown: {
    configuration: number;
    custom_development: number;
    integration: number;
    testing: number;
    training: number;
    documentation: number;
  };
  complexity: 'low' | 'medium' | 'high';
  risks: string[];
  assumptions: string[];
  timeline_weeks: number;
}

// ============================================================================
// Tool Response Types
// ============================================================================

export interface ToolResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: Record<string, any>;
}
