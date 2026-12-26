-- store the exact sentence used for dictionary and model validation
ALTER TABLE validation_annotations ADD COLUMN sentence_text TEXT;
