/**
 * Document Management Service
 * Handles creation, updating, and retrieval of solution description documents
 */

import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  Section,
  SectionMetadata,
  SolutionDocument,
  ToolResponse
} from '../models/types.js';
import { SOLUTION_SECTIONS } from '../models/constants.js';

export class DocumentService {
  private dataDir: string;

  constructor(dataDir?: string) {
    this.dataDir = dataDir || path.join(process.cwd(), 'data', 'solutions');
  }

  /**
   * Initialize a new solution description project
   */
  async createSolution(name: string, customerId?: string): Promise<ToolResponse<{ solution_id: string }>> {
    try {
      const solutionId = uuidv4();
      const solutionPath = path.join(this.dataDir, solutionId);

      // Create directory structure
      await fs.mkdir(solutionPath, { recursive: true });
      await fs.mkdir(path.join(solutionPath, 'sections'), { recursive: true });
      await fs.mkdir(path.join(solutionPath, 'qa_reports'), { recursive: true });
      await fs.mkdir(path.join(solutionPath, 'extractions'), { recursive: true });

      const document: SolutionDocument = {
        id: solutionId,
        name,
        customer_name: customerId,
        sections: new Map(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        overall_completeness: 0,
        overall_qa_score: 0
      };

      await this.saveDocument(document);

      return {
        success: true,
        data: { solution_id: solutionId }
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to create solution: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Create a new section in the solution description
   */
  async createSection(
    solutionId: string,
    sectionId: string,
    title: string,
    content: string,
    metadata?: Partial<SectionMetadata>
  ): Promise<ToolResponse<{ section_id: string; version: number }>> {
    try {
      const document = await this.loadDocument(solutionId);

      // Validate section ID
      if (!Object.keys(SOLUTION_SECTIONS).includes(sectionId)) {
        return {
          success: false,
          error: `Invalid section ID: ${sectionId}. Must be one of: ${Object.keys(SOLUTION_SECTIONS).join(', ')}`
        };
      }

      // Check if section already exists
      if (document.sections.has(sectionId)) {
        return {
          success: false,
          error: `Section ${sectionId} already exists. Use updateSection to modify it.`
        };
      }

      // Calculate metrics
      const tbcCount = this.countTBCTags(content);
      const wordCount = this.countWords(content);
      const completeness = this.calculateCompleteness(sectionId, content, wordCount, tbcCount);

      const section: Section = {
        id: sectionId,
        title,
        content,
        metadata: {
          status: metadata?.status || 'draft',
          completeness: metadata?.completeness || completeness,
          tbc_count: tbcCount,
          last_updated: new Date().toISOString(),
          version: 1,
          author_agent: metadata?.author_agent || 'orchestrator',
          word_count: wordCount,
          qa_passed: false,
          qa_score: metadata?.qa_score
        }
      };

      document.sections.set(sectionId, section);
      document.updated_at = new Date().toISOString();
      document.overall_completeness = this.calculateOverallCompleteness(document);

      await this.saveDocument(document);
      await this.saveSectionFile(solutionId, section);

      return {
        success: true,
        data: {
          section_id: sectionId,
          version: section.metadata.version
        }
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to create section: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Update an existing section
   */
  async updateSection(
    solutionId: string,
    sectionId: string,
    content: string,
    reason: string
  ): Promise<ToolResponse<{ old_version: number; new_version: number; changes_summary: string }>> {
    try {
      const document = await this.loadDocument(solutionId);
      const section = document.sections.get(sectionId);

      if (!section) {
        return {
          success: false,
          error: `Section ${sectionId} not found`
        };
      }

      const oldVersion = section.metadata.version;
      const tbcCount = this.countTBCTags(content);
      const wordCount = this.countWords(content);
      const completeness = this.calculateCompleteness(sectionId, content, wordCount, tbcCount);

      // Track what changed
      const changesSummary = this.summarizeChanges(section.content, content);

      section.content = content;
      section.metadata.tbc_count = tbcCount;
      section.metadata.word_count = wordCount;
      section.metadata.completeness = completeness;
      section.metadata.last_updated = new Date().toISOString();
      section.metadata.version += 1;

      // Reset QA if content changed significantly
      if (changesSummary.significant) {
        section.metadata.qa_passed = false;
        section.metadata.qa_score = undefined;
      }

      document.updated_at = new Date().toISOString();
      document.overall_completeness = this.calculateOverallCompleteness(document);

      await this.saveDocument(document);
      await this.saveSectionFile(solutionId, section);
      await this.logChange(solutionId, sectionId, reason, oldVersion, section.metadata.version);

      return {
        success: true,
        data: {
          old_version: oldVersion,
          new_version: section.metadata.version,
          changes_summary: changesSummary.description
        }
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to update section: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Get section status and metrics
   */
  async getSectionStatus(
    solutionId: string,
    sectionId?: string
  ): Promise<ToolResponse<Record<string, any>>> {
    try {
      const document = await this.loadDocument(solutionId);

      if (sectionId) {
        const section = document.sections.get(sectionId);
        if (!section) {
          return {
            success: false,
            error: `Section ${sectionId} not found`
          };
        }
        return {
          success: true,
          data: { [sectionId]: this.getSectionMetrics(section) }
        };
      }

      // Return all sections
      const status: Record<string, any> = {
        overall: {
          completeness: document.overall_completeness,
          qa_score: document.overall_qa_score,
          sections_complete: Array.from(document.sections.values()).filter(s => s.metadata.status === 'complete').length,
          sections_total: document.sections.size,
          total_tbc: Array.from(document.sections.values()).reduce((sum, s) => sum + s.metadata.tbc_count, 0)
        }
      };

      for (const [id, section] of document.sections) {
        status[id] = this.getSectionMetrics(section);
      }

      return {
        success: true,
        data: status
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to get section status: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * List all solution projects
   */
  async listSolutions(): Promise<Array<{ id: string; name: string; created_at: string; completeness: number }>> {
    try {
      await fs.mkdir(this.dataDir, { recursive: true });
      const dirs = await fs.readdir(this.dataDir);

      const solutions = [];
      for (const dir of dirs) {
        try {
          const doc = await this.loadDocument(dir);
          solutions.push({
            id: doc.id,
            name: doc.name,
            created_at: doc.created_at,
            completeness: doc.overall_completeness
          });
        } catch {
          // Skip invalid directories
        }
      }

      return solutions;
    } catch (error) {
      return [];
    }
  }

  /**
   * Load document from disk
   */
  async loadDocument(solutionId: string): Promise<SolutionDocument> {
    const docPath = path.join(this.dataDir, solutionId, 'document.json');
    const data = await fs.readFile(docPath, 'utf-8');
    const parsed = JSON.parse(data);

    // Convert sections array back to Map
    parsed.sections = new Map(Object.entries(parsed.sections || {}));

    return parsed as SolutionDocument;
  }

  /**
   * Save document to disk
   */
  private async saveDocument(document: SolutionDocument): Promise<void> {
    const docPath = path.join(this.dataDir, document.id, 'document.json');

    // Convert Map to object for JSON serialization
    const serializable = {
      ...document,
      sections: Object.fromEntries(document.sections)
    };

    await fs.writeFile(docPath, JSON.stringify(serializable, null, 2), 'utf-8');
  }

  /**
   * Save individual section to file
   */
  private async saveSectionFile(solutionId: string, section: Section): Promise<void> {
    const sectionPath = path.join(this.dataDir, solutionId, 'sections', `${section.id}.md`);
    const content = `# ${section.title}\n\n${section.content}\n\n---\n*Version: ${section.metadata.version} | Last Updated: ${section.metadata.last_updated}*\n`;
    await fs.writeFile(sectionPath, content, 'utf-8');
  }

  /**
   * Log changes to a change log
   */
  private async logChange(
    solutionId: string,
    sectionId: string,
    reason: string,
    oldVersion: number,
    newVersion: number
  ): Promise<void> {
    const logPath = path.join(this.dataDir, solutionId, 'changelog.json');

    let log: any[] = [];
    try {
      const data = await fs.readFile(logPath, 'utf-8');
      log = JSON.parse(data);
    } catch {
      // File doesn't exist yet
    }

    log.push({
      timestamp: new Date().toISOString(),
      section_id: sectionId,
      reason,
      old_version: oldVersion,
      new_version: newVersion
    });

    await fs.writeFile(logPath, JSON.stringify(log, null, 2), 'utf-8');
  }

  // ============================================================================
  // Utility Methods
  // ============================================================================

  private getSectionMetrics(section: Section) {
    return {
      title: section.title,
      completeness: section.metadata.completeness,
      status: section.metadata.status,
      tbc_count: section.metadata.tbc_count,
      word_count: section.metadata.word_count,
      last_updated: section.metadata.last_updated,
      version: section.metadata.version,
      qa_passed: section.metadata.qa_passed,
      qa_score: section.metadata.qa_score
    };
  }

  private countTBCTags(content: string): number {
    return (content.match(/\[TBC[^\]]*\]/g) || []).length;
  }

  private countWords(content: string): number {
    return content.split(/\s+/).filter(word => word.length > 0).length;
  }

  private calculateCompleteness(
    sectionId: string,
    content: string,
    wordCount: number,
    tbcCount: number
  ): number {
    const sectionConfig = SOLUTION_SECTIONS[sectionId as keyof typeof SOLUTION_SECTIONS];
    const targetWords = sectionConfig?.min_words || 100;

    // Base completeness on word count
    let completeness = Math.min(100, (wordCount / targetWords) * 100);

    // Penalize for TBC tags (each TBC reduces by 10%)
    completeness = Math.max(0, completeness - (tbcCount * 10));

    // Check for required elements
    if (sectionConfig?.required_elements) {
      const foundElements = sectionConfig.required_elements.filter(elem =>
        content.toLowerCase().includes(elem.toLowerCase().replace(/_/g, ' '))
      );
      const elementScore = (foundElements.length / sectionConfig.required_elements.length) * 100;

      // Weighted average: 60% word count, 40% required elements
      completeness = (completeness * 0.6) + (elementScore * 0.4);
    }

    return Math.round(completeness);
  }

  private calculateOverallCompleteness(document: SolutionDocument): number {
    if (document.sections.size === 0) return 0;

    const totalCompleteness = Array.from(document.sections.values())
      .reduce((sum, section) => sum + section.metadata.completeness, 0);

    return Math.round(totalCompleteness / document.sections.size);
  }

  private summarizeChanges(oldContent: string, newContent: string): { significant: boolean; description: string } {
    const oldWords = oldContent.split(/\s+/);
    const newWords = newContent.split(/\s+/);

    const wordDiff = Math.abs(newWords.length - oldWords.length);
    const percentChange = (wordDiff / oldWords.length) * 100;

    return {
      significant: percentChange > 20,
      description: `Changed ${wordDiff} words (${percentChange.toFixed(1)}% of content)`
    };
  }
}
