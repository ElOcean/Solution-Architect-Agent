#!/usr/bin/env node

/**
 * M-Files Solution Architect Agent - MCP Server
 * Multi-agent system for generating M-Files solution descriptions
 */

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
    name: 'mfiles-solution-architect-agent',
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
  try {
    const solutions = await documentService.listSolutions();

    return {
      resources: solutions.map(sol => ({
        uri: `solution://${sol.id}/document`,
        name: `Solution: ${sol.name}`,
        description: `M-Files solution description for ${sol.name} (${Math.round(sol.completeness)}% complete)`,
        mimeType: 'application/json'
      }))
    };
  } catch (error) {
    console.error('Error listing resources:', error);
    return { resources: [] };
  }
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  try {
    const match = request.params.uri.match(/^solution:\/\/(.+)\/document$/);
    if (!match) {
      throw new Error('Invalid resource URI');
    }

    const [, solutionId] = match;
    const document = await documentService.loadDocument(solutionId);

    // Convert Map to object for JSON serialization
    const serializable = {
      ...document,
      sections: Object.fromEntries(document.sections)
    };

    return {
      contents: [{
        uri: request.params.uri,
        mimeType: 'application/json',
        text: JSON.stringify(serializable, null, 2)
      }]
    };
  } catch (error) {
    throw new Error(`Failed to read resource: ${error instanceof Error ? error.message : String(error)}`);
  }
});

// ============================================================================
// TOOLS - Implement agent capabilities
// ============================================================================

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      // ========================================================================
      // Document Management Tools
      // ========================================================================
      {
        name: 'create_solution',
        description: 'Initialize a new solution description project',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Solution name (e.g., "Acme Corp Invoice Management")' },
            customer_id: { type: 'string', description: 'Optional customer identifier' }
          },
          required: ['name']
        }
      },
      {
        name: 'create_section',
        description: 'Create a new section in the solution description',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string', description: 'Solution ID' },
            section_id: {
              type: 'string',
              description: 'Section identifier (e.g., "1_executive_summary", "3.2_workflows")',
              enum: [
                '1_executive_summary', '2_current_state', '3.1_vault_structure',
                '3.2_workflows', '3.3_metadata_model', '3.4_search_views',
                '4.1_system_integrations', '4.2_authentication', '5_document_management',
                '6_compliance', '7_user_experience', '8_migration', '9_training',
                '10_technical_specs', '11_deliverables', '12_success_criteria',
                '13_risks', '14_timeline', '15_assumptions'
              ]
            },
            title: { type: 'string', description: 'Section title' },
            content: { type: 'string', description: 'Section content in Markdown format' }
          },
          required: ['solution_id', 'section_id', 'title', 'content']
        }
      },
      {
        name: 'update_section',
        description: 'Update an existing section with new or refined content',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_id: { type: 'string' },
            content: { type: 'string', description: 'New content (replaces existing)' },
            reason: { type: 'string', description: 'Reason for update (logged in changelog)' }
          },
          required: ['solution_id', 'section_id', 'content', 'reason']
        }
      },
      {
        name: 'get_section_status',
        description: 'Get completion status and metrics for sections',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_id: { type: 'string', description: 'Optional: specific section (omit for all)' }
          },
          required: ['solution_id']
        }
      },

      // ========================================================================
      // Extraction Tools
      // ========================================================================
      {
        name: 'parse_transcript',
        description: 'Parse meeting transcript or document to extract structured requirements and information',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            text: { type: 'string', description: 'Transcript or document text to parse' },
            format: {
              type: 'string',
              enum: ['meeting', 'email', 'document', 'notes'],
              default: 'meeting',
              description: 'Type of document being parsed'
            }
          },
          required: ['solution_id', 'text']
        }
      },
      {
        name: 'extract_entities',
        description: 'Extract named entities (people, organizations, systems, dates, etc.) from text',
        inputSchema: {
          type: 'object',
          properties: {
            text: { type: 'string' },
            entity_types: {
              type: 'array',
              items: { type: 'string', enum: ['person', 'organization', 'system', 'date', 'money', 'number'] },
              description: 'Types of entities to extract'
            }
          },
          required: ['text', 'entity_types']
        }
      },
      {
        name: 'categorize_information',
        description: 'Map extracted information to appropriate solution description sections',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            extracted_data: {
              type: 'object',
              description: 'Data from parse_transcript or extract_entities'
            }
          },
          required: ['solution_id', 'extracted_data']
        }
      },

      // ========================================================================
      // Technical Validation Tools
      // ========================================================================
      {
        name: 'validate_workflow',
        description: 'Validate M-Files workflow design for correctness and completeness',
        inputSchema: {
          type: 'object',
          properties: {
            workflow_definition: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                object_type: { type: 'string' },
                states: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      is_initial: { type: 'boolean' },
                      is_final: { type: 'boolean' }
                    }
                  }
                },
                transitions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      from_state: { type: 'string' },
                      to_state: { type: 'string' }
                    }
                  }
                },
                permissions: { type: 'object' }
              }
            }
          },
          required: ['workflow_definition']
        }
      },
      {
        name: 'validate_mfiles_config',
        description: 'Validate complete M-Files vault configuration for technical feasibility',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            config: {
              type: 'object',
              description: 'Complete M-Files configuration (object types, classes, properties, workflows, value lists)'
            }
          },
          required: ['solution_id', 'config']
        }
      },
      {
        name: 'estimate_effort',
        description: 'Estimate implementation effort, complexity, and timeline',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            requirements: {
              type: 'object',
              description: 'Solution requirements (object types, workflows, integrations, user count, etc.)'
            }
          },
          required: ['solution_id', 'requirements']
        }
      },

      // ========================================================================
      // QA Tools
      // ========================================================================
      {
        name: 'check_completeness',
        description: 'QA Agent 1: Check if sections have adequate content and identify gaps',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_ids: {
              type: 'array',
              items: { type: 'string' },
              description: 'Sections to check (omit for all sections)'
            }
          },
          required: ['solution_id']
        }
      },
      {
        name: 'validate_technical',
        description: 'QA Agent 2: Validate technical accuracy and M-Files feasibility',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_ids: {
              type: 'array',
              items: { type: 'string' },
              description: 'Sections to validate (omit for all)'
            }
          },
          required: ['solution_id']
        }
      },
      {
        name: 'check_consistency',
        description: 'QA Agent 3: Check for contradictions and inconsistencies between sections',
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
        description: 'Run all QA agents in parallel and generate comprehensive quality report',
        inputSchema: {
          type: 'object',
          properties: {
            solution_id: { type: 'string' },
            section_ids: {
              type: 'array',
              items: { type: 'string' },
              description: 'Sections to validate (omit for all)'
            },
            qa_level: {
              type: 'string',
              enum: ['quick', 'full', 'technical_only'],
              default: 'full',
              description: 'Level of QA to perform'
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

    // Type guard for args
    if (!args || typeof args !== 'object') {
      throw new Error('Invalid arguments provided');
    }

    switch (name) {
      // ======================================================================
      // Document Management Tools
      // ======================================================================
      case 'create_solution':
        result = await documentService.createSolution(args.name as string, args.customer_id as string | undefined);
        break;

      case 'create_section':
        result = await documentService.createSection(
          args.solution_id as string,
          args.section_id as string,
          args.title as string,
          args.content as string
        );
        break;

      case 'update_section':
        result = await documentService.updateSection(
          args.solution_id as string,
          args.section_id as string,
          args.content as string,
          args.reason as string
        );
        break;

      case 'get_section_status':
        result = await documentService.getSectionStatus(
          args.solution_id as string,
          args.section_id as string | undefined
        );
        break;

      // ======================================================================
      // Extraction Tools
      // ======================================================================
      case 'parse_transcript':
        result = await extractionService.parseTranscript(
          args.solution_id as string,
          args.text as string,
          (args.format as any) || 'meeting'
        );
        break;

      case 'extract_entities':
        result = await extractionService.extractEntities(
          args.text as string,
          args.entity_types as any[]
        );
        break;

      case 'categorize_information':
        result = await extractionService.categorizeInformation(
          args.solution_id as string,
          args.extracted_data as any
        );
        break;

      // ======================================================================
      // Technical Validation Tools
      // ======================================================================
      case 'validate_workflow':
        result = await validationService.validateWorkflow(
          args.workflow_definition as any
        );
        break;

      case 'validate_mfiles_config':
        result = await validationService.validateMFilesConfig(
          args.solution_id as string,
          args.config as any
        );
        break;

      case 'estimate_effort':
        result = await validationService.estimateEffort(
          args.solution_id as string,
          args.requirements as any
        );
        break;

      // ======================================================================
      // QA Tools
      // ======================================================================
      case 'check_completeness':
        result = await qaService.checkCompleteness(
          args.solution_id as string,
          args.section_ids as string[] | undefined
        );
        break;

      case 'validate_technical':
        result = await qaService.validateTechnical(
          args.solution_id as string,
          args.section_ids as string[] | undefined
        );
        break;

      case 'check_consistency':
        result = await qaService.checkConsistency(
          args.solution_id as string
        );
        break;

      case 'trigger_qa_loop':
        result = await qaService.triggerQALoop(
          args.solution_id as string,
          args.section_ids as string[] | undefined,
          (args.qa_level as any) || 'full'
        );
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    // Handle ToolResponse format
    if (result && typeof result === 'object' && 'success' in result) {
      if (!result.success) {
        return {
          content: [{
            type: 'text',
            text: `Error: ${result.error || 'Unknown error'}`
          }],
          isError: true
        };
      }

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result.data || result, null, 2)
        }]
      };
    }

    // Fallback for raw results
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2)
      }]
    };

  } catch (error) {
    console.error(`Tool error (${name}):`, error);
    return {
      content: [{
        type: 'text',
        text: `Error executing ${name}: ${error instanceof Error ? error.message : String(error)}`
      }],
      isError: true
    };
  }
});

// ============================================================================
// Start Server
// ============================================================================

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Log to stderr (stdout is used for MCP protocol)
  console.error('M-Files Solution Architect Agent MCP server running');
  console.error('Available tools: document management, extraction, validation, QA');
  console.error('Version: 1.0.0');
}

main().catch((error) => {
  console.error('Fatal server error:', error);
  process.exit(1);
});
