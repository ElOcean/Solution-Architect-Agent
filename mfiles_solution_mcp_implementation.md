# M-Files Solution Description Agent - MCP Implementation Guide

## Overview

This guide shows how to implement the multi-agent M-Files solution description system using **Model Context Protocol (MCP)** - the same architecture that powers Claude's tool integration.

## Why MCP?

- ✅ **Standardized tool interface** - Tools work consistently across agents
- ✅ **State management** - Document state persists across agent calls
- ✅ **Resource handling** - Efficient document storage and retrieval
- ✅ **Parallel execution** - QA agents can run simultaneously
- ✅ **Built for Claude** - Native integration with Claude Sonnet 4

---

## Architecture Diagram

```
┌────────────────────────────────────────────────────────────┐
│                    MCP Server (Node.js)                    │
│  ┌──────────────────────────────────────────────────────┐ │
│  │              Resource Management                     │ │
│  │  - solution_description (current state)              │ │
│  │  - section_status (completion tracking)              │ │
│  │  - qa_reports (validation results)                   │ │
│  │  - extracted_data (parsed transcripts)               │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                            │
│  ┌──────────────────────────────────────────────────────┐ │
│  │                   Tool Handlers                      │ │
│  │  📄 Document Tools                                   │ │
│  │     - create_section                                 │ │
│  │     - update_section                                 │ │
│  │     - get_section_status                             │ │
│  │                                                       │ │
│  │  🔍 Extraction Tools                                 │ │
│  │     - parse_transcript                               │ │
│  │     - extract_entities                               │ │
│  │     - categorize_information                         │ │
│  │                                                       │ │
│  │  ⚙️ Technical Validation Tools                       │ │
│  │     - validate_workflow                              │ │
│  │     - validate_mfiles_config                         │ │
│  │     - estimate_effort                                │ │
│  │                                                       │ │
│  │  ✅ QA Tools                                         │ │
│  │     - check_completeness                             │ │
│  │     - validate_technical                             │ │
│  │     - check_consistency                              │ │
│  │     - trigger_qa_loop                                │ │
│  └──────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
                            ↕
                    MCP Protocol (stdio)
                            ↕
┌────────────────────────────────────────────────────────────┐
│                    Claude Desktop App                       │
│  ┌──────────────────────────────────────────────────────┐ │
│  │          Orchestrator Agent (Claude)                 │ │
│  │  - Coordinates workflow                              │ │
│  │  - Routes to specialized agents                      │ │
│  │  - Manages user interaction                          │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                            │
│  ┌──────────────────────────────────────────────────────┐ │
│  │         Specialized Sub-Agents (Claude)              │ │
│  │  - Extraction Agent                                  │ │
│  │  - Drafting Agent                                    │ │
│  │  - Technical Agent                                   │ │
│  │  - QA Agents (3x)                                    │ │
│  └──────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
mfiles-solution-agent/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts                 # MCP server entry point
│   ├── resources/               # Resource handlers
│   │   ├── documentResource.ts
│   │   ├── statusResource.ts
│   │   └── qaResource.ts
│   ├── tools/                   # Tool implementations
│   │   ├── document/
│   │   │   ├── createSection.ts
│   │   │   ├── updateSection.ts
│   │   │   └── getStatus.ts
│   │   ├── extraction/
│   │   │   ├── parseTranscript.ts
│   │   │   ├── extractEntities.ts
│   │   │   └── categorize.ts
│   │   ├── technical/
│   │   │   ├── validateWorkflow.ts
│   │   │   ├── validateConfig.ts
│   │   │   └── estimateEffort.ts
│   │   └── qa/
│   │       ├── checkCompleteness.ts
│   │       ├── validateTechnical.ts
│   │       ├── checkConsistency.ts
│   │       └── triggerQALoop.ts
│   ├── services/                # Business logic
│   │   ├── documentService.ts
│   │   ├── extractionService.ts
│   │   ├── validationService.ts
│   │   └── qaService.ts
│   ├── models/                  # Data models
│   │   ├── solutionDescription.ts
│   │   ├── section.ts
│   │   ├── qaReport.ts
│   │   └── extractedData.ts
│   └── utils/
│       ├── nlp.ts              # NLP utilities
│       ├── mfilesValidation.ts # M-Files validation logic
│       └── templateEngine.ts   # Section templates
├── prompts/                     # Agent system prompts
│   ├── orchestrator.md
│   ├── extraction.md
│   ├── drafting.md
│   ├── technical.md
│   └── qa/
│       ├── completeness.md
│       ├── technical.md
│       └── consistency.md
├── data/                        # Persistent storage
│   └── solutions/              # One folder per project
│       └── {project_id}/
│           ├── document.json
│           ├── sections/
│           ├── qa_reports/
│           └── metadata.json
└── claude_desktop_config.json  # Claude Desktop configuration
```

---

## Step 1: MCP Server Setup

### package.json

```json
{
  "name": "mfiles-solution-agent",
  "version": "1.0.0",
  "type": "module",
  "description": "MCP server for M-Files solution description generation",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "watch": "tsc --watch",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^0.5.0",
    "natural": "^6.0.0",           
    "compromise": "^14.0.0",        
    "zod": "^3.22.0",               
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.3.0"
  }
}
```

### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## Step 2: Core MCP Server Implementation

### src/index.ts

```typescript
#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { DocumentService } from './services/documentService.js';
import { ExtractionService } from './services/extractionService.js';
import { ValidationService } from './services/validationService.js';
import { QAService } from './services/qaService.js';

// Initialize services
const documentService = new DocumentService();
const extractionService = new ExtractionService();
const validationService = new ValidationService();
const qaService = new QAService();

// Create MCP server
const server = new Server(
  {
    name: 'mfiles-solution-agent',
    version: '1.0.0',
  },
  {
    capabilities: {
      resources: {},
      tools: {},
    },
  }
);

// ============================================================================
// RESOURCES - Expose document state to Claude
// ============================================================================

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  const solutions = await documentService.listSolutions();
  
  return {
    resources: solutions.map(sol => ({
      uri: `solution://${sol.id}/document`,
      name: `Solution: ${sol.name}`,
      description: `M-Files solution description for ${sol.name}`,
      mimeType: 'application/json'
    }))
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const match = request.params.uri.match(/^solution:\/\/(.+)\/document$/);
  if (!match) {
    throw new Error('Invalid resource URI');
  }
  
  const [, solutionId] = match;
  const document = await documentService.getDocument(solutionId);
  
  return {
    contents: [{
      uri: request.params.uri,
      mimeType: 'application/json',
      text: JSON.stringify(document, null, 2)
    }]
  };
});

// ============================================================================
// TOOLS - Implement agent capabilities
// ============================================================================

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      // Document Management Tools
      {
        name: 'create_section',
        description: 'Create a new section in the solution description',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string', description: 'Solution ID' },
            section_id: { type: 'string', description: 'Section identifier (e.g., "3.2_workflows")' },
            title: { type: 'string', description: 'Section title' },
            content: { type: 'string', description: 'Section content in Markdown' },
            metadata: {
              type: 'object',
              properties: {
                status: { type: 'string', enum: ['draft', 'complete', 'needs_review'] },
                completeness: { type: 'number', minimum: 0, maximum: 100 },
                tbc_count: { type: 'number' }
              }
            }
          },
          required: ['solution_id', 'section_id', 'title', 'content']
        }
      },
      {
        name: 'update_section',
        description: 'Update an existing section',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_id: { type: 'string' },
            content: { type: 'string' },
            reason: { type: 'string', description: 'Reason for update' }
          },
          required: ['solution_id', 'section_id', 'content', 'reason']
        }
      },
      {
        name: 'get_section_status',
        description: 'Get completion status of sections',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_id: { type: 'string', description: 'Optional specific section' }
          },
          required: ['solution_id']
        }
      },
      
      // Extraction Tools
      {
        name: 'parse_transcript',
        description: 'Parse meeting transcript or document to extract structured information',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            text: { type: 'string', description: 'Transcript text' },
            format: { 
              type: 'string', 
              enum: ['meeting', 'email', 'document', 'notes'],
              default: 'meeting'
            }
          },
          required: ['solution_id', 'text']
        }
      },
      {
        name: 'extract_entities',
        description: 'Extract named entities (people, systems, dates, etc.) from text',
        inputSchema: {
          type: 'object',
          properties: {
            text: { type: 'string' },
            entity_types: {
              type: 'array',
              items: { type: 'string', enum: ['person', 'organization', 'system', 'date', 'money', 'number'] }
            }
          },
          required: ['text', 'entity_types']
        }
      },
      {
        name: 'categorize_information',
        description: 'Map extracted information to solution description sections',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            extracted_data: { type: 'object', description: 'Data from parse_transcript' }
          },
          required: ['solution_id', 'extracted_data']
        }
      },
      
      // Technical Validation Tools
      {
        name: 'validate_workflow',
        description: 'Validate M-Files workflow design for correctness',
        inputSchema: {
          type: 'object',
          properties: {
            workflow_definition: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                states: { type: 'array' },
                transitions: { type: 'array' },
                permissions: { type: 'object' }
              }
            }
          },
          required: ['workflow_definition']
        }
      },
      {
        name: 'validate_mfiles_config',
        description: 'Validate complete M-Files vault configuration',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            config: {
              type: 'object',
              description: 'Complete M-Files configuration'
            }
          },
          required: ['solution_id', 'config']
        }
      },
      {
        name: 'estimate_effort',
        description: 'Estimate implementation effort and complexity',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            requirements: { type: 'object' }
          },
          required: ['solution_id', 'requirements']
        }
      },
      
      // QA Tools
      {
        name: 'check_completeness',
        description: 'Check if sections have adequate content and identify gaps',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_ids: { 
              type: 'array', 
              items: { type: 'string' },
              description: 'Sections to check (empty = all)'
            }
          },
          required: ['solution_id']
        }
      },
      {
        name: 'validate_technical',
        description: 'Validate technical accuracy and M-Files feasibility',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_ids: { type: 'array', items: { type: 'string' } }
          },
          required: ['solution_id']
        }
      },
      {
        name: 'check_consistency',
        description: 'Check for contradictions and inconsistencies between sections',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' }
          },
          required: ['solution_id']
        }
      },
      {
        name: 'trigger_qa_loop',
        description: 'Run all QA agents and generate comprehensive quality report',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_ids: { type: 'array', items: { type: 'string' } },
            qa_level: { 
              type: 'string', 
              enum: ['quick', 'full', 'technical_only'],
              default: 'full'
            }
          },
          required: ['solution_id']
        }
      }
    ]
  };
});

// Tool call handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    let result;
    
    switch (name) {
      // Document Tools
      case 'create_section':
        result = await documentService.createSection(
          args.solution_id,
          args.section_id,
          args.title,
          args.content,
          args.metadata
        );
        break;
        
      case 'update_section':
        result = await documentService.updateSection(
          args.solution_id,
          args.section_id,
          args.content,
          args.reason
        );
        break;
        
      case 'get_section_status':
        result = await documentService.getSectionStatus(
          args.solution_id,
          args.section_id
        );
        break;
        
      // Extraction Tools
      case 'parse_transcript':
        result = await extractionService.parseTranscript(
          args.solution_id,
          args.text,
          args.format || 'meeting'
        );
        break;
        
      case 'extract_entities':
        result = await extractionService.extractEntities(
          args.text,
          args.entity_types
        );
        break;
        
      case 'categorize_information':
        result = await extractionService.categorizeInformation(
          args.solution_id,
          args.extracted_data
        );
        break;
        
      // Technical Validation Tools
      case 'validate_workflow':
        result = await validationService.validateWorkflow(
          args.workflow_definition
        );
        break;
        
      case 'validate_mfiles_config':
        result = await validationService.validateMFilesConfig(
          args.solution_id,
          args.config
        );
        break;
        
      case 'estimate_effort':
        result = await validationService.estimateEffort(
          args.solution_id,
          args.requirements
        );
        break;
        
      // QA Tools
      case 'check_completeness':
        result = await qaService.checkCompleteness(
          args.solution_id,
          args.section_ids
        );
        break;
        
      case 'validate_technical':
        result = await qaService.validateTechnical(
          args.solution_id,
          args.section_ids
        );
        break;
        
      case 'check_consistency':
        result = await qaService.checkConsistency(
          args.solution_id
        );
        break;
        
      case 'trigger_qa_loop':
        result = await qaService.triggerQALoop(
          args.solution_id,
          args.section_ids,
          args.qa_level || 'full'
        );
        break;
        
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
    
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2)
      }]
    };
    
  } catch (error) {
    return {
      content: [{
        type: 'text',
        text: `Error: ${error.message}`
      }],
      isError: true
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('M-Files Solution Agent MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
```

---

## Step 3: Service Implementation Examples

### src/services/documentService.ts

```typescript
import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

interface Section {
  id: string;
  title: string;
  content: string;
  metadata: {
    status: 'draft' | 'complete' | 'needs_review';
    completeness: number;
    tbc_count: number;
    last_updated: string;
    version: number;
  };
}

interface SolutionDocument {
  id: string;
  name: string;
  sections: Map<string, Section>;
  created_at: string;
  updated_at: string;
}

export class DocumentService {
  private dataDir = path.join(process.cwd(), 'data', 'solutions');
  
  async createSection(
    solutionId: string,
    sectionId: string,
    title: string,
    content: string,
    metadata?: Partial<Section['metadata']>
  ): Promise<{ success: boolean; section_id: string; version: number }> {
    const document = await this.loadDocument(solutionId);
    
    // Count [TBC] tags
    const tbcCount = (content.match(/\[TBC[^\]]*\]/g) || []).length;
    
    // Calculate completeness (rough estimate based on word count and TBC tags)
    const wordCount = content.split(/\s+/).length;
    const targetWords = 300; // Expected words per section
    const completeness = Math.min(
      100,
      Math.max(0, (wordCount / targetWords * 100) - (tbcCount * 10))
    );
    
    const section: Section = {
      id: sectionId,
      title,
      content,
      metadata: {
        status: metadata?.status || 'draft',
        completeness: metadata?.completeness || completeness,
        tbc_count: tbcCount,
        last_updated: new Date().toISOString(),
        version: 1
      }
    };
    
    document.sections.set(sectionId, section);
    await this.saveDocument(document);
    
    return {
      success: true,
      section_id: sectionId,
      version: section.metadata.version
    };
  }
  
  async updateSection(
    solutionId: string,
    sectionId: string,
    content: string,
    reason: string
  ): Promise<{ success: boolean; old_version: number; new_version: number }> {
    const document = await this.loadDocument(solutionId);
    const section = document.sections.get(sectionId);
    
    if (!section) {
      throw new Error(`Section ${sectionId} not found`);
    }
    
    const oldVersion = section.metadata.version;
    const tbcCount = (content.match(/\[TBC[^\]]*\]/g) || []).length;
    const wordCount = content.split(/\s+/).length;
    const completeness = Math.min(100, Math.max(0, (wordCount / 300 * 100) - (tbcCount * 10)));
    
    section.content = content;
    section.metadata.tbc_count = tbcCount;
    section.metadata.completeness = completeness;
    section.metadata.last_updated = new Date().toISOString();
    section.metadata.version += 1;
    
    // Log the change
    await this.logChange(solutionId, sectionId, reason, oldVersion, section.metadata.version);
    
    await this.saveDocument(document);
    
    return {
      success: true,
      old_version: oldVersion,
      new_version: section.metadata.version
    };
  }
  
  async getSectionStatus(
    solutionId: string,
    sectionId?: string
  ): Promise<Record<string, any>> {
    const document = await this.loadDocument(solutionId);
    
    if (sectionId) {
      const section = document.sections.get(sectionId);
      if (!section) {
        throw new Error(`Section ${sectionId} not found`);
      }
      return { [sectionId]: this.getSectionMetrics(section) };
    }
    
    // Return all sections
    const status: Record<string, any> = {};
    for (const [id, section] of document.sections) {
      status[id] = this.getSectionMetrics(section);
    }
    
    return status;
  }
  
  private getSectionMetrics(section: Section) {
    return {
      completeness: section.metadata.completeness,
      status: section.metadata.status,
      tbc_count: section.metadata.tbc_count,
      word_count: section.content.split(/\s+/).length,
      last_updated: section.metadata.last_updated,
      version: section.metadata.version
    };
  }
  
  // ... (helper methods: loadDocument, saveDocument, logChange, etc.)
}
```

### src/services/qaService.ts

```typescript
export class QAService {
  async triggerQALoop(
    solutionId: string,
    sectionIds?: string[],
    qaLevel: string = 'full'
  ): Promise<any> {
    const qaSessionId = uuidv4();
    
    // Run QA agents in parallel
    const [completenessReport, technicalReport, consistencyReport] = await Promise.all([
      qaLevel !== 'technical_only' ? this.checkCompleteness(solutionId, sectionIds) : null,
      this.validateTechnical(solutionId, sectionIds),
      qaLevel === 'full' ? this.checkConsistency(solutionId) : null
    ]);
    
    // Combine reports
    const overallScore = this.calculateOverallScore(
      completenessReport,
      technicalReport,
      consistencyReport
    );
    
    const criticalIssues = [
      ...(completenessReport?.critical || []),
      ...(technicalReport?.critical || []),
      ...(consistencyReport?.critical || [])
    ];
    
    const report = {
      qa_session_id: qaSessionId,
      timestamp: new Date().toISOString(),
      qa_level: qaLevel,
      sections_validated: sectionIds?.length || 'all',
      overall_score: overallScore,
      reports: {
        completeness: completenessReport,
        technical: technicalReport,
        consistency: consistencyReport
      },
      critical_issues: criticalIssues,
      recommendations: this.generateRecommendations(
        completenessReport,
        technicalReport,
        consistencyReport
      ),
      pass: overallScore >= 85 && criticalIssues.length === 0
    };
    
    // Save QA report
    await this.saveQAReport(solutionId, qaSessionId, report);
    
    return report;
  }
  
  async checkCompleteness(
    solutionId: string,
    sectionIds?: string[]
  ): Promise<any> {
    const document = await documentService.loadDocument(solutionId);
    const sectionsToCheck = sectionIds || Array.from(document.sections.keys());
    
    const results = [];
    let totalCompleteness = 0;
    let totalTBC = 0;
    
    for (const sectionId of sectionsToCheck) {
      const section = document.sections.get(sectionId);
      if (!section) continue;
      
      const issues = [];
      
      // Check word count
      const wordCount = section.content.split(/\s+/).length;
      if (wordCount < 100) {
        issues.push({
          severity: 'high',
          message: `Section has only ${wordCount} words (minimum 100 recommended)`
        });
      }
      
      // Check TBC tags
      if (section.metadata.tbc_count > 5) {
        issues.push({
          severity: 'medium',
          message: `Section has ${section.metadata.tbc_count} [TBC] tags (should be < 5)`
        });
      }
      
      // Check section-specific requirements
      const sectionRequirements = this.getSectionRequirements(sectionId);
      for (const req of sectionRequirements) {
        if (!section.content.toLowerCase().includes(req.toLowerCase())) {
          issues.push({
            severity: 'high',
            message: `Missing required content: ${req}`
          });
        }
      }
      
      totalCompleteness += section.metadata.completeness;
      totalTBC += section.metadata.tbc_count;
      
      results.push({
        section_id: sectionId,
        completeness: section.metadata.completeness,
        issues: issues,
        passed: issues.filter(i => i.severity === 'high').length === 0
      });
    }
    
    const avgCompleteness = totalCompleteness / sectionsToCheck.length;
    
    return {
      overall_completeness: Math.round(avgCompleteness),
      sections_checked: sectionsToCheck.length,
      total_tbc_count: totalTBC,
      section_results: results,
      critical: results.filter(r => !r.passed).map(r => ({
        section: r.section_id,
        issues: r.issues.filter(i => i.severity === 'high')
      })),
      passed: avgCompleteness >= 80 && totalTBC < 10
    };
  }
  
  // ... (other QA methods)
}
```

---

## Step 4: Claude Desktop Configuration

### claude_desktop_config.json

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json` on Mac):

```json
{
  "mcpServers": {
    "mfiles-solution-agent": {
      "command": "node",
      "args": [
        "/path/to/mfiles-solution-agent/dist/index.js"
      ],
      "env": {
        "DATA_DIR": "/path/to/mfiles-solution-agent/data"
      }
    }
  }
}
```

---

## Step 5: Agent Prompts

### prompts/orchestrator.md

```markdown
# Orchestrator Agent System Prompt

You are the Orchestrator Agent for M-Files solution description generation. You coordinate specialized agents and manage the overall workflow.

## Your Tools (via MCP)

**Document Management:**
- `create_section` - Create new solution description sections
- `update_section` - Update existing sections
- `get_section_status` - Check completion status

**Extraction & Analysis:**
- `parse_transcript` - Parse meeting transcripts
- `extract_entities` - Extract people, systems, dates
- `categorize_information` - Map info to sections

**Technical Validation:**
- `validate_workflow` - Check M-Files workflow designs
- `validate_mfiles_config` - Validate vault configuration
- `estimate_effort` - Estimate implementation effort

**Quality Assurance:**
- `check_completeness` - Check for gaps
- `validate_technical` - Verify technical accuracy
- `check_consistency` - Find contradictions
- `trigger_qa_loop` - Run full QA process

## Workflow

1. **When user provides transcript:**
   - Use `parse_transcript` to extract structured data
   - Use `extract_entities` to find people, systems, dates
   - Use `categorize_information` to map to sections
   - Use `create_section` for each section with known info
   - Mark unknowns with [TBC] tags

2. **When user provides new information:**
   - Update affected sections with `update_section`
   - Check if any section reached 70% completeness
   - If yes, run `trigger_qa_loop` on that section

3. **Present status to user:**
   - Use `get_section_status` to show progress
   - List critical gaps and questions
   - Show QA results if available

4. **Iterative refinement:**
   - Continuously improve based on feedback
   - Re-run QA when significant changes made
   - Mark sections as complete when QA passes

## Important

- ALWAYS use tools - don't try to track state in conversation
- RUN QA when sections are 70%+ complete
- Be proactive - identify gaps and ask targeted questions
- Update multiple sections when new info affects them
```

---

## Step 6: Usage Example

```typescript
// User interaction flow in Claude Desktop

USER: [Uploads meeting transcript]

CLAUDE (Orchestrator):
Let me analyze this transcript...

[Calls: parse_transcript]
[Calls: extract_entities]
[Calls: categorize_information]

Found:
- 3 stakeholders
- 2 systems (SAP, M365)
- 8 requirements
- Timeline: Q2 target

Creating initial sections...

[Calls: create_section("executive_summary", ...)]
[Calls: create_section("workflows", ...)]
[Calls: create_section("integrations", ...)]

[Calls: get_section_status]

## Current Status: 35% Complete

**Executive Summary**: 95% complete (ready for QA)
**Workflows**: 60% complete (missing approval thresholds)
**Integrations**: 40% complete (need SAP details)

Let me run QA on the Executive Summary since it's nearly complete...

[Calls: trigger_qa_loop(["executive_summary"], "full")]

QA Results:
✅ Completeness: 95%
⚠️ Technical: Missing SAP version
✅ Consistency: No issues

**Critical questions:**
1. What is your SAP version?
2. What are invoice approval thresholds?
3. Do you need OCR for invoice capture?

[Shows current document state]
```

---

## Benefits of MCP Implementation

1. ✅ **Persistent State** - Document state maintained between sessions
2. ✅ **Tool Reusability** - Same tools work across all agents
3. ✅ **Parallel QA** - Multiple QA agents run simultaneously
4. ✅ **Standardized Interface** - Clean protocol between Claude and tools
5. ✅ **Resource Management** - Efficient document storage and retrieval
6. ✅ **Testable** - Tools can be unit tested independently
7. ✅ **Extensible** - Easy to add new tools and capabilities

---

## Next Steps

1. **Build the MCP server** using the code above
2. **Implement core services** (document, extraction, validation, QA)
3. **Configure Claude Desktop** to use your MCP server
4. **Test with sample transcripts**
5. **Iterate and refine** based on results

Would you like me to implement any specific service in detail?
