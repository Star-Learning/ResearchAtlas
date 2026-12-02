CREATE TABLE "PaperFullText" (
    "paperId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    CONSTRAINT "PaperFullText_pkey" PRIMARY KEY ("paperId"),
    CONSTRAINT "PaperFullText_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "PaperFullText_content_search" ON "PaperFullText" USING GIN (to_tsvector('simple', "content"));
