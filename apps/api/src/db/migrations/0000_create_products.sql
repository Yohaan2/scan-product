CREATE SEQUENCE "public"."product_version_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY NOT NULL,
	"barcode" text,
	"name" text NOT NULL,
	"description" text,
	"price_cents" bigint NOT NULL,
	"unit" text DEFAULT 'unit' NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	"updated_at" timestamp (3) with time zone NOT NULL,
	"deleted_at" timestamp (3) with time zone,
	"version" bigint DEFAULT nextval('product_version_seq') NOT NULL,
	CONSTRAINT "products_name_length" CHECK (char_length("products"."name") between 1 and 120),
	CONSTRAINT "products_description_length" CHECK (char_length("products"."description") <= 500),
	CONSTRAINT "products_price_not_negative" CHECK ("products"."price_cents" >= 0),
	CONSTRAINT "products_unit_known" CHECK ("products"."unit" in ('unit', 'kg', '100g'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "products_active_barcode_key" ON "products" USING btree ("barcode") WHERE "products"."barcode" is not null and "products"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "products_version_idx" ON "products" USING btree ("version");