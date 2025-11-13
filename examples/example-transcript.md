# Example Meeting Transcript - Acme Corp Invoice Management

**Date:** November 13, 2025
**Attendees:**
- John Smith (CFO)
- Sarah Johnson (IT Director)
- Mike Davis (AP Manager)
- Lisa Chen (M-Files Consultant)

---

## Meeting Notes

**Lisa Chen:** Thank you all for joining today. Let's discuss your invoice management project for M-Files. John, can you start by describing the main objectives?

**John Smith:** Absolutely. We're looking to automate our invoice approval process. Currently, everything is done via email and shared drives, which is inefficient and error-prone. We process about 2,500 invoices per month, and we need better visibility and control.

**Sarah Johnson:** From IT's perspective, we need this to integrate with our SAP S/4HANA system. We're on the 2022 version. The integration needs to be bidirectional - M-Files should pull vendor data from SAP, and post approved invoices back to SAP for payment processing.

**Mike Davis:** For the approval workflow, we need different thresholds:
- Under $5,000: Manager approval
- $5,000 to $25,000: Director approval
- $25,000 to $100,000: VP approval
- Over $100,000: CFO approval

We also need 3-way matching for purchase order invoices - matching the invoice against the PO and goods receipt.

**Lisa Chen:** Got it. What about invoice capture? Are invoices currently received as PDFs via email?

**Mike Davis:** Yes, mostly email, but we also have some paper invoices that get scanned. We'd like to use OCR to automatically extract invoice data. We've been looking at ABBYY FlexiCapture.

**Sarah Johnson:** We have about 150 users who will need access to M-Files - that includes the AP team, managers across all departments, and executives who approve high-value invoices.

**John Smith:** For authentication, we want to use Azure AD single sign-on. Everyone already has Microsoft 365 accounts, so that makes sense.

**Lisa Chen:** What's your target timeline?

**John Smith:** We'd like to go live by end of Q2 2025, so about 6 months from now. Budget is approximately $150,000 for software, implementation, and training.

**Sarah Johnson:** One concern - we have compliance requirements for SOX. We need complete audit trails showing who approved what and when. And we need to retain invoices for 7 years.

**Mike Davis:** Also, we need to migrate about 50,000 historical invoices from our current SharePoint system. These need to come over with all their metadata - vendor name, invoice number, amount, dates, etc.

**Lisa Chen:** Understood. For the user interface, will users primarily access M-Files via the desktop client, web, or both?

**Sarah Johnson:** Mostly web for the approvers - they're always on the go. The AP team will use the desktop client for day-to-day processing. We also want mobile access for executives to approve invoices from their phones.

**John Smith:** One more thing - we need reporting capabilities. Monthly metrics on invoice volume, average approval time, invoices pending approval, etc. Can M-Files handle that or do we export to Power BI?

**Lisa Chen:** M-Files has built-in reporting, but we can also integrate with Power BI if you prefer. Let me summarize what I've captured and we'll create a comprehensive solution description document for your review.

---

## Action Items

1. Lisa to create M-Files solution description document
2. Sarah to provide SAP connection details (credentials, endpoints)
3. Mike to send sample invoices for ABBYY configuration
4. John to review budget breakdown by phase
5. Schedule follow-up meeting for next week

---

## Key Decisions Made

- Use M-Files for invoice management
- Integrate with SAP S/4HANA bidirectionally
- Use ABBYY FlexiCapture for OCR
- Use Azure AD for authentication
- Target go-live: Q2 2025
- Budget: $150K
- Migrate 50,000 historical invoices
