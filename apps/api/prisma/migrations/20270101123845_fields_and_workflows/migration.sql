-- CreateEnum
CREATE TYPE "FieldType" AS ENUM ('TEXT', 'NUMBER', 'DATE', 'SELECT', 'MULTI_SELECT', 'CHECKBOX', 'PERSON', 'URL');

-- AlterTable
ALTER TABLE "items" ADD COLUMN     "custom" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "restrict_moves" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "transitions" (
    "from_id" UUID NOT NULL,
    "to_id" UUID NOT NULL,
    "required" TEXT[],

    CONSTRAINT "transitions_pkey" PRIMARY KEY ("from_id","to_id")
);

-- CreateTable
CREATE TABLE "fields" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" "FieldType" NOT NULL,
    "options" TEXT[],
    "position" INTEGER NOT NULL,

    CONSTRAINT "fields_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fields_project_id_name_key" ON "fields"("project_id", "name");

-- AddForeignKey
ALTER TABLE "transitions" ADD CONSTRAINT "transitions_from_id_fkey" FOREIGN KEY ("from_id") REFERENCES "statuses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transitions" ADD CONSTRAINT "transitions_to_id_fkey" FOREIGN KEY ("to_id") REFERENCES "statuses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fields" ADD CONSTRAINT "fields_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
