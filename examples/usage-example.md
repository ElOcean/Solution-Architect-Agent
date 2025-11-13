# M-Files Solution Architect Agent - Usage Example

This document demonstrates how to use the M-Files Solution Architect Agent with Claude Desktop.

## Prerequisites

1. M-Files Solution Architect Agent installed and built
2. Claude Desktop configured with MCP server
3. Example transcript ready

## Step-by-Step Usage

### Step 1: Start Claude Desktop

Open Claude Desktop. The MCP server will start automatically if configured correctly.

### Step 2: Initiate Conversation

```
You: I have a meeting transcript about an M-Files invoice management project.
Can you help me create a solution description?

Claude: Absolutely! I have access to the M-Files Solution Architect Agent tools.
Please share the meeting transcript and I'll analyze it to create a comprehensive
solution description.
```

### Step 3: Provide Transcript

Copy and paste your meeting transcript, or use the example from `examples/example-transcript.md`.

```
You: [Paste the example-transcript.md content]

Claude: Let me analyze this transcript...

[Claude will use these tools automatically:]
1. create_solution("Acme Corp Invoice Management")
2. parse_transcript(solution_id, transcript_text, "meeting")
3. extract_entities(transcript_text, all_entity_types)
4. categorize_information(solution_id, extracted_data)
5. create_section for multiple sections
6. get_section_status(solution_id)

[Then Claude will respond with:]

✓ Created solution: "Acme Corp Invoice Management"
✓ Extracted:
  - 4 stakeholders (John Smith - CFO, Sarah Johnson - IT Director, etc.)
  - 3 systems (SAP S/4HANA 2022, ABBYY FlexiCapture, Azure AD)
  - 12 requirements
  - Timeline: Q2 2025 go-live
  - Budget: $150,000
  - User count: 150 users

Creating initial solution description...

## Current Status: 45% Complete

✅ **Executive Summary** (95% complete)
✅ **Current State Analysis** (88% complete)
⚠️ **Workflows** (75% complete)
⚠️ **System Integrations** (70% complete)
⚠️ **Migration Strategy** (65% complete)

## Executive Summary Preview:

Acme Corp is implementing M-Files to automate invoice approval processes
for 150 users processing 2,500 invoices per month. The solution will
integrate with SAP S/4HANA 2022 for bidirectional data exchange and use
ABBYY FlexiCapture for OCR-based invoice capture.

**Key Objectives:**
- Automate invoice approval workflow with 4-tier approval thresholds
- 3-way matching for purchase order invoices
- Full SAP integration (vendor data in, approved invoices out)
- SOX compliance with complete audit trails
- 7-year retention policy

**Timeline:** Go-live Q2 2025 (6 months)
**Budget:** $150,000
**Users:** 150 (AP team, managers, executives)

[Full content continues...]

## Critical Questions

I still need information about:

1. **SAP Integration Details** (Priority: High)
   - SAP connection endpoints and credentials
   - SAP posting frequency (real-time vs batch)
   - Error handling and retry logic for failed postings

2. **ABBYY Configuration** (Priority: High)
   - ABBYY license type (concurrent vs named users)
   - Invoice templates to be configured
   - Expected OCR accuracy requirements

3. **Data Migration** (Priority: Medium)
   - SharePoint site structure and metadata mapping
   - Migration approach (big bang vs phased)
   - Data cleansing requirements

4. **Compliance Requirements** (Priority: Medium)
   - Specific SOX controls needed
   - Audit report requirements
   - User access restrictions

Would you like to provide answers to these questions?
```

### Step 4: Provide Additional Information

```
You: For SAP integration, we want real-time posting for invoices over $25K
and batch posting (nightly) for smaller invoices. For errors, retry 3 times
with exponential backoff, then escalate to IT. We need 5 concurrent ABBYY
licenses. Migration should be phased - start with invoices from last 2 years,
then backfill older records.

Claude: Thank you! Let me update the solution description...

[Claude uses:]
1. update_section(solution_id, "4.1_system_integrations", updated_content, "Added SAP integration details")
2. update_section(solution_id, "8_migration", updated_content, "Added phased migration approach")
3. update_section(solution_id, "10_technical_specs", updated_content, "Added ABBYY license info")
4. get_section_status(solution_id)

✓ Updated: System Integrations section (now 85%)
✓ Updated: Migration Strategy (now 80%)
✓ Updated: Technical Specifications (now 75%)

System Integrations section reached 85% completeness. Running QA validation...

[Claude uses: trigger_qa_loop(solution_id, ["4.1_system_integrations"], "full")]

QA Results for System Integrations:

**Completeness Check** (QA Agent 1)
✅ Score: 88%
✅ Word count: 425 (target: 150)
✅ All required elements present
⚠️ 2 [TBC] tags remaining (SAP connection details, credentials)

**Technical Validation** (QA Agent 2)
✅ Score: 92%
✅ Integration method is M-Files SAP Connector (supported)
✅ Error handling defined
⚠️ Recommendation: Consider SAP iDoc vs RFC for posting method

**Consistency Check** (QA Agent 3)
✅ Score: 95%
✅ SAP version consistent across all sections

Overall QA Score: 92% ✅ PASSED

## Updated Status: 68% Complete

8 sections complete, 5 in progress, 2 not started
```

### Step 5: Run Full QA Check

```
You: Can you run a complete QA check on all sections?

Claude: Running comprehensive QA validation across all sections...

[Claude uses: trigger_qa_loop(solution_id, [], "full")]

QA Report (Session: qa-7f8a9b2c)

**Completeness Check** (QA Agent 1)
- Overall Completeness: 68%
- Total [TBC] Tags: 8
- Sections Complete: 8/15
- Critical Gaps:
  * Exact go-live date not specified (Q2 2025 is range)
  * User training plan details missing
  * SOX control specifications needed

**Technical Validation** (QA Agent 2)
- Technical Validity: 85%
- Issues Found: 2
  1. [Medium] Migration section doesn't specify data validation approach
  2. [Low] Consider specifying M-Files Cloud vs on-premises deployment
- Best Practices:
  * Define invoice rejection workflow
  * Add "On Hold" state for invoices pending vendor clarification
- Risks:
  * 50,000 document migration requires performance testing
  * 3-way matching complexity may need custom VAF development

**Consistency Check** (QA Agent 3)
- Consistency Score: 90%
- Inconsistencies: 1
  * Timeline section shows 24 weeks, Executive Summary shows 6 months (~26 weeks)
- Terminology: All consistent

**Overall QA Score: 81%**

**Recommendations:**
1. Reduce [TBC] tags from 8 to < 5
2. Specify exact go-live date
3. Add migration data validation approach
4. Align timeline estimates (24 vs 26 weeks)
5. Define invoice rejection and on-hold workflows
6. Complete training and SOX sections

Status: ⚠️ NEEDS IMPROVEMENT (Target: 85%+ to pass Gate 4)
```

### Step 6: Address QA Issues

```
You: The exact go-live date is June 15, 2025. For migration validation,
we'll do sampling - validate 10% of migrated records for accuracy. Timeline
is 24 weeks (6 months was an approximation). For rejection, invoices should
go back to AP team for correction.

Claude: Perfect! Updating sections to address QA issues...

[Updates multiple sections]

✓ Updated: Executive Summary (timeline corrected)
✓ Updated: Migration Strategy (added validation approach)
✓ Updated: Workflows (added rejection path)
✓ Updated: Timeline (exact go-live date: June 15, 2025)

[TBC] count reduced: 8 → 3
Overall completeness: 68% → 82%

Re-running QA...

New QA Score: 89% ✅ PASSED Gate 4 (Completeness Gate)

Remaining [TBC] items:
1. SAP connection credentials (security sensitive - mark as [TBC - To be provided securely])
2. ABBYY FlexiCapture version
3. Azure AD tenant ID

## Status: 82% Complete - Ready for Internal Review
```

### Step 7: Export Solution Description

```
You: Can you show me the complete solution description?

Claude: I'll compile the complete solution description for you...

[Claude reads the full document from the resource]

Here's the complete M-Files Solution Description for Acme Corp Invoice Management:

[Shows full 15-section document with all completed content]

This document is 82% complete and has passed QA Gate 4.
It's ready for internal stakeholder review.

Would you like me to:
1. Export to a specific format (Word, PDF, Markdown)
2. Make any final adjustments
3. Generate a summary presentation
```

## Tips for Best Results

1. **Be Specific in Transcripts**: Include concrete details like dates, numbers, system names
2. **Answer Questions Promptly**: The agent will ask targeted questions - specific answers accelerate progress
3. **Review Incrementally**: Check sections as they're completed rather than waiting for 100%
4. **Use [TBC] Tags**: The agent marks unknowns - these help track what's still needed
5. **Run QA Early**: Don't wait until the end - QA at 70% helps catch issues early

## Common Commands

- "Create a solution description from this transcript"
- "Update the workflows section with these details"
- "Run a QA check on all sections"
- "What information is still missing?"
- "Show me the current status"
- "What are the critical gaps?"

## Output Files

After using the agent, find generated files in:

```
data/solutions/{solution-id}/
├── document.json          # Main document state
├── sections/
│   ├── 1_executive_summary.md
│   ├── 3.2_workflows.md
│   └── [other sections].md
├── qa_reports/
│   └── {qa-session-id}.json
└── extractions/
    └── {extraction-id}.json
```

## Next Steps

1. Review generated solution description
2. Fill remaining [TBC] items
3. Share with stakeholders for feedback
4. Use as basis for M-Files implementation
