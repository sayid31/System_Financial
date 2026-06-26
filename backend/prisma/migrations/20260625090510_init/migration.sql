-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_projections" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "projectId" TEXT NOT NULL,
    "initialCapital" DOUBLE PRECISION NOT NULL,
    "fixedCosts" DOUBLE PRECISION NOT NULL,
    "variableCostPerUnit" DOUBLE PRECISION NOT NULL,
    "pricePerUnit" DOUBLE PRECISION NOT NULL,
    "projectedUnits" DOUBLE PRECISION,
    "contributionMargin" DOUBLE PRECISION NOT NULL,
    "bepUnits" DOUBLE PRECISION NOT NULL,
    "bepRevenue" DOUBLE PRECISION NOT NULL,
    "projectedRevenue" DOUBLE PRECISION,
    "projectedProfit" DOUBLE PRECISION,
    "roi" DOUBLE PRECISION,

    CONSTRAINT "financial_projections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "projects_name_key" ON "projects"("name");

-- AddForeignKey
ALTER TABLE "financial_projections" ADD CONSTRAINT "financial_projections_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
