-- trusted extension: the database owner may add it
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateIndex
CREATE INDEX "comments_body_idx" ON "comments" USING GIN ("body" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "items_title_idx" ON "items" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "items_description_idx" ON "items" USING GIN ("description" gin_trgm_ops);
