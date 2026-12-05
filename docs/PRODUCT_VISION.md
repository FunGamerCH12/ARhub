# Orbit — Product Vision and Decisions

This document records the product direction agreed for Orbit. It is a decision reference, not a statement that every planned capability already exists.

## 1. What Orbit is

Orbit is a local-first personal second brain and practical assistant. Its purpose is to help a person capture, organize, connect, retrieve and act on information from their own life.

The long-term value is not a large number of disconnected features. It is the ability to turn scattered personal information into useful, trustworthy context.

Orbit should be useful as a normal organization app even if every AI capability is disabled or unavailable.

## 2. What Orbit is not

- Not a general-purpose chatbot.
- Not a search engine or web-answering assistant.
- Not an AI that invents user preferences, events or personal history.
- Not a cloud service that requires an account.
- Not an app that silently uploads or synchronizes personal data.
- Not a product that makes users manage complex internal systems to use everyday features.

## 3. Core product principles

### Local-first ownership

The device is the primary source of truth. The user owns their records and must be able to inspect, correct, export and delete them.

### Evidence before intelligence

An assistant is only useful when it can show why it believes something. Any future AI response about the user's life must be based on retrieved Orbit records. It must distinguish:

- Recorded data: directly present in a stored record.
- User-confirmed data: explicitly confirmed by the user.
- Inference: a conclusion derived from records, clearly labeled as such.
- Unknown or conflicting data: information that cannot be established reliably.

### Deterministic actions

Calculations, dates, reminders, finance arithmetic, validation and state-changing operations must be handled by deterministic code. A language model may interpret intent, but it must not be the authority for exact values or actions.

### Optional intelligence

The base APK must not require a model download. Local AI is optional, installed separately, and activated only when a request benefits from it. Users can disable it.

### Low-friction experience

The interface should make capture and retrieval quick. Do not turn every concept into a separate dashboard, menu or settings screen. Show advanced complexity only when needed.

## 4. AI behavior and boundaries

The intended future assistant uses a hybrid architecture:

1. Retrieval searches Orbit records and returns evidence.
2. Deterministic logic handles exact calculations and actions.
3. A local language model interprets natural language and synthesizes retrieved context when needed.
4. A response validator checks that factual claims are supported by the retrieved evidence.

The model should be smart enough to know its limits. If no relevant record exists, it should say that Orbit does not have enough information. It must not fill gaps with plausible-sounding guesses.

The model is not allowed to answer general questions using outside knowledge as though that knowledge came from the user's Orbit data. General-purpose chatbot, web search and image generation are outside the Orbit assistant's defined scope.

The assistant may adapt to a user's communication preferences, but must not pretend to have human feelings, manipulate the user, or encourage emotional dependence.

## 5. Privacy and backup

- No mandatory account.
- No hosted backend requirement.
- No paid AI API requirement.
- Local records remain primary.
- Cloud backup is optional and user-controlled.
- Google Drive, if implemented, is a backup destination owned by the user, not a live database.
- Encrypt data before upload.
- Use minimal OAuth scopes.
- Make connect, disconnect, backup, restore and deletion behavior explicit.
- Define retention and key recovery before enabling encrypted cloud backup.
- Never silently upload user records.

A plain JSON backup contains readable personal data and must be treated as sensitive. A checksum detects accidental changes; it does not encrypt data.

## 6. Budget and sustainability

The cash budget for the Orbit 1.0 foundation is Rp0. Use open-source tooling, existing GitHub Actions allowances and free resources where practical.

Do not hide the real costs: developer time, internet quota, electricity, storage, device resources and free-tier limits still exist.

Future paid infrastructure or services require a separate funding decision and explicit approval. Do not introduce a paid dependency merely because it makes implementation easier.

## 7. UX direction

- Mobile-first, designed around a phone.
- Calm, clear and focused rather than crowded.
- Strong visual hierarchy and consistent interaction patterns.
- Fast capture and reliable search are more important than decorative dashboards.
- Keep everyday workflows short.
- Use plain, understandable Indonesian UI copy by default.
- Avoid redundant menus and feature duplication.
- Show clear save, failure, sync and restore states. Never report success before the underlying operation succeeds.

## 8. Long-term capability map

The intended progression is:

1. Reliable storage and backup foundation.
2. Portable canonical records with stable IDs and safe migrations.
3. Cross-feature search and relationships.
4. Context retrieval and evidence traceability.
5. Optional local AI for language understanding and synthesis.
6. Carefully scoped personal assistant workflows.

Do not describe future capabilities as shipped until they are implemented and tested. See `ROADMAP.md` for current status.
