-- keeps the type of every existing item, as text, so that admins can add more
ALTER TABLE "items" ALTER COLUMN "type" TYPE TEXT USING "type"::text;

DROP TYPE "ItemType";

CREATE TABLE "item_types" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "item_types_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "item_types_name_key" ON "item_types"("name");
