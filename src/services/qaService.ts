/**
 * QA Service
 * Implements 3-tier quality assurance: Completeness, Technical, Consistency
 */

import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  QAReport,
  QALevel,
  CompletenessReport,
  TechnicalReport,
  ConsistencyReport,
  QASectionResult,
  ValidationIssue,
  ToolResponse
} from '../models/types.js';
import { DocumentService } from './documentService.js';
import { SOLUTION_SECTIONS, QA_CONFIG } from '../models/constants.js';

export class QAService {
  private dataDir: string;
  private documentService: DocumentService;

  constructor(dataDir?: string) {
    this.dataDir = dataDir || path.join(process.cwd(), 'data', 'solutions');
    this.documentService = new DocumentService(dataDir);
  }

  /**
   * Trigger comprehensive QA loop
   */
  async triggerQALoop(
    solutionId: string,
    sectionIds?: string[],
    qaLevel: QALevel = 'full'
  ): Promise<ToolResponse<QAReport>> {
    try {
      const qaSessionId = uuidv4();

      // Run QA agents in parallel based on QA level
      const [completenessReport, technicalReport, consistencyReport] = await Promise.all([
        qaLevel !== 'technical_only'
          ? this.checkCompleteness(solutionId, sectionIds)
          : Promise.resolve(null),
        this.validateTechnical(solutionId, sectionIds),
        qaLevel === 'full'
          ? this.checkConsistency(solutionId)
          : Promise.resolve(null)
      ]);

      // Extract data from responses
      const completenessData = completenessReport?.success ? (completenessReport.data ?? null) : null;
      const technicalData = technicalReport?.success ? (technicalReport.data ?? null) : null;
      const consistencyData = consistencyReport?.success ? (consistencyReport.data ?? null) : null;

      // Calculate overall score
      const overallScore = this.calculateOverallScore(
        completenessData ?? null,
        technicalData ?? null,
        consistencyData ?? null
      );

      // Collect critical issues
      const criticalIssues: ValidationIssue[] = [
        ...(completenessData?.critical?.flatMap(c => c.issues) || []),
        ...(technicalData?.issues_found?.filter(i => i.severity === 'error') || []),
        ...(consistencyData?.inconsistencies?.map(inc => ({
          severity: 'error' as const,
          category: 'general' as const,
          message: inc.issue,
          location: inc.locations.join(', '),
          recommendation: inc.recommendation
        })) || [])
      ];

      // Generate recommendations
      const recommendations = this.generateRecommendations(
        completenessData ?? null,
        technicalData ?? null,
        consistencyData ?? null
      );

      const report: QAReport = {
        qa_session_id: qaSessionId,
        timestamp: new Date().toISOString(),
        qa_level: qaLevel,
        sections_validated: sectionIds || 'all',
        overall_score: overallScore,
        reports: {
          completeness: completenessData ?? null,
          technical: technicalData ?? null,
          consistency: consistencyData ?? null
        },
        critical_issues: criticalIssues,
        recommendations,
        pass: overallScore >= QA_CONFIG.OVERALL_PASS_THRESHOLD && criticalIssues.length === 0
      };

      // Save QA report
      await this.saveQAReport(solutionId, qaSessionId, report);

      return {
        success: true,
        data: report
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to run QA loop: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * QA Agent 1: Check completeness
   */
  async checkCompleteness(
    solutionId: string,
    sectionIds?: string[]
  ): Promise<ToolResponse<CompletenessReport>> {
    try {
      const document = await this.documentService.loadDocument(solutionId);
      const sectionsToCheck = sectionIds || Array.from(document.sections.keys());

      const sectionResults: QASectionResult[] = [];
      let totalCompleteness = 0;
      let totalTBC = 0;

      for (const sectionId of sectionsToCheck) {
        const section = document.sections.get(sectionId);
        if (!section) continue;

        const issues: ValidationIssue[] = [];
        const sectionConfig = SOLUTION_SECTIONS[sectionId as keyof typeof SOLUTION_SECTIONS];

        // Check minimum word count
        if (sectionConfig && section.metadata.word_count < sectionConfig.min_words) {
          issues.push({
            severity: 'error',
            category: 'general',
            message: `Section has only ${section.metadata.word_count} words (minimum ${sectionConfig.min_words} recommended)`,
            location: sectionId,
            recommendation: 'Add more detail to meet the minimum word count'
          });
        }

        // Check TBC count
        if (section.metadata.tbc_count > 5) {
          issues.push({
            severity: 'warning',
            category: 'general',
            message: `Section has ${section.metadata.tbc_count} [TBC] tags (should be < 5)`,
            location: sectionId,
            recommendation: 'Gather missing information to replace [TBC] placeholders'
          });
        }

        // Check for required elements
        if (sectionConfig?.required_elements) {
          const missingElements = sectionConfig.required_elements.filter(elem =>
            !section.content.toLowerCase().includes(elem.toLowerCase().replace(/_/g, ' '))
          );

          if (missingElements.length > 0) {
            issues.push({
              severity: 'error',
              category: 'general',
              message: `Missing required content: ${missingElements.join(', ')}`,
              location: sectionId,
              recommendation: `Add information about: ${missingElements.join(', ')}`
            });
          }
        }

        // Check if section is too short
        if (section.metadata.word_count < 50) {
          issues.push({
            severity: 'error',
            category: 'general',
            message: 'Section is too short (< 50 words)',
            location: sectionId,
            recommendation: 'Expand this section with more details'
          });
        }

        totalCompleteness += section.metadata.completeness;
        totalTBC += section.metadata.tbc_count;

        const highSeverityIssues = issues.filter(i => i.severity === 'error');

        sectionResults.push({
          section_id: sectionId,
          completeness: section.metadata.completeness,
          issues,
          passed: highSeverityIssues.length === 0 && section.metadata.completeness >= QA_CONFIG.COMPLETENESS_THRESHOLD,
          score: section.metadata.completeness
        });
      }

      const avgCompleteness = sectionsToCheck.length > 0
        ? Math.round(totalCompleteness / sectionsToCheck.length)
        : 0;

      const critical = sectionResults
        .filter(r => !r.passed)
        .map(r => ({
          section: r.section_id,
          issues: r.issues.filter(i => i.severity === 'error')
        }));

      const report: CompletenessReport = {
        overall_completeness: avgCompleteness,
        sections_checked: sectionsToCheck.length,
        total_tbc_count: totalTBC,
        section_results: sectionResults,
        critical,
        passed: avgCompleteness >= QA_CONFIG.COMPLETENESS_THRESHOLD &&
          totalTBC <= QA_CONFIG.MAX_TBC_FOR_COMPLETION
      };

      return {
        success: true,
        data: report
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to check completeness: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * QA Agent 2: Validate technical accuracy
   */
  async validateTechnical(
    solutionId: string,
    sectionIds?: string[]
  ): Promise<ToolResponse<TechnicalReport>> {
    try {
      const document = await this.documentService.loadDocument(solutionId);
      const sectionsToCheck = sectionIds || Array.from(document.sections.keys());

      const issuesFound: ValidationIssue[] = [];
      const bestPracticesViolations: string[] = [];
      const risks: string[] = [];

      // Check workflow sections
      const workflowSection = document.sections.get('3.2_workflows');
      if (workflowSection && sectionsToCheck.includes('3.2_workflows')) {
        // Look for workflow definitions in the content
        const hasStates = workflowSection.content.toLowerCase().includes('state');
        const hasTransitions = workflowSection.content.toLowerCase().includes('transition');
        const hasApprovers = workflowSection.content.toLowerCase().includes('approv');

        if (!hasStates) {
          issuesFound.push({
            severity: 'error',
            category: 'workflow',
            message: 'Workflow section does not mention states',
            location: '3.2_workflows',
            recommendation: 'Define workflow states (e.g., Draft, Pending Approval, Approved)'
          });
        }

        if (!hasTransitions) {
          issuesFound.push({
            severity: 'warning',
            category: 'workflow',
            message: 'Workflow section does not describe transitions',
            location: '3.2_workflows',
            recommendation: 'Document how documents move between states'
          });
        }

        if (!hasApprovers) {
          bestPracticesViolations.push('Workflow should define who can approve at each stage');
        }
      }

      // Check integration sections
      const integrationSection = document.sections.get('4.1_system_integrations');
      if (integrationSection && sectionsToCheck.includes('4.1_system_integrations')) {
        const hasMethod = integrationSection.content.toLowerCase().includes('api') ||
          integrationSection.content.toLowerCase().includes('connector');
        const hasErrorHandling = integrationSection.content.toLowerCase().includes('error') ||
          integrationSection.content.toLowerCase().includes('retry');

        if (!hasMethod) {
          issuesFound.push({
            severity: 'error',
            category: 'integration',
            message: 'Integration method not specified (API, connector, etc.)',
            location: '4.1_system_integrations',
            recommendation: 'Specify how M-Files will integrate with external systems'
          });
        }

        if (!hasErrorHandling) {
          bestPracticesViolations.push('Integration should include error handling and retry logic');
        }
      }

      // Check metadata model
      const metadataSection = document.sections.get('3.3_metadata_model');
      if (metadataSection && sectionsToCheck.includes('3.3_metadata_model')) {
        const hasPropertyDefs = metadataSection.content.toLowerCase().includes('property') ||
          metadataSection.content.toLowerCase().includes('propert');
        const hasDataTypes = metadataSection.content.toLowerCase().includes('text') ||
          metadataSection.content.toLowerCase().includes('number') ||
          metadataSection.content.toLowerCase().includes('date');

        if (!hasPropertyDefs) {
          issuesFound.push({
            severity: 'error',
            category: 'metadata',
            message: 'Metadata model does not define properties',
            location: '3.3_metadata_model',
            recommendation: 'Define the metadata properties needed for the solution'
          });
        }

        if (!hasDataTypes) {
          bestPracticesViolations.push('Property definitions should specify data types');
        }
      }

      // Check for common risks
      const userSection = document.sections.get('7_user_experience');
      if (userSection) {
        const userCountMatch = userSection.content.match(/(\d+)\s+users?/i);
        if (userCountMatch) {
          const userCount = parseInt(userCountMatch[1]);
          if (userCount > 200) {
            risks.push('Large user base (>200) requires performance testing and careful planning');
          }
        }
      }

      // Calculate technical validity score
      const totalChecks = sectionsToCheck.length * 3; // Rough estimate
      const failedChecks = issuesFound.filter(i => i.severity === 'error').length;
      const technicalValidity = Math.round(((totalChecks - failedChecks) / totalChecks) * 100);

      const report: TechnicalReport = {
        technical_validity: technicalValidity,
        issues_found: issuesFound,
        best_practices_violations: bestPracticesViolations,
        risks,
        passed: technicalValidity >= QA_CONFIG.TECHNICAL_THRESHOLD &&
          issuesFound.filter(i => i.severity === 'error').length === 0
      };

      return {
        success: true,
        data: report
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to validate technical: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * QA Agent 3: Check consistency
   */
  async checkConsistency(
    solutionId: string
  ): Promise<ToolResponse<ConsistencyReport>> {
    try {
      const document = await this.documentService.loadDocument(solutionId);

      const inconsistencies: ConsistencyReport['inconsistencies'] = [];
      const terminologyVariants: Record<string, string[]> = {};

      // Check cross-references
      const sections = Array.from(document.sections.values());

      // Look for user count consistency
      const userCounts: Array<{ section: string; count: number }> = [];
      for (const section of sections) {
        const matches = section.content.matchAll(/(\d+)\s+users?/gi);
        for (const match of matches) {
          userCounts.push({
            section: section.id,
            count: parseInt(match[1])
          });
        }
      }

      if (userCounts.length > 1) {
        const uniqueCounts = [...new Set(userCounts.map(uc => uc.count))];
        if (uniqueCounts.length > 1) {
          inconsistencies.push({
            type: 'cross_reference',
            locations: userCounts.map(uc => uc.section),
            issue: `Inconsistent user counts: ${uniqueCounts.join(', ')}`,
            recommendation: 'Verify the exact user count and use it consistently'
          });
        }
      }

      // Check timeline consistency
      const executiveSummary = document.sections.get('1_executive_summary');
      const timelineSection = document.sections.get('14_timeline');

      if (executiveSummary && timelineSection) {
        const execTimelineMatch = executiveSummary.content.match(/(\d+)\s+(weeks?|months?)/i);
        const timelineMatch = timelineSection.content.match(/(\d+)\s+(weeks?|months?)/i);

        if (execTimelineMatch && timelineMatch) {
          const execDuration = execTimelineMatch[0];
          const timelineDuration = timelineMatch[0];

          if (execDuration.toLowerCase() !== timelineDuration.toLowerCase()) {
            inconsistencies.push({
              type: 'timeline',
              locations: ['1_executive_summary', '14_timeline'],
              issue: `Timeline mentions different durations: "${execDuration}" vs "${timelineDuration}"`,
              recommendation: 'Ensure timeline estimates are consistent across sections'
            });
          }
        }
      }

      // Check terminology consistency
      const allContent = sections.map(s => s.content).join(' ');

      // Common M-Files terminology variations
      const terminologyChecks = [
        { canonical: 'M-Files', variants: ['m-files', 'mfiles', 'M Files'] },
        { canonical: 'workflow', variants: ['work flow', 'work-flow'] },
        { canonical: 'metadata', variants: ['meta data', 'meta-data'] }
      ];

      for (const check of terminologyChecks) {
        const found: string[] = [];
        for (const variant of [check.canonical, ...check.variants]) {
          const regex = new RegExp(`\\b${variant}\\b`, 'gi');
          if (regex.test(allContent)) {
            found.push(variant);
          }
        }

        if (found.length > 1) {
          terminologyVariants[check.canonical] = found;
          inconsistencies.push({
            type: 'terminology',
            locations: sections.filter(s => found.some(v => new RegExp(`\\b${v}\\b`, 'i').test(s.content))).map(s => s.id),
            issue: `Inconsistent terminology for "${check.canonical}": using ${found.join(', ')}`,
            recommendation: `Use "${check.canonical}" consistently throughout the document`
          });
        }
      }

      // Calculate consistency score
      const maxInconsistencies = 10;
      const consistencyScore = Math.max(0, Math.round(((maxInconsistencies - inconsistencies.length) / maxInconsistencies) * 100));

      const report: ConsistencyReport = {
        consistency_score: consistencyScore,
        inconsistencies,
        terminology_variants: terminologyVariants,
        passed: consistencyScore >= QA_CONFIG.CONSISTENCY_THRESHOLD
      };

      return {
        success: true,
        data: report
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to check consistency: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private calculateOverallScore(
    completeness: CompletenessReport | null,
    technical: TechnicalReport | null,
    consistency: ConsistencyReport | null
  ): number {
    const scores: number[] = [];

    if (completeness) scores.push(completeness.overall_completeness);
    if (technical) scores.push(technical.technical_validity);
    if (consistency) scores.push(consistency.consistency_score);

    if (scores.length === 0) return 0;

    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  private generateRecommendations(
    completeness: CompletenessReport | null,
    technical: TechnicalReport | null,
    consistency: ConsistencyReport | null
  ): string[] {
    const recommendations: string[] = [];

    // Completeness recommendations
    if (completeness) {
      if (completeness.total_tbc_count > 5) {
        recommendations.push(`Reduce [TBC] tags from ${completeness.total_tbc_count} to less than 5`);
      }

      const incompleteSections = completeness.section_results.filter(
        s => s.completeness < QA_CONFIG.COMPLETENESS_THRESHOLD
      );

      if (incompleteSections.length > 0) {
        recommendations.push(
          `Focus on completing these sections: ${incompleteSections.map(s => s.section_id).join(', ')}`
        );
      }
    }

    // Technical recommendations
    if (technical) {
      const criticalIssues = technical.issues_found.filter(i => i.severity === 'error');
      if (criticalIssues.length > 0) {
        recommendations.push(`Address ${criticalIssues.length} critical technical issue(s)`);
      }

      if (technical.best_practices_violations.length > 0) {
        recommendations.push('Consider implementing M-Files best practices mentioned in the report');
      }
    }

    // Consistency recommendations
    if (consistency) {
      if (consistency.inconsistencies.length > 0) {
        recommendations.push(`Resolve ${consistency.inconsistencies.length} inconsistency/inconsistencies`);
      }

      if (Object.keys(consistency.terminology_variants).length > 0) {
        recommendations.push('Standardize terminology across all sections');
      }
    }

    return recommendations;
  }

  private async saveQAReport(
    solutionId: string,
    qaSessionId: string,
    report: QAReport
  ): Promise<void> {
    const reportPath = path.join(
      this.dataDir,
      solutionId,
      'qa_reports',
      `${qaSessionId}.json`
    );

    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf-8');
  }
}
