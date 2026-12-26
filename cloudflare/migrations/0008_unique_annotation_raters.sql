-- enforce one annotation per rater and sentence/dimension/split
CREATE UNIQUE INDEX IF NOT EXISTS idx_annotation_unique_rater ON validation_annotations(accession_number, sentence_id, dimension, annotator_id, sample_split);
