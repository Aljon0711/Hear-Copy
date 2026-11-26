# Hear UI prototypes

Each variant is an isolated, mock-data-only Vite page. No prototype is wired
into the production router or app styles.

## Variant A — Original Hear. direction

Start the standalone prototype server with
`npx vite --config src/prototypes/vite.config.ts`, then open
`http://127.0.0.1:5173/variant-a/`.

Variant A follows the production Hear. homepage structure and color palette. Its
**Get started** action opens organization-registration and invite-activation
preview forms; submitted details are not saved. **Sign in** opens an
email-and-password screen and routes valid prototype credentials to their
role-aware workspace; authentication is not connected to a real service.
**Track a case** opens a mock public case lookup; the forgot-password dialog
and case lookup do not connect to a real service.
The homepage also includes an **About Us** section. The workspace includes
interactive navigation, search, report and case dialogs, tabs, pagination, and
toast feedback.

The Employee workspace has its own responsive dashboard, report form, case
tracker, notices, and settings views. Switch demo employees from the profile
control in the header to preview the sample Notice to Explain; all employee
records, form submissions, and explanations stay in prototype state and are not
sent to a server. Sample notices include NTE and NOD document previews with
print styling, response-deadline indicators, and mobile case
workspace tabs. Explanation evidence and signature attachments are demo-only;
case codes outside the current employee's access show a restricted-access
message instead of case details.

The HR workspace includes report review filters and pagination, case conflict
guardrails, report filing and tracking, organization and member management,
auto-numbered approver accounts, analytics with CSV export, settings, and
reference pages. Case workspaces demonstrate NTE/NOD drafting, approval and
handoff states, resolution summaries, and separate reporter and group chats.
HR and Employee screens share the same blue workspace background, header,
sidebar navigation, typography, and card styling.
All HR records and actions are mock data held in prototype state; no real
accounts, reports, notifications, approvals, or messages are created.

The System Admin workspace uses the same shell and supports account search,
filters, sorting, pagination, editing, confirmed activation changes, HR and
employee invitations, reference-data management, analytics CSV export, audit
logs, and profile/security/preferences/eSignature previews. Changes are mock
data held in prototype state and are not persisted to a backend.

The Approver workspace shares the same shell and includes a protected approval
queue, conflict-of-interest decision guardrails, report tracking and filing,
HR notice review, rejection remarks, signature-confirmed approvals, evidence
previews, notifications, and profile/security/preferences/eSignature settings.
Its records and actions are mock data held in prototype state.

## Variant B — Deep Blue

Reserved for the higher-contrast blue direction. It is intentionally not
implemented yet.

## Variant C — Blue + Warm

Reserved for the blue and warm-neutral direction. It is intentionally not
implemented yet.
