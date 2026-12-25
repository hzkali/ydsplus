-- AlterTable
ALTER TABLE "vocab_cards" ADD COLUMN     "exampleTr" TEXT,
ADD COLUMN     "level" TEXT NOT NULL,
ADD COLUMN     "partOfSpeech" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "vocab_cards_word_key" ON "vocab_cards"("word");

