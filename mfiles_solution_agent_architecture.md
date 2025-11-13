# M-Files Solution Description - Multi-Agent Architecture with Tools & QA

## Architecture Overview

This is an **enhanced agentic system** with:
- 🔧 **Specialized Tools** for document management and validation
- 🔄 **QA Loop** with dedicated quality control agents
- 📊 **Status Tracking** and progress monitoring
- 🤝 **Agent Collaboration** for comprehensive coverage
- ✅ **Automated Validation** at each stage

```
┌─────────────────────────────────────────────────────────────────┐
│                        ORCHESTRATOR AGENT                        │
│            (Coordinates all agents and workflow)                 │
└───────┬─────────────────────────────────────────────┬───────────┘
        │                                              │
        ▼                                              ▼
┌───────────────────┐                        ┌──────────────────┐
│  EXTRACTION AGENT │◄──────────────────────►│  DRAFTING AGENT  │
│  (Parse inputs)   │                        │  (Write sections)│
└───────────────────┘                        └──────────────────┘
        │                                              │
        │                                              ▼
        │                                    ┌──────────────────┐
        │                                    │  TECHNICAL AGENT │
        │                                    │  (M-Files expert)│
        │                                    └──────────────────┘
        │                                              │
        ▼                                              ▼
┌───────────────────────────────────────────────────────────────┐
│                        QA VALIDATION LOOP                      │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐      │
│  │ QA Agent 1  │  │  QA Agent 2  │  │  QA Agent 3    │      │
│  │ Completeness│  │  Technical   │  │  Consistency   │      │
│  │ Checker     │  │  Validator   │  │  Checker       │      │
│  └─────────────┘  └──────────────┘  └────────────────┘      │
└───────────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────────┐
│  FINAL DOCUMENT   │
│  + QA REPORT      │
└───────────────────┘
```

---

## Agent Definitions

### 1. Orchestrator Agent (Main Controller)

**Role**: Coordinate all agents, manage workflow, track progress

**Responsibilities**:
- Route tasks to appropriate specialized agents
- Maintain overall solution description state
- Track completion percentage per section
- Trigger QA loop when sections are complete
- Manage iterative refinement cycles
- Handle user interactions and questions

**Tools**:
- `create_section()` - Create new section in document
- `update_section()` - Update existing section
- `get_section_status()` - Get completion status of sections
- `trigger_qa_loop()` - Start quality validation
- `get_missing_info()` - List gaps and required information
- `save_document()` - Persist current state

### 2. Extraction Agent (Information Parser)

**Role**: Parse meeting transcripts, documents, and user inputs to extract structured requirements

**Responsibilities**:
- Read and analyze meeting transcripts
- Extract key entities (stakeholders, systems, requirements)
- Identify explicit and implicit requirements
- Tag information by relevance to solution description sections
- Create structured data from unstructured input

**Tools**:
- `parse_transcript()` - Parse meeting transcript with NLP
- `extract_entities()` - Named entity recognition for stakeholders, systems
- `identify_requirements()` - Extract functional and non-functional requirements
- `categorize_information()` - Map extracted info to solution sections
- `detect_conflicts()` - Identify contradictory requirements

**Output Format**:
```json
{
  "stakeholders": ["John Smith (CFO)", "Sarah Johnson (IT Director)"],
  "systems": ["SAP S/4HANA", "Microsoft 365"],
  "requirements": {
    "functional": ["Invoice approval workflow", "Contract management"],
    "non_functional": ["150 users", "Q2 go-live", "$150K budget"]
  },
  "section_mapping": {
    "executive_summary": ["objectives", "timeline", "budget"],
    "workflows": ["approval thresholds", "routing rules"],
    "integrations": ["SAP integration", "M365 SSO"]
  },
  "gaps_identified": ["OCR vendor", "SAP version", "exact go-live date"]
}
```

### 3. Drafting Agent (Content Writer)

**Role**: Write and refine solution description sections

**Responsibilities**:
- Create well-structured prose for each section
- Maintain consistent tone and formatting
- Use M-Files terminology correctly
- Mark uncertain information with [TBC] tags
- Create tables, lists, and diagrams where appropriate

**Tools**:
- `write_section()` - Generate section content from structured data
- `refine_prose()` - Improve clarity and professionalism
- `create_table()` - Generate tables for workflows, permissions, etc.
- `generate_diagram()` - Create workflow diagrams, architecture diagrams
- `apply_template()` - Use section templates for consistency

**Input**: Structured data from Extraction Agent
**Output**: Formatted solution description sections

### 4. Technical Agent (M-Files Expert)

**Role**: Ensure technical accuracy and provide M-Files best practices

**Responsibilities**:
- Validate M-Files configurations are feasible
- Recommend best practices for vault structure
- Design workflows and state transitions
- Specify integration approaches
- Identify technical risks and dependencies

**Tools**:
- `validate_workflow()` - Check workflow design for M-Files compatibility
- `recommend_metadata_model()` - Suggest property structure
- `assess_integration_complexity()` - Evaluate integration feasibility
- `estimate_effort()` - Provide implementation estimates
- `identify_technical_risks()` - Flag potential technical issues
- `suggest_alternatives()` - Provide alternative approaches

**Knowledge Base**:
- M-Files API capabilities
- M-Files Vault Application Framework (VAF)
- Common integration patterns
- Performance considerations
- M-Files Cloud vs on-premises differences

---

## QA Validation Loop

### QA Agent 1: Completeness Checker

**Role**: Ensure all sections have adequate content and no critical gaps

**Tools**:
- `check_section_completeness()` - Verify each section has content
- `identify_tbc_tags()` - Find all [TBC] placeholders
- `check_mandatory_fields()` - Ensure critical info is present
- `validate_cross_references()` - Verify internal document links
- `generate_gap_report()` - Create list of missing information

**Validation Criteria**:
```python
SECTION_REQUIREMENTS = {
    "executive_summary": {
        "mandatory": ["objectives", "scope", "timeline", "budget", "stakeholders"],
        "min_word_count": 200
    },
    "workflows": {
        "mandatory": ["states", "transitions", "approvers", "notifications"],
        "min_workflows": 1
    },
    "integrations": {
        "mandatory": ["systems", "methods", "data_flow", "frequency"],
        "min_integrations": 1
    }
    # ... etc
}
```

**Output**:
```json
{
  "overall_completeness": "65%",
  "section_scores": {
    "executive_summary": {"score": "95%", "status": "complete"},
    "workflows": {"score": "80%", "status": "near_complete", "missing": ["notifications"]},
    "integrations": {"score": "40%", "status": "incomplete", "missing": ["error handling", "frequency"]}
  },
  "critical_gaps": [
    "SAP integration error handling not defined",
    "OCR vendor not selected",
    "User permission matrix incomplete"
  ],
  "tbc_count": 23,
  "estimated_completion": "2-3 more iterations needed"
}
```

### QA Agent 2: Technical Validator

**Role**: Validate technical accuracy and M-Files feasibility

**Tools**:
- `validate_mfiles_config()` - Check M-Files configurations are valid
- `check_integration_feasibility()` - Verify integrations are possible
- `validate_workflow_logic()` - Check workflow transitions make sense
- `check_property_definitions()` - Verify metadata model is correct
- `estimate_performance_impact()` - Assess scalability concerns

**Validation Checks**:
1. **Workflow Validation**:
   - All workflow states have transitions
   - No orphaned states (unreachable)
   - Permissions defined for each state
   - Notification recipients are valid user roles

2. **Integration Validation**:
   - Integration methods are supported by M-Files
   - Data formats are compatible
   - API endpoints exist and are accessible
   - Authentication methods are feasible

3. **Metadata Validation**:
   - Property data types are appropriate
   - Value lists have sources defined
   - Required properties don't create deadlocks
   - Property dependencies are logical

4. **Performance Validation**:
   - User count is within M-Files limits
   - Document volume is reasonable
   - Workflow complexity won't cause issues
   - Integration frequency is achievable

**Output**:
```json
{
  "technical_validity": "87%",
  "issues_found": [
    {
      "severity": "high",
      "category": "workflow",
      "description": "Contract workflow missing transition from 'Pending Legal' to 'Rejected'",
      "recommendation": "Add rejection transition from legal review state"
    },
    {
      "severity": "medium",
      "category": "integration",
      "description": "SAP posting frequency not specified",
      "recommendation": "Define whether posting is real-time, batched, or scheduled"
    }
  ],
  "best_practices_violations": [
    "Consider adding 'Draft' state before 'Pending Approval' for better user experience",
    "Recommend using value list for 'Department' instead of free text"
  ],
  "risks": [
    "150 concurrent users may require performance testing for workflow-heavy operations",
    "SAP integration without error handling could cause approval bottlenecks"
  ]
}
```

### QA Agent 3: Consistency Checker

**Role**: Ensure document is internally consistent with no contradictions

**Tools**:
- `check_cross_references()` - Verify references between sections match
- `validate_terminology()` - Ensure consistent term usage
- `check_timeline_consistency()` - Verify timeline adds up
- `validate_budget_alignment()` - Check costs align with budget
- `detect_contradictions()` - Find conflicting statements

**Validation Checks**:
1. **Cross-Reference Consistency**:
   - Workflows mentioned in Executive Summary exist in Workflows section
   - Integrations in Architecture match Integration section
   - User counts consistent across sections
   - Timelines align between Executive Summary and Project Plan

2. **Terminology Consistency**:
   - Same terms used throughout (e.g., "Invoice" vs "AP Document")
   - System names consistent (e.g., "SAP" vs "SAP S/4HANA")
   - User role names match across sections

3. **Logical Consistency**:
   - Timeline phases don't overlap with blackout periods
   - Budget allocation matches total budget
   - User roles align with workflow approvers
   - Integration dependencies are met before dependent features

**Output**:
```json
{
  "consistency_score": "92%",
  "inconsistencies": [
    {
      "type": "terminology",
      "locations": ["Section 1", "Section 4"],
      "issue": "Executive Summary says '150 users' but Integration section mentions '135 licenses'",
      "recommendation": "Verify exact user count and update consistently"
    },
    {
      "type": "timeline",
      "locations": ["Timeline", "Integration section"],
      "issue": "Timeline shows 4 weeks for SAP integration but Integration section estimates 6 weeks",
      "recommendation": "Align timeline estimates"
    }
  ],
  "terminology_variants": {
    "invoice": ["invoice", "AP document", "payable"],
    "approval": ["approval", "review", "sign-off"]
  }
}
```

---

## Tool Specifications

### Document Management Tools

```python
# Tool: create_section
def create_section(section_id: str, title: str, content: str, metadata: dict) -> dict:
    """
    Create a new section in the solution description
    
    Args:
        section_id: Unique identifier (e.g., "3.2_workflows")
        title: Section heading
        content: Section content in Markdown
        metadata: {
            "status": "draft|complete|needs_review",
            "completeness": 0-100,
            "author_agent": "drafting|technical",
            "last_updated": timestamp,
            "tbc_count": number
        }
    
    Returns:
        {
            "success": bool,
            "section_id": str,
            "version": int
        }
    """

# Tool: update_section
def update_section(section_id: str, updates: dict, reason: str) -> dict:
    """
    Update existing section with new information
    
    Args:
        section_id: Section to update
        updates: {
            "content": str (optional),
            "metadata": dict (optional),
            "append": bool (optional - append vs replace)
        }
        reason: Explanation of why update is needed
    
    Returns:
        {
            "success": bool,
            "old_version": int,
            "new_version": int,
            "changes_summary": str
        }
    """

# Tool: get_section_status
def get_section_status(section_id: str = None) -> dict:
    """
    Get completion status of sections
    
    Args:
        section_id: Specific section (None = all sections)
    
    Returns:
        {
            "section_id": {
                "completeness": 85,
                "status": "near_complete",
                "tbc_count": 3,
                "word_count": 450,
                "last_updated": "2024-01-15T10:30:00Z",
                "qa_passed": false,
                "issues": ["Missing approval thresholds"]
            }
        }
    """

# Tool: trigger_qa_loop
def trigger_qa_loop(section_ids: list, qa_level: str = "full") -> dict:
    """
    Trigger QA validation on specified sections
    
    Args:
        section_ids: List of sections to validate
        qa_level: "quick" | "full" | "technical_only"
    
    Returns:
        {
            "qa_session_id": str,
            "sections_validated": int,
            "overall_score": float,
            "reports": {
                "completeness": {...},
                "technical": {...},
                "consistency": {...}
            },
            "critical_issues": [...],
            "recommendations": [...]
        }
    """
```

### Extraction Tools

```python
# Tool: parse_transcript
def parse_transcript(text: str, format: str = "meeting") -> dict:
    """
    Parse meeting transcript or document
    
    Args:
        text: Raw transcript text
        format: "meeting" | "email" | "document" | "notes"
    
    Returns:
        {
            "participants": [...],
            "key_points": [...],
            "requirements": [...],
            "decisions": [...],
            "action_items": [...],
            "questions_raised": [...],
            "context": {...}
        }
    """

# Tool: extract_entities
def extract_entities(text: str, entity_types: list) -> dict:
    """
    Extract named entities from text
    
    Args:
        text: Text to analyze
        entity_types: ["person", "organization", "system", "date", "money", "number"]
    
    Returns:
        {
            "entities": [
                {
                    "text": "John Smith",
                    "type": "person",
                    "role": "CFO",
                    "confidence": 0.95
                }
            ]
        }
    """

# Tool: categorize_information
def categorize_information(data: dict) -> dict:
    """
    Map extracted information to solution description sections
    
    Args:
        data: Extracted information from parse_transcript
    
    Returns:
        {
            "section_mappings": {
                "executive_summary": {
                    "objectives": [...],
                    "stakeholders": [...]
                },
                "workflows": {
                    "approval_rules": [...],
                    "routing": [...]
                }
            },
            "confidence": float
        }
    """
```

### Technical Validation Tools

```python
# Tool: validate_workflow
def validate_workflow(workflow_definition: dict) -> dict:
    """
    Validate M-Files workflow design
    
    Args:
        workflow_definition: {
            "name": str,
            "states": [...],
            "transitions": [...],
            "permissions": {...}
        }
    
    Returns:
        {
            "valid": bool,
            "issues": [
                {
                    "severity": "error|warning|info",
                    "message": str,
                    "location": str
                }
            ],
            "suggestions": [...]
        }
    """

# Tool: validate_mfiles_config
def validate_mfiles_config(config: dict) -> dict:
    """
    Validate complete M-Files vault configuration
    
    Args:
        config: {
            "object_types": [...],
            "classes": [...],
            "properties": [...],
            "workflows": [...],
            "value_lists": [...]
        }
    
    Returns:
        {
            "valid": bool,
            "errors": [...],
            "warnings": [...],
            "compatibility": {
                "m_files_version": "supported|unsupported",
                "cloud_compatible": bool
            }
        }
    """

# Tool: estimate_effort
def estimate_effort(requirements: dict) -> dict:
    """
    Estimate implementation effort
    
    Args:
        requirements: Solution requirements
    
    Returns:
        {
            "total_hours": int,
            "breakdown": {
                "configuration": int,
                "custom_development": int,
                "integration": int,
                "testing": int,
                "training": int
            },
            "complexity": "low|medium|high",
            "risks": [...]
        }
    """
```

---

## Workflow Process

### Phase 1: Initial Ingestion

```mermaid
graph TD
    A[User provides transcript] --> B[Orchestrator receives input]
    B --> C[Extraction Agent parses transcript]
    C --> D[Categorize information by section]
    D --> E[Technical Agent validates feasibility]
    E --> F[Drafting Agent creates initial draft]
    F --> G[Orchestrator updates document state]
    G --> H{Sufficient info?}
    H -->|No| I[Generate questions for user]
    H -->|Yes| J[Proceed to QA]
```

### Phase 2: Iterative Refinement

```mermaid
graph TD
    A[User provides new information] --> B[Extraction Agent processes]
    B --> C[Orchestrator identifies affected sections]
    C --> D[Technical Agent validates new info]
    D --> E[Drafting Agent updates sections]
    E --> F{QA threshold met?}
    F -->|Yes| G[Trigger QA Loop]
    F -->|No| H[Continue iteration]
    G --> I[QA Agents validate]
    I --> J{Issues found?}
    J -->|Yes| K[Request clarification/correction]
    J -->|No| L[Section approved]
```

### Phase 3: QA Loop

```mermaid
graph TD
    A[QA Loop Triggered] --> B[QA Agent 1: Completeness]
    A --> C[QA Agent 2: Technical]
    A --> D[QA Agent 3: Consistency]
    B --> E{Pass?}
    C --> F{Pass?}
    D --> G{Pass?}
    E -->|No| H[Generate gap report]
    F -->|No| I[Generate technical issues]
    G -->|No| J[Generate consistency report]
    E -->|Yes| K[Combine Reports]
    F -->|Yes| K
    G -->|Yes| K
    H --> K
    I --> K
    J --> K
    K --> L[Overall QA Score]
    L --> M{Score > 85%?}
    M -->|Yes| N[Section Approved]
    M -->|No| O[Return to refinement]
```

---

## Implementation Approaches

### Option 1: Single LLM with Tool Use (Claude/GPT-4)

**Architecture**: One LLM playing all agent roles with tool access

```python
# Pseudo-code
orchestrator_prompt = """
You are the Orchestrator Agent. You have access to these tools:
- create_section, update_section, get_section_status
- parse_transcript, extract_entities
- validate_workflow, validate_mfiles_config
- trigger_qa_loop

Based on user input, decide which tools to use and in what order.
"""

# User provides transcript
response = llm.complete(
    system=orchestrator_prompt,
    messages=[{"role": "user", "content": transcript}],
    tools=[create_section, parse_transcript, etc.]
)

# LLM decides to use tools
# 1. parse_transcript(transcript)
# 2. extract_entities(transcript)
# 3. create_section("executive_summary", ...)
# 4. trigger_qa_loop(["executive_summary"])
```

**Pros**: Simpler implementation, single context
**Cons**: One model doing everything, potentially less specialized

### Option 2: Multiple LLM Instances (Specialized Agents)

**Architecture**: Separate LLM instances for each agent role

```python
# Each agent is a separate LLM instance with specialized prompts

extraction_agent = LLM(system_prompt=extraction_prompt, tools=[parse_transcript, extract_entities])
drafting_agent = LLM(system_prompt=drafting_prompt, tools=[write_section, create_table])
technical_agent = LLM(system_prompt=technical_prompt, tools=[validate_workflow, validate_mfiles_config])
qa_agent_1 = LLM(system_prompt=completeness_qa_prompt, tools=[check_section_completeness])
qa_agent_2 = LLM(system_prompt=technical_qa_prompt, tools=[validate_mfiles_config])
qa_agent_3 = LLM(system_prompt=consistency_qa_prompt, tools=[check_cross_references])

# Orchestrator coordinates
orchestrator.route_to(extraction_agent, transcript)
extracted_data = extraction_agent.process()

orchestrator.route_to(drafting_agent, extracted_data)
draft = drafting_agent.process()

orchestrator.route_to([qa_agent_1, qa_agent_2, qa_agent_3], draft)
qa_results = parallel_process(qa_agents)
```

**Pros**: Specialized expertise per agent, parallel QA processing
**Cons**: More complex coordination, higher token costs

### Option 3: Hybrid (Recommended for Production)

**Architecture**: Main agent for orchestration + specialized sub-agents for QA

```python
# Main agent handles extraction, drafting, technical validation
main_agent = LLM(
    system_prompt=combined_prompt,
    tools=all_tools,
    temperature=0.3
)

# Separate QA agents for quality control
qa_agents = {
    "completeness": LLM(system_prompt=completeness_qa, tools=[check_completeness]),
    "technical": LLM(system_prompt=technical_qa, tools=[validate_technical]),
    "consistency": LLM(system_prompt=consistency_qa, tools=[check_consistency])
}

# Workflow
def process_transcript(transcript):
    # Main agent processes and drafts
    result = main_agent.process(transcript)
    
    # When section reaches threshold, trigger QA
    if result.completeness > 70:
        qa_results = run_qa_loop(result.sections, qa_agents)
        
        if qa_results.overall_score < 85:
            # Main agent addresses QA issues
            result = main_agent.refine(result, qa_results.issues)
        
    return result
```

**Pros**: Balance of simplicity and specialization, parallel QA
**Cons**: Medium complexity

---

## Quality Gates

### Gate 1: Minimum Viable Draft
**Criteria**:
- All 15 sections have at least 50 words
- Executive summary complete
- At least one workflow defined
- Timeline estimated
- [TBC] tags used for unknowns

**Action**: Proceed to user review

### Gate 2: Technical Validation
**Criteria**:
- M-Files configurations validated
- Workflows have complete state transitions
- Integrations are feasible
- No critical technical issues

**Action**: Proceed to consistency check

### Gate 3: Consistency Check
**Criteria**:
- No contradictions between sections
- Cross-references valid
- Terminology consistent
- Timeline adds up

**Action**: Proceed to completeness check

### Gate 4: Completeness Check
**Criteria**:
- < 5 [TBC] tags remaining
- All mandatory fields populated
- All sections > 80% complete
- QA score > 85%

**Action**: Mark as "Ready for Stakeholder Review"

### Gate 5: Final Review
**Criteria**:
- User has reviewed and approved
- All questions answered
- Zero [TBC] tags
- QA score > 95%

**Action**: Mark as "Final"

---

## Monitoring & Metrics

### Real-time Dashboard

```json
{
  "overall_status": {
    "completeness": 73,
    "qa_score": 81,
    "sections_complete": 9,
    "sections_total": 15,
    "tbc_count": 12,
    "critical_issues": 2,
    "iterations": 4
  },
  "section_breakdown": {
    "executive_summary": {
      "completeness": 95,
      "qa_passed": true,
      "issues": 0
    },
    "workflows": {
      "completeness": 80,
      "qa_passed": false,
      "issues": 2
    }
    // ... etc
  },
  "agent_activity": {
    "extraction_agent": {"runs": 4, "avg_time": 2.3},
    "drafting_agent": {"runs": 8, "avg_time": 5.1},
    "technical_agent": {"runs": 6, "avg_time": 3.7},
    "qa_agents": {"runs": 3, "avg_time": 4.2}
  },
  "estimated_completion": "2 more iterations (1-2 days)"
}
```

### Quality Metrics

- **Completeness Score**: % of sections with adequate content
- **Technical Validity**: % of configurations that pass validation
- **Consistency Score**: % of cross-references that match
- **TBC Density**: [TBC] tags per 1000 words
- **Iteration Velocity**: Sections completed per iteration
- **QA Pass Rate**: % of sections passing QA on first attempt

---

## Example Agent Interaction

```
USER: [Uploads meeting transcript]

ORCHESTRATOR: Routing to Extraction Agent...

EXTRACTION AGENT: 
- Parsed transcript
- Found: 3 stakeholders, 2 systems, 8 requirements
- Categorized into 7 sections
- Identified 12 gaps
Tools used: parse_transcript(), extract_entities(), categorize_information()

ORCHESTRATOR: Routing to Technical Agent...

TECHNICAL AGENT:
- Validated SAP integration is feasible
- Recommended M-Files SAP Connector
- Flagged: OCR vendor needs selection
- Estimated: 12 weeks implementation
Tools used: validate_integration(), estimate_effort()

ORCHESTRATOR: Routing to Drafting Agent...

DRAFTING AGENT:
- Created Executive Summary (95% complete)
- Created Workflows section (60% complete) - missing approval thresholds
- Created Integration section (40% complete) - missing technical specs
- Used 15 [TBC] tags for unknowns
Tools used: write_section(), create_table()

ORCHESTRATOR: Document at 35% overall. Triggering QA on Executive Summary...

QA AGENT 1 (Completeness): ✅ Executive Summary passes (95%)
QA AGENT 2 (Technical): ⚠️ Missing SAP version
QA AGENT 3 (Consistency): ✅ No issues found

ORCHESTRATOR → USER:
"I've created an initial solution description (35% complete). The Executive Summary looks good but I need more information about workflows and SAP integration.

Priority questions:
1. What is your SAP version?
2. What are the approval thresholds for invoices?
3. Do you need OCR for invoice capture?

Here's what I've drafted so far: [shows document]"

USER: [Provides answers]

ORCHESTRATOR: Processing new information...
[Cycle repeats with updates and refinement]
```

---

## Configuration File

```yaml
# agent_config.yaml

orchestrator:
  model: "claude-sonnet-4"
  temperature: 0.3
  max_iterations: 10
  qa_trigger_threshold: 0.70  # Trigger QA when section is 70% complete
  
agents:
  extraction:
    model: "claude-sonnet-4"
    temperature: 0.2
    tools:
      - parse_transcript
      - extract_entities
      - categorize_information
      
  drafting:
    model: "claude-sonnet-4"
    temperature: 0.4
    tools:
      - write_section
      - create_table
      - generate_diagram
      
  technical:
    model: "claude-sonnet-4"
    temperature: 0.1
    tools:
      - validate_workflow
      - validate_mfiles_config
      - estimate_effort
      
  qa:
    completeness:
      model: "claude-sonnet-4"
      temperature: 0.1
      pass_threshold: 85
      
    technical:
      model: "claude-sonnet-4"
      temperature: 0.1
      pass_threshold: 90
      
    consistency:
      model: "claude-sonnet-4"
      temperature: 0.1
      pass_threshold: 95

quality_gates:
  gate_1_mvd:
    min_section_words: 50
    required_sections: ["executive_summary", "workflows"]
    
  gate_2_technical:
    min_technical_validity: 85
    max_critical_issues: 0
    
  gate_3_consistency:
    min_consistency_score: 90
    max_contradictions: 2
    
  gate_4_completeness:
    max_tbc_tags: 5
    min_section_completeness: 80
    min_qa_score: 85
    
  gate_5_final:
    max_tbc_tags: 0
    min_section_completeness: 95
    min_qa_score: 95

monitoring:
  dashboard_refresh: 30  # seconds
  save_interval: 60  # seconds
  auto_backup: true
```

---

## Next Steps for Implementation

1. **Choose Architecture**: Decide on Option 1, 2, or 3 based on your needs
2. **Implement Tools**: Build the tool functions (document management, validation, etc.)
3. **Create Agent Prompts**: Use the detailed agent definitions above
4. **Set Up QA Loop**: Implement the 3-agent QA validation
5. **Build Orchestrator**: Create workflow coordination logic
6. **Add Monitoring**: Implement status tracking and metrics
7. **Test & Iterate**: Run through sample transcripts and refine

Would you like me to implement a specific architecture option with working code?
