-- explicit development / holdout / pilot split for validation annotations
ALTER TABLE validation_annotations ADD COLUMN sample_split TEXT NOT NULL DEFAULT 'unassigned';
CREATE INDEX IF NOT EXISTS idx_annotation_split ON validation_annotations(sample_split, adjudicated, dimension);
