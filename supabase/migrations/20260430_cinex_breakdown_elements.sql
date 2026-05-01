-- Add elements JSONB column to script_breakdowns for element tagging
ALTER TABLE script_breakdowns ADD COLUMN IF NOT EXISTS elements JSONB DEFAULT '[]'::jsonb;

-- Index for faster element queries
CREATE INDEX IF NOT EXISTS idx_script_breakdowns_elements ON script_breakdowns USING GIN (elements);

COMMENT ON COLUMN script_breakdowns.elements IS 'Array of {category, name, color} objects for breakdown element tagging';
