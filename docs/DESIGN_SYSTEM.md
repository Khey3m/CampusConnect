# Design system and UI specification

**Direction:** university-inspired, modern Material 3, English, light/dark/system. Not official CMU branding. Use original app icon and permitted campus photographs; avoid university seals or protected artwork until authorized.

## 1. Design tokens

| Token | Light | Dark |
|---|---|---|
| Primary | #006B3C | #A6D7B5 |
| On primary | #FFFFFF | #00391E |
| Deep secondary | #00472A | #B6CCBE |
| Accent | #F2C94C | #F2C94C |
| Surface/background | #F7F9F8 | #121714 |
| Card | #FFFFFF | #202922 |
| On surface | #18271D | #E6EFE8 |
| Muted text | #627166 | #AAB9AE |
| Secondary container | #DFEEE3 | #2C4433 |
| Error | #B3261E | #FFB4AB |

Use gold as a controlled accent, not low-contrast text on white. Test all text/background pairs and interactive states; tokens are proposed, accessibility not yet verified. Material semantic roles should be mapped to equivalent web CSS variables.

Typography: Roboto/system sans, user font scaling. Suggested Android styles: headline 24sp, title 20sp, section 16sp medium, body 14–16sp, label 12–14sp. Standard 16dp screen padding; 4dp increments (4/8/12/16/24/32), 12–16dp cards, 48dp minimum touch targets. Web uses equivalent rem scales and visible keyboard focus. Material Symbols or licensed equivalent icons; icon-only actions need accessible labels.

## 2. Navigation and structure

```mermaid
flowchart TD
  A[Launch] --> H[Home]
  H --> MAP[Map + directory]
  H --> LF[Lost and Found]
  H --> ANN[Announcements]
  H --> P[Profile]
  H --> N[Notifications]
  LF --> CL[Claim detail]
  CL --> CHAT[Chat]
  P --> AUTH[Sign in / verify / settings]
  P --> ORG[Organizations]
```

Bottom tabs: Home, Map, Lost & Found, Announcements, Profile. Home is available to guests; community tabs present a contextual sign-in/verification prompt, without blocking public browsing. Preserve back stack, selected tab and search state. Deep links check authorization and handle missing/removed records.

## 3. Mobile screen inventory

| Module | Screens and primary actions |
|---|---|
| Launch | Splash; optional first-run welcome; continue as guest/sign in |
| Auth | Login (Google/email), registration, reset, email confirmation |
| Verification | Method selection, manual submission, pending/rejected/result, resubmit |
| Home | Campus search, directory/map quick link, item and messages shortcuts, latest announcements |
| Directory | Building list/detail, classroom detail, office list/detail; filter/search, open map |
| Map | Full-screen map, category filter, search, locate me, selected building bottom sheet, list fallback |
| Lost and found | Feed with Lost/Found tabs, filter sheet, detail, create/edit, preview, my posts/status |
| Claims | Submit evidence, received and my claims, details, accept/reject, return confirmation |
| Messaging | Conversation list, chat, report specific message, closed state |
| Announcements | Public feed, category/priority filters, detail |
| Organizations | List/detail, apply, application status, officer editor/publish |
| Notifications | Inbox, unread filter, mark read, deep link |
| Profile | My profile, edit, verification badge, private account info |
| Settings | Theme, notifications, privacy, terms, about/disclaimer, deletion |
| Moderation | Report form, reason, confirmation |

### Home layout

1. Compact top app bar: CampusConnect + notification action for signed-in users.
2. Search bar: buildings, rooms, offices and other authorized results.
3. Campus map entry card with a concise CTA.
4. Quick links for directory, lost and found, messages.
5. Recent announcements.
6. Bottom navigation. Do not add filler badges or repetitive content.

### Detail and form patterns

- Listing card: type/status, photo if present, title, category, approximate location/date; show identity only when needed.
- Item form: lost/found toggle, title, category, description, incident date, campus location, optional photo, clearly marked private evidence.
- Claim detail: current status, owner response, private evidence, chat link and eligible actions. Confirm destructive/ownership transitions.
- Chat: participant header, message timestamps, composer, report action; no attachments in MVP.
- Announcement card: issuer, title, category, publication date, optional thumbnail; clear distinction between independent platform and organization posts.

## 4. Admin web dashboard

Responsive sidebar/topbar, primarily desktop. Overview has review queue counts, recent activity and actionable links; use real data or clearly labeled demo fixtures.

| Screen | Main components |
|---|---|
| Sign in | Credential inputs, access-denied state, logout |
| Dashboard | Aggregate counts, pending queues, recent activity |
| Users | Search/paginated table, status, restricted detail, suspend/reactivate |
| Verification | Pending queue; restricted evidence review; approve/reject rationale |
| Directory | Building/rooms/offices/facilities table, form, coordinate validation, preview, publish/archive |
| Lost and found | Moderation list, sanitized preview, status, approve/reject/remove |
| Claims | Case-bound disputes only; decision and reason |
| Organizations | Applications, membership editor, revoke/assign |
| Announcements | Draft editor, preview, publish/archive |
| Reports | Case queue, specific evidence, action, disposition |
| Audit | Filterable read-only event records with IDs/time/actor |
| Settings | Feature flags/allowed domains, theme; protected settings actions |

All tables should support keyboard navigation, clear column headings, loading/error/empty states and safe confirmation dialogs. Avoid unconditional full-record downloads.

## 5. Common components and states

Buttons: primary, outlined, text, destructive; disabled while mutation pending. Inputs: persistent labels, helper/error text, required indicator; don't rely on placeholder alone. Status chip text + accessible icon, not color alone:
- Pending: amber; verified/published/resolved: green; rejected/suspended: red; draft/archived: neutral; in progress: blue.
- Empty: explain why and one useful action.
- Offline: indicate cached data and disable unsafe operations.
- Quota/error: short explanation and retry where safe.
- Permission denied: preserve map navigation and list view.
- Loading: skeleton or progress, no fake content.

## 6. Accessibility and design acceptance

- [ ] Verify text contrast, focus visibility and screen-reader labels.
- [ ] Test large text, landscape and small screens; no clipped headings.
- [ ] Ensure map controls work independently of GPS and provide list alternatives.
- [ ] Test public, unverified, verified, restricted and admin states.
- [ ] Verify light/dark/system changes persist and follow OS preference.
- [ ] Ensure image alt descriptions, non-color status cues and error recovery.
- [ ] Use synthetic screen data until campus records are verified.
