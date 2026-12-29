# ROSE-ES → CELS proposal, contract v1

ROSE owns stable lexical identity, lemma, corpus rank and provenance, variant/forms and lexical ambiguity; CELS owns teaching order, curated prompts, translations, scoring, learner privacy, review schedules and assessment. No network requirement, no learner profile data in ROSE and no CELS duplicate canonical lexicon.

ROSE exports the pinned TSV plus read-only lexicon.mjs and morphology.mjs. Browser-safe modules use a caller-provided TSV string (load once from a trusted, packaged snapshot; do not fetch on every card). For adoption, publish an immutable snapshot revision and SHA-256; verify before import. This DEV snapshot is not yet approved. CELS should project a compact offline bundle and keep its existing English RV IDs unchanged. Never join on rank or bare lemma.

## Contract payloads
* Snapshot: schema rose-es/1, language es, revision 0.1.0 (proposed), source corpus/tag/split/blob/license, records. TSV fields id, rank, stage, lemma, count, upos. rank = measured AnCora test rank; stage = acquisition ceiling in this proposal; CELS may define a separate teaching sequence keyed by ID; no claim of CEFR equivalence.
* Lexical lesson: lesson(rows, ceiling) returns exactly ceiling cumulative lemma records for allowed U1,2,4,8,16,32,64,128,256,512. POS senses are not independent vocabulary words.
* Morphology: forms(row) returns records {lemma_id, form_id, surface, mood, tense, person, number, dialect, status}. Empty means unsupported, not an incorrect answer. analyse(surface,rows) returns all exact matching sample forms, never chooses context silently. Counts remain on lemma records only.
* CELS card proposal: {language, snapshot_revision, canonical_id, sense_id?, mode, target_form_id?, prompt, accepted[], provenance, review_status}. Modes recognition/retrieval/conjugation; stable card key (language,canonical_id,mode,target_form_id or lemma,sense_id or default). English glosses are CELS editorial content, not measured translations. One prompt can have multiple valid accepted answers, explicitly curated. Sample only: ES-L0001 el (definite article; e.g. el libro); ES-L0002 de (of/from); ES-L0003 que (that/relative connector); ES-L0004 en (in/on); ES-L0005 a (to); ES-L0006 y (and); ES-L0007 él (he/him, subject or prepositional form; context); ES-L0008 uno (one/indefinite pronoun); all provisional. No 512-word translation set is claimed.
* Review event: {canonical_id,language,snapshot_revision,mode,target_form_id?,outcome,day,consent,previous_version}. Date is learner-local ISO date. CELS validates identity and form relation before save. Scores independent/assisted/failed; skipped/access barrier unassessed. Exact NFC case-insensitive matches count as independent if no hints; optional acute-vowel relaxation counts only as assisted, preserving ñ/ü and never equating el/él as identities. Contextually ambiguous prompts need accepted alternatives or rewording. Do not store typed responses.
* Progress: one shared lexical review schedule per (profile, language, canonical_id), matching existing CELS-014 shared history policy. Morphology outcomes can have separate feature mastery counters, but never increase distinct learned-word count. Existing CELS English route unaffected. Opt-in only. Initial due tomorrow, independent advances, assisted back one, failure reset; intervals 1,3,7,14,30,60,120 calendar days, early practice does not shift dates. Preserve stale-link handling, conflict protection and backup compatibility. Reject unknown snapshot/schema and unresolved retired IDs, retain old records for migration. Never overwrite learner records on import.

## Acceptance
1. U8/U32/U128/U512 projections contain exact distinct counts; 150 example forms add zero words.
2. Retrieval accepts accent-normalized NFC exactly; optional relaxation cannot yield independent or merge spellings. A conjugation task references its base lemma and feature signature; fui must retain both ser and ir as possible analyses.
3. Offline, profile-scoped opt-in results; no raw responses retained; stale task or unavailable form remains unassessed, no fabricated score.
4. Re-import previous English and Spanish backups without identity collision. Version migrations require explicit review.
5. Physical mobile and independent language assessment are pending; no CELS code or live integration has been modified.

## DEV 0.2 extension
See [CELS conversation contract](cels-conversation-contract.md) for the additive conversation order and new morphology features. The original news snapshot contract remains valid.
