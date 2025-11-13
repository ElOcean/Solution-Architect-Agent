/**
 * Extraction Service
 * Parses transcripts and documents to extract structured requirements
 */

import natural from 'natural';
import nlp from 'compromise';
import { v4 as uuidv4 } from 'uuid';
import { promises as fs } from 'fs';
import path from 'path';
import {
  Entity,
  EntityType,
  ExtractedData,
  SectionMapping,
  ToolResponse
} from '../models/types.js';
import { EXTRACTION_CONFIG } from '../models/constants.js';

export class ExtractionService {
  private dataDir: string;
  private tokenizer: natural.WordTokenizer;
  private tfidf: natural.TfIdf;

  constructor(dataDir?: string) {
    this.dataDir = dataDir || path.join(process.cwd(), 'data', 'solutions');
    this.tokenizer = new natural.WordTokenizer();
    this.tfidf = new natural.TfIdf();
  }

  /**
   * Parse meeting transcript or document
   */
  async parseTranscript(
    solutionId: string,
    text: string,
    format: 'meeting' | 'email' | 'document' | 'notes' = 'meeting'
  ): Promise<ToolResponse<ExtractedData>> {
    try {
      const doc = nlp(text);

      // Extract participants (people mentioned)
      const participants = this.extractParticipants(doc, format);

      // Extract stakeholders (with roles)
      const stakeholders = this.extractStakeholders(text);

      // Extract systems
      const systems = this.extractSystems(text);

      // Extract requirements
      const requirements = this.extractRequirements(text);

      // Extract timeline and dates
      const timeline = this.extractTimeline(doc, text);

      // Extract budget if mentioned
      const budget = this.extractBudget(doc, text);

      // Extract key points using TF-IDF
      const keyPoints = this.extractKeyPoints(text);

      // Extract decisions
      const decisions = this.extractDecisions(text);

      // Extract action items
      const actionItems = this.extractActionItems(text);

      // Extract questions
      const questionsRaised = this.extractQuestions(text);

      const extractedData: ExtractedData = {
        participants,
        stakeholders,
        systems,
        requirements,
        timeline,
        budget,
        key_points: keyPoints,
        decisions,
        action_items: actionItems,
        questions_raised: questionsRaised,
        context: {
          format,
          word_count: text.split(/\s+/).length,
          extracted_at: new Date().toISOString()
        }
      };

      // Save extraction
      await this.saveExtraction(solutionId, extractedData);

      return {
        success: true,
        data: extractedData
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to parse transcript: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Extract named entities from text
   */
  async extractEntities(
    text: string,
    entityTypes: EntityType[]
  ): Promise<ToolResponse<{ entities: Entity[] }>> {
    try {
      const doc = nlp(text);
      const entities: Entity[] = [];

      for (const type of entityTypes) {
        switch (type) {
          case 'person':
            doc.people().forEach((person: any) => {
              entities.push({
                text: person.text(),
                type: 'person',
                confidence: 0.85
              });
            });
            break;

          case 'organization':
            doc.organizations().forEach((org: any) => {
              entities.push({
                text: org.text(),
                type: 'organization',
                confidence: 0.8
              });
            });
            break;

          case 'system':
            this.extractSystems(text).forEach((sys: Entity) => {
              entities.push(sys);
            });
            break;

          case 'date':
            // Extract dates using regex patterns
            const datePatterns = [
              /\b\d{1,2}\/\d{1,2}\/\d{4}\b/g,
              /\b\d{4}-\d{2}-\d{2}\b/g,
              /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/gi,
              /\bQ[1-4]\s+\d{4}\b/gi
            ];
            for (const pattern of datePatterns) {
              const matches = text.match(pattern);
              if (matches) {
                matches.forEach(match => {
                  entities.push({
                    text: match,
                    type: 'date',
                    confidence: 0.85
                  });
                });
              }
            }
            break;

          case 'money':
            // Extract money using regex
            const moneyPattern = /\$[\d,]+(?:\.\d{2})?[KMB]?|\d+\s*(?:dollars?|USD|EUR)/gi;
            const moneyMatches = text.match(moneyPattern);
            if (moneyMatches) {
              moneyMatches.forEach(match => {
                entities.push({
                  text: match,
                  type: 'money',
                  confidence: 0.9
                });
              });
            }
            break;

          case 'number':
            // Extract significant numbers (avoid extracting every number)
            const numberPattern = /\b\d{2,}(?:,\d{3})*\b/g;
            const numberMatches = text.match(numberPattern);
            if (numberMatches) {
              numberMatches.forEach(match => {
                entities.push({
                  text: match,
                  type: 'number',
                  confidence: 0.85
                });
              });
            }
            break;
        }
      }

      return {
        success: true,
        data: { entities }
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to extract entities: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Categorize extracted information to solution description sections
   */
  async categorizeInformation(
    _solutionId: string,
    extractedData: ExtractedData
  ): Promise<ToolResponse<{ section_mappings: Record<string, SectionMapping> }>> {
    try {
      const sectionMappings: Record<string, SectionMapping> = {};

      // Executive Summary mappings
      sectionMappings['1_executive_summary'] = {
        section_id: '1_executive_summary',
        confidence: 0.95,
        data: {
          stakeholders: extractedData.stakeholders,
          timeline: extractedData.timeline,
          budget: extractedData.budget,
          key_objectives: extractedData.requirements.functional.slice(0, 5)
        }
      };

      // Workflows mapping
      const workflowKeywords = ['approval', 'workflow', 'process', 'review', 'routing'];
      const workflowReqs = extractedData.requirements.functional.filter(req =>
        workflowKeywords.some(kw => req.toLowerCase().includes(kw))
      );

      if (workflowReqs.length > 0) {
        sectionMappings['3.2_workflows'] = {
          section_id: '3.2_workflows',
          confidence: 0.85,
          data: {
            workflows: workflowReqs,
            stakeholders: extractedData.stakeholders.filter(s => s.role)
          }
        };
      }

      // Integration mapping
      if (extractedData.systems.length > 0) {
        sectionMappings['4.1_system_integrations'] = {
          section_id: '4.1_system_integrations',
          confidence: 0.9,
          data: {
            systems: extractedData.systems,
            integration_requirements: extractedData.requirements.functional.filter(req =>
              req.toLowerCase().includes('integrat') || req.toLowerCase().includes('connect')
            )
          }
        };
      }

      // Timeline mapping
      if (extractedData.timeline.milestones.length > 0 || extractedData.timeline.target_golive) {
        sectionMappings['14_timeline'] = {
          section_id: '14_timeline',
          confidence: 0.9,
          data: {
            milestones: extractedData.timeline.milestones,
            target_golive: extractedData.timeline.target_golive
          }
        };
      }

      // User count for user experience section
      const userNumbers = extractedData.context.word_count ? this.extractUserCount(extractedData) : null;
      if (userNumbers) {
        sectionMappings['7_user_experience'] = {
          section_id: '7_user_experience',
          confidence: 0.8,
          data: {
            user_count: userNumbers
          }
        };
      }

      return {
        success: true,
        data: { section_mappings: sectionMappings }
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to categorize information: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private extractParticipants(doc: any, format: string): string[] {
    const participants: string[] = [];

    if (format === 'meeting') {
      // Look for patterns like "John Smith:", "Sarah (speaking):"
      const people = doc.people().out('array');
      participants.push(...people);
    } else {
      // For other formats, just extract all people
      const people = doc.people().out('array');
      participants.push(...people);
    }

    return [...new Set(participants)]; // Remove duplicates
  }

  private extractStakeholders(text: string): Entity[] {
    const stakeholders: Entity[] = [];
    const lines = text.split('\n');

    for (const line of lines) {
      const lowerLine = line.toLowerCase();

      // Look for role keywords
      for (const keyword of EXTRACTION_CONFIG.STAKEHOLDER_KEYWORDS) {
        if (lowerLine.includes(keyword)) {
          // Try to extract name before or after the role
          const doc = nlp(line);
          const people = doc.people().out('array');

          for (const person of people) {
            stakeholders.push({
              text: person,
              type: 'person',
              role: keyword.toUpperCase(),
              confidence: 0.85,
              context: line.trim()
            });
          }
        }
      }
    }

    return stakeholders;
  }

  private extractSystems(text: string): Entity[] {
    const systems: Entity[] = [];
    const doc = nlp(text);

    // Extract organizations (many are systems)
    const orgs = doc.organizations().out('array');
    for (const org of orgs) {
      systems.push({
        text: org,
        type: 'system',
        confidence: 0.75
      });
    }

    // Look for known system keywords
    for (const keyword of EXTRACTION_CONFIG.SYSTEM_KEYWORDS) {
      const regex = new RegExp(`\\b${keyword}[\\w\\s]*\\b`, 'gi');
      const matches = text.match(regex);

      if (matches) {
        for (const match of matches) {
          systems.push({
            text: match.trim(),
            type: 'system',
            confidence: 0.9
          });
        }
      }
    }

    // Remove duplicates
    const uniqueSystems = systems.filter((sys, index, self) =>
      index === self.findIndex(s => s.text.toLowerCase() === sys.text.toLowerCase())
    );

    return uniqueSystems;
  }

  private extractRequirements(text: string): { functional: string[]; non_functional: string[] } {
    const functional: string[] = [];
    const nonFunctional: string[] = [];

    const sentences = nlp(text).sentences().out('array');

    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();

      // Check if sentence contains requirement keywords
      const hasReqKeyword = EXTRACTION_CONFIG.REQUIREMENT_KEYWORDS.some(kw => lower.includes(kw));

      if (hasReqKeyword) {
        // Classify as functional or non-functional
        const isNonFunctional = lower.includes('user') || lower.includes('performance') ||
          lower.includes('scalability') || lower.includes('security');

        if (isNonFunctional) {
          nonFunctional.push(sentence);
        } else {
          functional.push(sentence);
        }
      }
    }

    return { functional, non_functional: nonFunctional };
  }

  private extractTimeline(_doc: any, _text: string): ExtractedData['timeline'] {
    const milestones: Array<{ date: string; description: string }> = [];
    let targetGolive: string | undefined;

    // Extract dates using simple text search
    const text = _text;
    const datePattern = /\b(?:Q[1-4]\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})\b/gi;
    const dates = text.match(datePattern) || [];

    for (const dateText of dates) {
      // Get context around the date
      const index = text.indexOf(dateText);
      if (index !== -1) {
        const context = text.substring(Math.max(0, index - 100), Math.min(text.length, index + 100));

        milestones.push({
          date: dateText,
          description: context.trim()
        });

        // Check if it's a go-live date
        if (context.toLowerCase().includes('go-live') || context.toLowerCase().includes('launch')) {
          targetGolive = dateText;
        }
      }
    }

    return {
      milestones,
      target_golive: targetGolive
    };
  }

  private extractBudget(_doc: any, text: string): { amount: number; currency: string } | undefined {
    // Extract budget using regex
    const budgetPattern = /\$\s*([\d,]+(?:,\d{3})*(?:\.\d{2})?)\s*([KMB])?/gi;
    const matches = [...text.matchAll(budgetPattern)];

    if (matches.length > 0) {
      // Find the largest amount
      const amounts = matches.map(match => {
        let amount = parseFloat(match[1].replace(/,/g, ''));
        const multiplier = match[2];

        if (multiplier === 'K') amount *= 1000;
        else if (multiplier === 'M') amount *= 1000000;
        else if (multiplier === 'B') amount *= 1000000000;

        return { amount, currency: 'USD' };
      });

      amounts.sort((a, b) => b.amount - a.amount);
      return amounts[0];
    }

    return undefined;
  }

  private extractKeyPoints(text: string): string[] {
    // Use TF-IDF to find important sentences
    this.tfidf.addDocument(text);

    const sentences = nlp(text).sentences().out('array');
    const scores: Array<{ sentence: string; score: number }> = [];

    for (const sentence of sentences) {
      if (sentence.split(/\s+/).length < 5) continue; // Skip very short sentences

      let score = 0;
      const words = this.tokenizer.tokenize(sentence.toLowerCase()) || [];

      for (const word of words) {
        score += this.tfidf.tfidf(word, 0);
      }

      scores.push({ sentence, score: score / words.length });
    }

    // Return top 10 sentences
    scores.sort((a, b) => b.score - a.score);
    return scores.slice(0, 10).map(s => s.sentence);
  }

  private extractDecisions(text: string): string[] {
    const decisions: string[] = [];
    const sentences = nlp(text).sentences().out('array');

    const decisionKeywords = ['decided', 'agreed', 'approved', 'confirmed', 'selected', 'chose'];

    for (const sentence of sentences) {
      if (decisionKeywords.some(kw => sentence.toLowerCase().includes(kw))) {
        decisions.push(sentence);
      }
    }

    return decisions;
  }

  private extractActionItems(text: string): string[] {
    const actionItems: string[] = [];
    const sentences = nlp(text).sentences().out('array');

    const actionKeywords = ['will', 'should', 'need to', 'must', 'action:', 'todo:', 'task:'];

    for (const sentence of sentences) {
      if (actionKeywords.some(kw => sentence.toLowerCase().includes(kw))) {
        actionItems.push(sentence);
      }
    }

    return actionItems;
  }

  private extractQuestions(text: string): string[] {
    const questions: string[] = [];
    const sentences = nlp(text).sentences().out('array');

    for (const sentence of sentences) {
      if (sentence.includes('?') || sentence.toLowerCase().startsWith('how') ||
        sentence.toLowerCase().startsWith('what') || sentence.toLowerCase().startsWith('when') ||
        sentence.toLowerCase().startsWith('where') || sentence.toLowerCase().startsWith('why')) {
        questions.push(sentence);
      }
    }

    return questions;
  }

  private extractUserCount(extractedData: ExtractedData): number | null {
    // Look for numbers in context of "users"
    const text = JSON.stringify(extractedData);
    const userPattern = /(\d+)\s+users?/gi;
    const matches = text.match(userPattern);

    if (matches && matches.length > 0) {
      const numbers = matches.map(m => parseInt(m.match(/\d+/)?.[0] || '0'));
      return Math.max(...numbers);
    }

    return null;
  }

  private async saveExtraction(solutionId: string, data: ExtractedData): Promise<void> {
    const extractionId = uuidv4();
    const extractionPath = path.join(this.dataDir, solutionId, 'extractions', `${extractionId}.json`);

    await fs.mkdir(path.dirname(extractionPath), { recursive: true });
    await fs.writeFile(extractionPath, JSON.stringify(data, null, 2), 'utf-8');
  }
}
