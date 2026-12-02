-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PRIVATE', 'PUBLIC', 'UNPUBLISHED');

-- CreateEnum
CREATE TYPE "RelationType" AS ENUM ('CITES', 'EXTENDS', 'INSPIRED_BY', 'COMPARES_WITH', 'SAME_FAMILY', 'RELATED_TO');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Domain" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL DEFAULT '#38BDF8',
    "icon" TEXT,
    "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Domain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Direction" (
    "id" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "parentId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "slug" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#38BDF8',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Direction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Paper" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "shortTitle" TEXT,
    "abstract" TEXT,
    "authors" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "publicationYear" INTEGER,
    "publicationDate" DATE,
    "preprintDate" DATE,
    "venue" TEXT,
    "venueId" TEXT,
    "doi" TEXT,
    "arxivId" TEXT,
    "openAlexId" TEXT,
    "semanticScholarId" TEXT,
    "url" TEXT,
    "pdfUrl" TEXT,
    "codeUrl" TEXT,
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "paperType" TEXT,
    "citationCount" INTEGER,
    "metadataSource" TEXT NOT NULL,
    "metadataVerifiedAt" TIMESTAMP(3),
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Paper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperDirection" (
    "paperId" TEXT NOT NULL,
    "directionId" TEXT NOT NULL,
    "relevance" DOUBLE PRECISION,
    "classificationSource" TEXT NOT NULL DEFAULT 'MANUAL',
    "confirmed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PaperDirection_pkey" PRIMARY KEY ("paperId","directionId")
);

-- CreateTable
CREATE TABLE "Method" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "description" TEXT,

    CONSTRAINT "Method_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperMethod" (
    "paperId" TEXT NOT NULL,
    "methodId" TEXT NOT NULL,

    CONSTRAINT "PaperMethod_pkey" PRIMARY KEY ("paperId","methodId")
);

-- CreateTable
CREATE TABLE "PaperRelation" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "sourcePaperId" TEXT NOT NULL,
    "targetPaperId" TEXT NOT NULL,
    "relationType" "RelationType" NOT NULL,
    "evidence" TEXT,
    "evidenceSource" TEXT,
    "confidence" DOUBLE PRECISION,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "visibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaperRelation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dataset" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "modality" TEXT,
    "resolution" TEXT,
    "numberOfImages" INTEGER,
    "classes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "annotationType" TEXT,
    "geographicCoverage" TEXT,
    "url" TEXT,
    "officialSource" TEXT,
    "metadataSource" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "Dataset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperDataset" (
    "paperId" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "usage" TEXT,

    CONSTRAINT "PaperDataset_pkey" PRIMARY KEY ("paperId","datasetId")
);

-- CreateTable
CREATE TABLE "Benchmark" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "task" TEXT,
    "evaluationProtocol" TEXT,
    "metrics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "officialUrl" TEXT,

    CONSTRAINT "Benchmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "paperId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "kind" TEXT NOT NULL DEFAULT 'READING_NOTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Idea" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "domainId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Inbox',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Idea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Collection" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#38BDF8',

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Author" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "orcid" TEXT,

    CONSTRAINT "Author_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicationVenue" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "PublicationVenue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportJob" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "originalMetadata" JSONB NOT NULL,
    "normalizedMetadata" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "results" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicationSnapshot" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicationSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_IdeaDirections" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_IdeaDirections_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_PaperTags" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_PaperTags_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_IdeaDatasets" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_IdeaDatasets_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_BenchmarkDatasets" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_BenchmarkDatasets_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_BenchmarkPapers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_BenchmarkPapers_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_IdeaBenchmarks" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_IdeaBenchmarks_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_IdeaPapers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_IdeaPapers_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_IdeaMethods" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_IdeaMethods_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_CollectionPapers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CollectionPapers_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_AuthorPapers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AuthorPapers_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Domain_ownerId_slug_key" ON "Domain"("ownerId", "slug");

-- CreateIndex
CREATE INDEX "Direction_ownerId_domainId_parentId_sortOrder_idx" ON "Direction"("ownerId", "domainId", "parentId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Direction_domainId_slug_key" ON "Direction"("domainId", "slug");

-- CreateIndex
CREATE INDEX "Paper_ownerId_domainId_publicationYear_id_idx" ON "Paper"("ownerId", "domainId", "publicationYear", "id");

-- CreateIndex
CREATE INDEX "Paper_ownerId_venue_idx" ON "Paper"("ownerId", "venue");

-- CreateIndex
CREATE INDEX "Paper_ownerId_updatedAt_idx" ON "Paper"("ownerId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Paper_ownerId_doi_key" ON "Paper"("ownerId", "doi");

-- CreateIndex
CREATE UNIQUE INDEX "Paper_ownerId_arxivId_key" ON "Paper"("ownerId", "arxivId");

-- CreateIndex
CREATE UNIQUE INDEX "Paper_ownerId_openAlexId_key" ON "Paper"("ownerId", "openAlexId");

-- CreateIndex
CREATE UNIQUE INDEX "Paper_ownerId_semanticScholarId_key" ON "Paper"("ownerId", "semanticScholarId");

-- CreateIndex
CREATE INDEX "PaperDirection_directionId_paperId_idx" ON "PaperDirection"("directionId", "paperId");

-- CreateIndex
CREATE INDEX "Method_ownerId_idx" ON "Method"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Method_domainId_name_key" ON "Method"("domainId", "name");

-- CreateIndex
CREATE INDEX "PaperMethod_methodId_idx" ON "PaperMethod"("methodId");

-- CreateIndex
CREATE INDEX "PaperRelation_ownerId_relationType_idx" ON "PaperRelation"("ownerId", "relationType");

-- CreateIndex
CREATE INDEX "PaperRelation_targetPaperId_idx" ON "PaperRelation"("targetPaperId");

-- CreateIndex
CREATE UNIQUE INDEX "PaperRelation_sourcePaperId_targetPaperId_relationType_key" ON "PaperRelation"("sourcePaperId", "targetPaperId", "relationType");

-- CreateIndex
CREATE INDEX "Dataset_ownerId_idx" ON "Dataset"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Dataset_domainId_name_key" ON "Dataset"("domainId", "name");

-- CreateIndex
CREATE INDEX "PaperDataset_datasetId_idx" ON "PaperDataset"("datasetId");

-- CreateIndex
CREATE INDEX "Benchmark_ownerId_idx" ON "Benchmark"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Benchmark_domainId_name_key" ON "Benchmark"("domainId", "name");

-- CreateIndex
CREATE INDEX "Note_ownerId_updatedAt_idx" ON "Note"("ownerId", "updatedAt");

-- CreateIndex
CREATE INDEX "Note_paperId_idx" ON "Note"("paperId");

-- CreateIndex
CREATE INDEX "Idea_ownerId_status_idx" ON "Idea"("ownerId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_ownerId_name_key" ON "Collection"("ownerId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_ownerId_name_key" ON "Tag"("ownerId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Author_ownerId_name_key" ON "Author"("ownerId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "PublicationVenue_ownerId_name_key" ON "PublicationVenue"("ownerId", "name");

-- CreateIndex
CREATE INDEX "ImportJob_ownerId_createdAt_idx" ON "ImportJob"("ownerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PublicationSnapshot_slug_key" ON "PublicationSnapshot"("slug");

-- CreateIndex
CREATE INDEX "PublicationSnapshot_ownerId_domainId_active_idx" ON "PublicationSnapshot"("ownerId", "domainId", "active");

-- CreateIndex
CREATE INDEX "AuditLog_ownerId_createdAt_idx" ON "AuditLog"("ownerId", "createdAt");

-- CreateIndex
CREATE INDEX "_IdeaDirections_B_index" ON "_IdeaDirections"("B");

-- CreateIndex
CREATE INDEX "_PaperTags_B_index" ON "_PaperTags"("B");

-- CreateIndex
CREATE INDEX "_IdeaDatasets_B_index" ON "_IdeaDatasets"("B");

-- CreateIndex
CREATE INDEX "_BenchmarkDatasets_B_index" ON "_BenchmarkDatasets"("B");

-- CreateIndex
CREATE INDEX "_BenchmarkPapers_B_index" ON "_BenchmarkPapers"("B");

-- CreateIndex
CREATE INDEX "_IdeaBenchmarks_B_index" ON "_IdeaBenchmarks"("B");

-- CreateIndex
CREATE INDEX "_IdeaPapers_B_index" ON "_IdeaPapers"("B");

-- CreateIndex
CREATE INDEX "_IdeaMethods_B_index" ON "_IdeaMethods"("B");

-- CreateIndex
CREATE INDEX "_CollectionPapers_B_index" ON "_CollectionPapers"("B");

-- CreateIndex
CREATE INDEX "_AuthorPapers_B_index" ON "_AuthorPapers"("B");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Domain" ADD CONSTRAINT "Domain_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Direction" ADD CONSTRAINT "Direction_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Direction" ADD CONSTRAINT "Direction_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Direction" ADD CONSTRAINT "Direction_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Direction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paper" ADD CONSTRAINT "Paper_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paper" ADD CONSTRAINT "Paper_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paper" ADD CONSTRAINT "Paper_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "PublicationVenue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperDirection" ADD CONSTRAINT "PaperDirection_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperDirection" ADD CONSTRAINT "PaperDirection_directionId_fkey" FOREIGN KEY ("directionId") REFERENCES "Direction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Method" ADD CONSTRAINT "Method_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Method" ADD CONSTRAINT "Method_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperMethod" ADD CONSTRAINT "PaperMethod_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperMethod" ADD CONSTRAINT "PaperMethod_methodId_fkey" FOREIGN KEY ("methodId") REFERENCES "Method"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperRelation" ADD CONSTRAINT "PaperRelation_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperRelation" ADD CONSTRAINT "PaperRelation_sourcePaperId_fkey" FOREIGN KEY ("sourcePaperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperRelation" ADD CONSTRAINT "PaperRelation_targetPaperId_fkey" FOREIGN KEY ("targetPaperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dataset" ADD CONSTRAINT "Dataset_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dataset" ADD CONSTRAINT "Dataset_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperDataset" ADD CONSTRAINT "PaperDataset_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperDataset" ADD CONSTRAINT "PaperDataset_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Benchmark" ADD CONSTRAINT "Benchmark_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Benchmark" ADD CONSTRAINT "Benchmark_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Idea" ADD CONSTRAINT "Idea_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Idea" ADD CONSTRAINT "Idea_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Collection" ADD CONSTRAINT "Collection_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Author" ADD CONSTRAINT "Author_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicationVenue" ADD CONSTRAINT "PublicationVenue_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportJob" ADD CONSTRAINT "ImportJob_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicationSnapshot" ADD CONSTRAINT "PublicationSnapshot_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicationSnapshot" ADD CONSTRAINT "PublicationSnapshot_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaDirections" ADD CONSTRAINT "_IdeaDirections_A_fkey" FOREIGN KEY ("A") REFERENCES "Direction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaDirections" ADD CONSTRAINT "_IdeaDirections_B_fkey" FOREIGN KEY ("B") REFERENCES "Idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PaperTags" ADD CONSTRAINT "_PaperTags_A_fkey" FOREIGN KEY ("A") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PaperTags" ADD CONSTRAINT "_PaperTags_B_fkey" FOREIGN KEY ("B") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaDatasets" ADD CONSTRAINT "_IdeaDatasets_A_fkey" FOREIGN KEY ("A") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaDatasets" ADD CONSTRAINT "_IdeaDatasets_B_fkey" FOREIGN KEY ("B") REFERENCES "Idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BenchmarkDatasets" ADD CONSTRAINT "_BenchmarkDatasets_A_fkey" FOREIGN KEY ("A") REFERENCES "Benchmark"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BenchmarkDatasets" ADD CONSTRAINT "_BenchmarkDatasets_B_fkey" FOREIGN KEY ("B") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BenchmarkPapers" ADD CONSTRAINT "_BenchmarkPapers_A_fkey" FOREIGN KEY ("A") REFERENCES "Benchmark"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BenchmarkPapers" ADD CONSTRAINT "_BenchmarkPapers_B_fkey" FOREIGN KEY ("B") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaBenchmarks" ADD CONSTRAINT "_IdeaBenchmarks_A_fkey" FOREIGN KEY ("A") REFERENCES "Benchmark"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaBenchmarks" ADD CONSTRAINT "_IdeaBenchmarks_B_fkey" FOREIGN KEY ("B") REFERENCES "Idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaPapers" ADD CONSTRAINT "_IdeaPapers_A_fkey" FOREIGN KEY ("A") REFERENCES "Idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaPapers" ADD CONSTRAINT "_IdeaPapers_B_fkey" FOREIGN KEY ("B") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaMethods" ADD CONSTRAINT "_IdeaMethods_A_fkey" FOREIGN KEY ("A") REFERENCES "Idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IdeaMethods" ADD CONSTRAINT "_IdeaMethods_B_fkey" FOREIGN KEY ("B") REFERENCES "Method"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CollectionPapers" ADD CONSTRAINT "_CollectionPapers_A_fkey" FOREIGN KEY ("A") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CollectionPapers" ADD CONSTRAINT "_CollectionPapers_B_fkey" FOREIGN KEY ("B") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AuthorPapers" ADD CONSTRAINT "_AuthorPapers_A_fkey" FOREIGN KEY ("A") REFERENCES "Author"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AuthorPapers" ADD CONSTRAINT "_AuthorPapers_B_fkey" FOREIGN KEY ("B") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Expression and full-text indexes shared with the import and paper search queries.
CREATE INDEX paper_search_document ON "Paper" USING GIN
  (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(abstract,'')));
CREATE UNIQUE INDEX paper_owner_title_year ON "Paper"
  ("ownerId",lower(regexp_replace(trim(title),'[[:space:]]+',' ','g')),coalesce("publicationYear",-1));
ALTER TABLE "Paper" ADD CHECK ("citationCount" IS NULL OR "citationCount" >= 0);
ALTER TABLE "Dataset" ADD CHECK ("numberOfImages" IS NULL OR "numberOfImages" >= 0);
ALTER TABLE "PaperRelation" ADD CHECK ("sourcePaperId" <> "targetPaperId"),
  ADD CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  ADD CHECK (("relationType" NOT IN ('EXTENDS','INSPIRED_BY') AND "verificationStatus" <> 'VERIFIED')
    OR (nullif(trim(evidence),'') IS NOT NULL AND nullif(trim("evidenceSource"),'') IS NOT NULL));
ALTER TABLE "PaperDirection" ADD CHECK (relevance IS NULL OR relevance BETWEEN 0 AND 1);
ALTER TABLE "Direction" ADD CHECK (id <> "parentId");
