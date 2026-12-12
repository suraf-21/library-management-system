-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'LIBRARIAN', 'MEMBER');
CREATE TYPE "MembershipStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'INACTIVE');
CREATE TYPE "CopyStatus" AS ENUM ('AVAILABLE', 'BORROWED', 'RESERVED', 'DAMAGED', 'LOST', 'MAINTENANCE');
CREATE TYPE "LoanStatus" AS ENUM ('ACTIVE', 'RETURNED', 'LOST');
CREATE TYPE "ReservationStatus" AS ENUM ('PENDING', 'READY_FOR_PICKUP', 'FULFILLED', 'CANCELLED', 'EXPIRED');
CREATE TYPE "FineStatus" AS ENUM ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'WAIVED');
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'OTHER');

-- CreateTable: users
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'MEMBER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: members
CREATE TABLE "members" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "member_code" VARCHAR(32) NOT NULL,
    "phone" VARCHAR(40),
    "address" VARCHAR(255),
    "membership_status" "MembershipStatus" NOT NULL DEFAULT 'ACTIVE',
    "max_active_loans" INTEGER,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "members_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "members_max_active_loans_check" CHECK ("max_active_loans" IS NULL OR "max_active_loans" > 0)
);

-- CreateTable: categories
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable: authors
CREATE TABLE "authors" (
    "id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "bio" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);

-- CreateTable: books
CREATE TABLE "books" (
    "id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "subtitle" VARCHAR(255),
    "isbn" VARCHAR(20),
    "description" TEXT,
    "publisher" VARCHAR(150),
    "published_year" INTEGER,
    "language" VARCHAR(50) NOT NULL DEFAULT 'English',
    "page_count" INTEGER,
    "cover_image_url" VARCHAR(500),
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "category_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "books_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "books_page_count_check" CHECK ("page_count" IS NULL OR "page_count" > 0)
);

-- CreateTable: book_authors
CREATE TABLE "book_authors" (
    "book_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    CONSTRAINT "book_authors_pkey" PRIMARY KEY ("book_id","author_id")
);

-- CreateTable: book_copies
CREATE TABLE "book_copies" (
    "id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "copy_code" VARCHAR(40) NOT NULL,
    "status" "CopyStatus" NOT NULL DEFAULT 'AVAILABLE',
    "condition_notes" VARCHAR(255),
    "acquired_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "book_copies_pkey" PRIMARY KEY ("id")
);

-- CreateTable: loans
CREATE TABLE "loans" (
    "id" UUID NOT NULL,
    "book_copy_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "issued_by_id" UUID NOT NULL,
    "returned_by_id" UUID,
    "status" "LoanStatus" NOT NULL DEFAULT 'ACTIVE',
    "borrowed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_date" TIMESTAMP(3) NOT NULL,
    "returned_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable: reservations
CREATE TABLE "reservations" (
    "id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "status" "ReservationStatus" NOT NULL DEFAULT 'PENDING',
    "queue_position" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(3),
    "fulfilled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "reservations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reservations_queue_position_check" CHECK ("queue_position" >= 1)
);

-- CreateTable: fines
CREATE TABLE "fines" (
    "id" UUID NOT NULL,
    "loan_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "amount_due" DECIMAL(10,2) NOT NULL,
    "amount_paid" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "status" "FineStatus" NOT NULL DEFAULT 'UNPAID',
    "reason" VARCHAR(255) NOT NULL,
    "assessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "fines_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "fines_amounts_check" CHECK ("amount_due" >= 0 AND "amount_paid" >= 0 AND "amount_paid" <= "amount_due")
);

-- CreateTable: fine_payments
CREATE TABLE "fine_payments" (
    "id" UUID NOT NULL,
    "fine_id" UUID NOT NULL,
    "recorded_by_id" UUID,
    "amount" DECIMAL(10,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL DEFAULT 'CASH',
    "reference_note" VARCHAR(255),
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fine_payments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "fine_payments_amount_check" CHECK ("amount" > 0)
);

-- CreateTable: notifications
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable: audit_logs
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(60) NOT NULL,
    "entity_id" VARCHAR(64) NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable: library_settings
CREATE TABLE "library_settings" (
    "id" UUID NOT NULL,
    "key" VARCHAR(100) NOT NULL,
    "value" VARCHAR(255) NOT NULL,
    "description" VARCHAR(255),
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "library_settings_pkey" PRIMARY KEY ("id")
);

-- Unique & Standard Indexes
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE UNIQUE INDEX "members_user_id_key" ON "members"("user_id");
CREATE UNIQUE INDEX "members_member_code_key" ON "members"("member_code");
CREATE INDEX "members_membership_status_idx" ON "members"("membership_status");
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");
CREATE INDEX "authors_name_idx" ON "authors"("name");
CREATE UNIQUE INDEX "books_isbn_key" ON "books"("isbn");
CREATE INDEX "books_category_id_is_archived_idx" ON "books"("category_id", "is_archived");
CREATE INDEX "books_is_featured_is_archived_idx" ON "books"("is_featured", "is_archived");
CREATE INDEX "books_title_idx" ON "books"("title");
CREATE UNIQUE INDEX "book_copies_copy_code_key" ON "book_copies"("copy_code");
CREATE INDEX "book_copies_book_id_status_idx" ON "book_copies"("book_id", "status");
CREATE INDEX "loans_member_id_status_idx" ON "loans"("member_id", "status");
CREATE INDEX "loans_book_copy_id_status_idx" ON "loans"("book_copy_id", "status");
CREATE INDEX "loans_status_due_date_idx" ON "loans"("status", "due_date");
CREATE INDEX "reservations_book_id_status_queue_position_idx" ON "reservations"("book_id", "status", "queue_position");
CREATE INDEX "reservations_member_id_status_idx" ON "reservations"("member_id", "status");
CREATE UNIQUE INDEX "fines_loan_id_key" ON "fines"("loan_id");
CREATE INDEX "fines_member_id_status_idx" ON "fines"("member_id", "status");
CREATE INDEX "fine_payments_fine_id_idx" ON "fine_payments"("fine_id");
CREATE INDEX "notifications_user_id_is_read_idx" ON "notifications"("user_id", "is_read");
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");
CREATE UNIQUE INDEX "library_settings_key_key" ON "library_settings"("key");

-- Business Rule #2 & #14: Guarantee at most ONE active loan per physical book copy
CREATE UNIQUE INDEX "loans_one_active_per_copy_idx" ON "loans"("book_copy_id") WHERE "status" = 'ACTIVE';

-- Foreign Keys
ALTER TABLE "members" ADD CONSTRAINT "members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "books" ADD CONSTRAINT "books_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "book_authors" ADD CONSTRAINT "book_authors_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "book_authors" ADD CONSTRAINT "book_authors_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "book_copies" ADD CONSTRAINT "book_copies_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "loans" ADD CONSTRAINT "loans_book_copy_id_fkey" FOREIGN KEY ("book_copy_id") REFERENCES "book_copies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "loans" ADD CONSTRAINT "loans_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "loans" ADD CONSTRAINT "loans_issued_by_id_fkey" FOREIGN KEY ("issued_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "loans" ADD CONSTRAINT "loans_returned_by_id_fkey" FOREIGN KEY ("returned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fines" ADD CONSTRAINT "fines_loan_id_fkey" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fines" ADD CONSTRAINT "fines_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fine_payments" ADD CONSTRAINT "fine_payments_fine_id_fkey" FOREIGN KEY ("fine_id") REFERENCES "fines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fine_payments" ADD CONSTRAINT "fine_payments_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Derived Inventory Summary View (Availability is never stored as a manually editable count)
CREATE VIEW "v_book_inventory_summary" AS
SELECT
  b.id AS book_id,
  b.title,
  b.isbn,
  b.is_archived,
  COUNT(bc.id)::INT AS total_copies,
  COUNT(bc.id) FILTER (WHERE bc.status = 'AVAILABLE')::INT AS available_copies,
  COUNT(bc.id) FILTER (WHERE bc.status = 'BORROWED')::INT AS borrowed_copies,
  COUNT(bc.id) FILTER (WHERE bc.status = 'RESERVED')::INT AS reserved_copies,
  COUNT(bc.id) FILTER (WHERE bc.status IN ('DAMAGED', 'LOST', 'MAINTENANCE'))::INT AS unavailable_other_copies
FROM "books" b
LEFT JOIN "book_copies" bc ON bc.book_id = b.id
GROUP BY b.id, b.title, b.isbn, b.is_archived;