-- retain reproducible annotation sampling provenance
ALTER TABLE validation_annotations ADD COLUMN sampling_seed TEXT;
ALTER TABLE validation_annotations ADD COLUMN sampling_stratum TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE validation_annotations ADD COLUMN dictionary_version TEXT;
ALTER TABLE validation_annotations ADD COLUMN sampling_design_json TEXT NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS idx_annotation_sampling_design ON validation_annotations(dictionary_version, sampling_stratum, sample_split);
