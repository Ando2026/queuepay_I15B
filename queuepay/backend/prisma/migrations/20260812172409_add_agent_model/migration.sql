-- AlterTable
ALTER TABLE "queues" ADD COLUMN     "agent_id" TEXT;

-- CreateTable
CREATE TABLE "agents" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "guichet_nom" TEXT NOT NULL,
    "guichet_numero" INTEGER NOT NULL,
    "horaires" JSONB,
    "tickets_traites" INTEGER NOT NULL DEFAULT 0,
    "temps_moyen" DOUBLE PRECISION,
    "taux_absence" DOUBLE PRECISION,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agents_user_id_key" ON "agents"("user_id");

-- AddForeignKey
ALTER TABLE "queues" ADD CONSTRAINT "queues_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agents" ADD CONSTRAINT "agents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
