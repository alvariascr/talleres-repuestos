/*
  Warnings:

  - You are about to drop the column `storeId` on the `User` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_storeId_fkey";

-- DropIndex
DROP INDEX "User_storeId_idx";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "storeId",
ADD COLUMN     "workshopStoreId" TEXT;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_workshopStoreId_fkey" FOREIGN KEY ("workshopStoreId") REFERENCES "Store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
