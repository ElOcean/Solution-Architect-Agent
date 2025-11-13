/**
 * Technical Validation Service
 * Validates M-Files configurations and provides technical feasibility checks
 */

import {
  WorkflowDefinition,
  MFilesConfig,
  ValidationResult,
  ValidationIssue,
  EffortEstimate,
  ToolResponse
} from '../models/types.js';

export class ValidationService {
  /**
   * Validate M-Files workflow design
   */
  async validateWorkflow(
    workflowDefinition: WorkflowDefinition
  ): Promise<ToolResponse<ValidationResult>> {
    try {
      const issues: ValidationIssue[] = [];
      const warnings: ValidationIssue[] = [];
      const suggestions: string[] = [];

      // Check for initial state
      const hasInitialState = workflowDefinition.states.some(s => s.is_initial);
      if (!hasInitialState) {
        issues.push({
          severity: 'error',
          category: 'workflow',
          message: 'Workflow must have at least one initial state',
          location: 'states',
          recommendation: 'Add an initial state with is_initial: true'
        });
      }

      // Check for final state
      const hasFinalState = workflowDefinition.states.some(s => s.is_final);
      if (!hasFinalState) {
        warnings.push({
          severity: 'warning',
          category: 'workflow',
          message: 'Workflow should have at least one final state',
          location: 'states',
          recommendation: 'Consider adding a final state (e.g., "Completed", "Archived")'
        });
      }

      // Check for orphaned states (unreachable)
      const reachableStates = new Set<string>();
      const initialStates = workflowDefinition.states.filter(s => s.is_initial);

      // BFS to find all reachable states
      const queue = [...initialStates.map(s => s.id)];
      while (queue.length > 0) {
        const current = queue.shift()!;
        reachableStates.add(current);

        const outgoingTransitions = workflowDefinition.transitions.filter(
          t => t.from_state === current
        );

        for (const transition of outgoingTransitions) {
          if (!reachableStates.has(transition.to_state)) {
            queue.push(transition.to_state);
          }
        }
      }

      const orphanedStates = workflowDefinition.states.filter(
        s => !reachableStates.has(s.id) && !s.is_initial
      );

      if (orphanedStates.length > 0) {
        issues.push({
          severity: 'error',
          category: 'workflow',
          message: `Found ${orphanedStates.length} orphaned state(s): ${orphanedStates.map(s => s.name).join(', ')}`,
          location: 'transitions',
          recommendation: 'Add transitions to make these states reachable or remove them'
        });
      }

      // Check for states with no exit transitions (unless final)
      const deadEndStates = workflowDefinition.states.filter(s => {
        if (s.is_final) return false;
        return !workflowDefinition.transitions.some(t => t.from_state === s.id);
      });

      if (deadEndStates.length > 0) {
        warnings.push({
          severity: 'warning',
          category: 'workflow',
          message: `State(s) with no exit transitions: ${deadEndStates.map(s => s.name).join(', ')}`,
          location: 'transitions',
          recommendation: 'Add exit transitions or mark as final states'
        });
      }

      // Check permissions
      for (const state of workflowDefinition.states) {
        if (!workflowDefinition.permissions[state.id]) {
          warnings.push({
            severity: 'warning',
            category: 'workflow',
            message: `No permissions defined for state "${state.name}"`,
            location: `permissions.${state.id}`,
            recommendation: 'Define which user roles can access documents in this state'
          });
        }
      }

      // Best practice suggestions
      if (!workflowDefinition.states.some(s => s.name.toLowerCase().includes('draft'))) {
        suggestions.push('Consider adding a "Draft" state for initial document creation');
      }

      if (!workflowDefinition.states.some(s => s.name.toLowerCase().includes('reject'))) {
        suggestions.push('Consider adding a "Rejected" state for declined documents');
      }

      if (workflowDefinition.states.length > 10) {
        suggestions.push('Workflow has many states (>10). Consider simplifying for better user experience');
      }

      const result: ValidationResult = {
        valid: issues.length === 0,
        issues,
        warnings,
        suggestions,
        compatibility: {
          m_files_version: 'supported',
          cloud_compatible: true
        }
      };

      return {
        success: true,
        data: result
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to validate workflow: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Validate complete M-Files vault configuration
   */
  async validateMFilesConfig(
    _solutionId: string,
    config: MFilesConfig
  ): Promise<ToolResponse<ValidationResult>> {
    try {
      const issues: ValidationIssue[] = [];
      const warnings: ValidationIssue[] = [];
      const suggestions: string[] = [];

      // Validate object types
      if (config.object_types.length === 0) {
        issues.push({
          severity: 'error',
          category: 'metadata',
          message: 'No object types defined',
          recommendation: 'Define at least one object type (e.g., Document, Project)'
        });
      }

      // Validate classes
      for (const cls of config.classes) {
        const objectTypeExists = config.object_types.some(ot => ot.id === cls.object_type);
        if (!objectTypeExists) {
          issues.push({
            severity: 'error',
            category: 'metadata',
            message: `Class "${cls.name}" references non-existent object type "${cls.object_type}"`,
            location: `classes.${cls.id}`,
            recommendation: 'Ensure the object type exists or correct the reference'
          });
        }
      }

      // Validate properties
      for (const prop of config.properties) {
        // Check value list references
        if (prop.data_type === 'lookup' || prop.data_type === 'multi_select_lookup') {
          if (!prop.value_list) {
            issues.push({
              severity: 'error',
              category: 'metadata',
              message: `Property "${prop.name}" is a lookup but has no value list defined`,
              location: `properties.${prop.id}`,
              recommendation: 'Specify a value_list for this property'
            });
          } else {
            const valueListExists = config.value_lists.some(vl => vl.id === prop.value_list);
            if (!valueListExists) {
              issues.push({
                severity: 'error',
                category: 'metadata',
                message: `Property "${prop.name}" references non-existent value list "${prop.value_list}"`,
                location: `properties.${prop.id}`,
                recommendation: 'Create the value list or correct the reference'
              });
            }
          }
        }

        // Check for common property names
        if (prop.name.toLowerCase().includes('status') && prop.data_type !== 'lookup') {
          suggestions.push(`Property "${prop.name}" might be better as a lookup with predefined values`);
        }
      }

      // Validate workflows
      for (const workflow of config.workflows) {
        const workflowResult = await this.validateWorkflow(workflow);
        if (workflowResult.success && workflowResult.data) {
          issues.push(...workflowResult.data.issues);
          warnings.push(...workflowResult.data.warnings);
          suggestions.push(...workflowResult.data.suggestions);
        }
      }

      // Best practices
      const hasDocumentClass = config.classes.some(c => c.name.toLowerCase().includes('document'));
      if (!hasDocumentClass && config.classes.length > 0) {
        suggestions.push('Consider having a generic "Document" class for uncategorized documents');
      }

      const hasNameProperty = config.properties.some(p => p.name.toLowerCase() === 'name' || p.id === 'name_or_title');
      if (!hasNameProperty) {
        warnings.push({
          severity: 'warning',
          category: 'metadata',
          message: 'No "Name" or "Title" property found',
          recommendation: 'M-Files typically requires a name/title property for objects'
        });
      }

      const result: ValidationResult = {
        valid: issues.length === 0,
        issues,
        warnings,
        suggestions,
        compatibility: {
          m_files_version: 'supported',
          cloud_compatible: this.checkCloudCompatibility(config)
        }
      };

      return {
        success: true,
        data: result
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to validate M-Files config: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Estimate implementation effort
   */
  async estimateEffort(
    _solutionId: string,
    requirements: any
  ): Promise<ToolResponse<EffortEstimate>> {
    try {
      let configHours = 0;
      let developmentHours = 0;
      let integrationHours = 0;
      let testingHours = 0;
      let trainingHours = 0;
      let documentationHours = 0;

      // Base configuration (vault setup, metadata)
      configHours += 40; // Base vault setup

      // Object types and classes
      const objectTypeCount = requirements.object_types?.length || 1;
      const classCount = requirements.classes?.length || 2;
      configHours += objectTypeCount * 4;
      configHours += classCount * 8;

      // Properties
      const propertyCount = requirements.properties?.length || 10;
      configHours += propertyCount * 2;

      // Workflows
      const workflowCount = requirements.workflows?.length || 1;
      const avgStatesPerWorkflow = 5;
      configHours += workflowCount * avgStatesPerWorkflow * 4;

      // Custom development
      const hasCustomUI = requirements.custom_ui || false;
      const hasVAF = requirements.vaf_extensions || false;

      if (hasCustomUI) {
        developmentHours += 80;
      }

      if (hasVAF) {
        developmentHours += 120;
      }

      // Integrations
      const integrationCount = requirements.integrations?.length || 0;
      for (const integration of requirements.integrations || []) {
        if (integration.type === 'SAP') {
          integrationHours += 120; // SAP is complex
        } else if (integration.type === 'REST API') {
          integrationHours += 40;
        } else if (integration.type === 'Microsoft 365') {
          integrationHours += 60;
        } else {
          integrationHours += 80; // Generic integration
        }
      }

      // Testing (30% of config + development + integration)
      testingHours = Math.ceil((configHours + developmentHours + integrationHours) * 0.3);

      // Training
      const userCount = requirements.user_count || 50;
      trainingHours = Math.ceil(userCount / 10) * 4; // 4 hours per 10 users

      // Documentation
      documentationHours = Math.ceil((configHours + developmentHours) * 0.15);

      const totalHours = configHours + developmentHours + integrationHours +
        testingHours + trainingHours + documentationHours;

      // Determine complexity
      let complexity: 'low' | 'medium' | 'high' = 'low';
      if (totalHours > 500) complexity = 'high';
      else if (totalHours > 200) complexity = 'medium';

      // Identify risks
      const risks: string[] = [];
      if (integrationCount > 3) {
        risks.push('Multiple integrations increase complexity and risk of delays');
      }
      if (hasVAF) {
        risks.push('Custom VAF development requires specialized M-Files expertise');
      }
      if (userCount > 200) {
        risks.push('Large user base requires careful performance testing and training planning');
      }
      if (workflowCount > 5) {
        risks.push('Multiple workflows can create complexity in user experience');
      }

      const estimate: EffortEstimate = {
        total_hours: totalHours,
        breakdown: {
          configuration: configHours,
          custom_development: developmentHours,
          integration: integrationHours,
          testing: testingHours,
          training: trainingHours,
          documentation: documentationHours
        },
        complexity,
        risks,
        assumptions: [
          'Assumes customer provides timely access to integration systems',
          'Assumes requirements are stable and well-defined',
          'Assumes availability of M-Files certified consultants',
          'Does not include project management overhead'
        ],
        timeline_weeks: Math.ceil(totalHours / 40) // Assuming 40 hours per week
      };

      return {
        success: true,
        data: estimate
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to estimate effort: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private checkCloudCompatibility(_config: MFilesConfig): boolean {
    // Some features are not available in M-Files Cloud
    // Check for known incompatibilities

    // VAF with COM API calls is not cloud-compatible
    // External database connections are limited in cloud
    // Some advanced customizations require on-premises

    // For now, return true unless we detect specific issues
    return true;
  }
}
