-- blinded sentence-level predictions for valid model evaluation
CREATE TABLE IF NOT EXISTS validation_predictions (
  prediction_id TEXT PRIMARY KEY,
  accession_number TEXT NOT NULL,
  sentence_id TEXT NOT NULL,
  dimension TEXT NOT NULL,
  model_version TEXT NOT NULL,
  predicted_label TEXT NOT NULL CHECK (predicted_label IN ('present','absent_in_text','ambiguous')),
  confidence REAL,
  rationale TEXT,
  sentence_sha256 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(accession_number, sentence_id, dimension, model_version, sentence_sha256)
);
CREATE INDEX IF NOT EXISTS idx_validation_predictions_model ON validation_predictions(model_version, dimension, predicted_label);
CREATE INDEX IF NOT EXISTS idx_validation_predictions_unit ON validation_predictions(accession_number, sentence_id, dimension);
