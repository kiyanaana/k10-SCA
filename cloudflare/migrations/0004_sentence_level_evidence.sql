-- k10 sentence-level evidence traceability
ALTER TABLE evidence_passages ADD COLUMN sentence_id TEXT;
ALTER TABLE evidence_passages ADD COLUMN sentence_index INTEGER;
ALTER TABLE validation_annotations ADD COLUMN sentence_id TEXT;
CREATE INDEX IF NOT EXISTS idx_evidence_sentence ON evidence_passages(sentence_id,dimension);
CREATE INDEX IF NOT EXISTS idx_annotation_sentence ON validation_annotations(sentence_id,dimension,adjudicated);
