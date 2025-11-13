/**
 * Constants and configuration for M-Files Solution Description
 */

export const SOLUTION_SECTIONS = {
  '1_executive_summary': {
    title: '1. Executive Summary',
    min_words: 200,
    required_elements: ['objectives', 'scope', 'timeline', 'budget', 'stakeholders'],
    description: 'High-level project overview, objectives, and key details'
  },
  '2_current_state': {
    title: '2. Current State Analysis',
    min_words: 150,
    required_elements: ['existing_systems', 'pain_points', 'user_base'],
    description: 'Current document management processes and challenges'
  },
  '3.1_vault_structure': {
    title: '3.1 Vault Structure',
    min_words: 100,
    required_elements: ['object_types', 'classes', 'properties'],
    description: 'M-Files vault object types, classes, and metadata structure'
  },
  '3.2_workflows': {
    title: '3.2 Workflows',
    min_words: 200,
    required_elements: ['states', 'transitions', 'approvers', 'notifications'],
    description: 'Document workflows and approval processes'
  },
  '3.3_metadata_model': {
    title: '3.3 Metadata Model',
    min_words: 150,
    required_elements: ['property_definitions', 'required_vs_optional', 'validation_rules'],
    description: 'Metadata structure and property definitions'
  },
  '3.4_search_views': {
    title: '3.4 Search and Views',
    min_words: 100,
    required_elements: ['search_configurations', 'view_layouts', 'filters'],
    description: 'Search configurations and view layouts'
  },
  '4.1_system_integrations': {
    title: '4.1 System Integrations',
    min_words: 150,
    required_elements: ['source_systems', 'integration_methods', 'data_flow'],
    description: 'Integration with external systems'
  },
  '4.2_authentication': {
    title: '4.2 Authentication & Authorization',
    min_words: 100,
    required_elements: ['authentication_method', 'user_provisioning', 'permission_model'],
    description: 'User authentication and access control'
  },
  '5_document_management': {
    title: '5. Document Management Features',
    min_words: 150,
    required_elements: ['templates', 'version_control', 'collaboration'],
    description: 'Document creation, templates, and collaboration features'
  },
  '6_compliance': {
    title: '6. Compliance & Retention',
    min_words: 100,
    required_elements: ['retention_policies', 'audit_trail', 'compliance_requirements'],
    description: 'Document retention and compliance requirements'
  },
  '7_user_experience': {
    title: '7. User Experience',
    min_words: 100,
    required_elements: ['access_methods', 'ui_customization'],
    description: 'User interface and access methods'
  },
  '8_migration': {
    title: '8. Migration Strategy',
    min_words: 150,
    required_elements: ['data_sources', 'data_volume', 'migration_approach', 'data_mapping'],
    description: 'Data migration approach and planning'
  },
  '9_training': {
    title: '9. Training & Adoption',
    min_words: 100,
    required_elements: ['training_plan', 'user_documentation', 'support_model'],
    description: 'User training and change management'
  },
  '10_technical_specs': {
    title: '10. Technical Specifications',
    min_words: 150,
    required_elements: ['deployment_model', 'infrastructure', 'security'],
    description: 'Infrastructure and technical requirements'
  },
  '11_deliverables': {
    title: '11. Project Deliverables',
    min_words: 100,
    required_elements: ['configuration_docs', 'test_cases', 'training_materials'],
    description: 'Expected project deliverables'
  },
  '12_success_criteria': {
    title: '12. Success Criteria & KPIs',
    min_words: 100,
    required_elements: ['measurable_objectives', 'user_adoption_targets', 'business_benefits'],
    description: 'Success metrics and KPIs'
  },
  '13_risks': {
    title: '13. Risks & Mitigation',
    min_words: 100,
    required_elements: ['technical_risks', 'user_adoption_risks', 'mitigation_strategies'],
    description: 'Project risks and mitigation plans'
  },
  '14_timeline': {
    title: '14. Timeline & Milestones',
    min_words: 100,
    required_elements: ['phases', 'milestones', 'dependencies'],
    description: 'Project timeline and key milestones'
  },
  '15_assumptions': {
    title: '15. Assumptions & Dependencies',
    min_words: 100,
    required_elements: ['assumptions', 'dependencies', 'constraints'],
    description: 'Key assumptions and dependencies'
  }
} as const;

export const SECTION_IDS = Object.keys(SOLUTION_SECTIONS) as Array<keyof typeof SOLUTION_SECTIONS>;

export const QUALITY_GATES = {
  GATE_1_MVD: {
    name: 'Minimum Viable Draft',
    min_section_words: 50,
    required_sections: ['1_executive_summary', '3.2_workflows'],
    criteria: 'All sections have at least 50 words, executive summary complete'
  },
  GATE_2_TECHNICAL: {
    name: 'Technical Validation',
    min_technical_validity: 85,
    max_critical_issues: 0,
    criteria: 'M-Files configurations validated, no critical technical issues'
  },
  GATE_3_CONSISTENCY: {
    name: 'Consistency Check',
    min_consistency_score: 90,
    max_contradictions: 2,
    criteria: 'No contradictions, terminology consistent'
  },
  GATE_4_COMPLETENESS: {
    name: 'Completeness Check',
    max_tbc_tags: 5,
    min_section_completeness: 80,
    min_qa_score: 85,
    criteria: 'Less than 5 [TBC] tags, all sections 80%+ complete'
  },
  GATE_5_FINAL: {
    name: 'Final Review',
    max_tbc_tags: 0,
    min_section_completeness: 95,
    min_qa_score: 95,
    criteria: 'Zero [TBC] tags, all sections 95%+ complete, QA score 95%+'
  }
} as const;

// M-Files knowledge base
export const MFILES_INTEGRATIONS = [
  'M-Files SAP Connector',
  'M-Files Salesforce Connector',
  'M-Files Microsoft 365 Integration',
  'M-Files SharePoint Connector',
  'M-Files REST API',
  'M-Files Vault Application Framework (VAF)',
  'M-Files External Object Types'
] as const;

export const MFILES_DEPLOYMENT_MODELS = [
  'M-Files Cloud',
  'M-Files On-Premises',
  'M-Files Hybrid'
] as const;

export const MFILES_ACCESS_METHODS = [
  'M-Files Desktop',
  'M-Files Web',
  'M-Files Mobile',
  'Microsoft Office Integration',
  'M-Files Hub'
] as const;

// QA configuration
export const QA_CONFIG = {
  COMPLETENESS_THRESHOLD: 80,
  TECHNICAL_THRESHOLD: 85,
  CONSISTENCY_THRESHOLD: 90,
  OVERALL_PASS_THRESHOLD: 85,
  MAX_TBC_FOR_COMPLETION: 5,
  TRIGGER_QA_AT_COMPLETENESS: 70
} as const;

// NLP and extraction configuration
export const EXTRACTION_CONFIG = {
  MIN_CONFIDENCE: 0.7,
  ENTITY_TYPES: ['person', 'organization', 'system', 'date', 'money', 'number'] as const,
  STAKEHOLDER_KEYWORDS: ['ceo', 'cfo', 'cio', 'cto', 'director', 'manager', 'lead', 'head of'],
  SYSTEM_KEYWORDS: ['sap', 'salesforce', 'microsoft', 'sharepoint', 'oracle', 'erp', 'crm'],
  REQUIREMENT_KEYWORDS: ['must', 'should', 'need', 'require', 'expected', 'critical']
} as const;
