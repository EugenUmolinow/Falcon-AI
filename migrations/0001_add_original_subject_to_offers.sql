CREATE TABLE "driver_messages" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "driver_messages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"organization_id" integer,
	"driver_id" integer NOT NULL,
	"dispatcher_id" integer,
	"sender_type" varchar(20) NOT NULL,
	"sender_id" integer NOT NULL,
	"message" text NOT NULL,
	"order_id" integer,
	"bid_id" integer,
	"is_read" boolean DEFAULT false,
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geocode_cache" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "geocode_cache_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"city" varchar(100) NOT NULL,
	"state" varchar(10) NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL,
	"formatted_address" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "geocode_cache_city_state_unique" UNIQUE("city","state")
);
--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "approval_status" varchar(20) DEFAULT 'approved';--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "approved_at" timestamp;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "approved_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "original_price" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "approved_price" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "price_delta" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "base_rate_per_mile" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "distance_miles" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "deadhead_miles" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "weight_multiplier" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "vehicle_type_multiplier" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "special_premium" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "deadhead_cost" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "ai_confidence" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "ai_win_probability" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "outcome" varchar(20);--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "final_price" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "loss_reason" varchar(50);--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "competitor_price" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "load_quality" integer;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "broker_tags" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "dispatcher_feedback" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "feedback_at" timestamp;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "context_analysis" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "market_rate_range" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "minimum_applied" boolean;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "minimum_guarantee" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "calculation_method" varchar(50);--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "confidence" varchar(20);--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "weight_range" varchar(50);--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "special_multiplier" real;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "applied_surcharges" text;--> statement-breakpoint
ALTER TABLE "broker_messages" ADD COLUMN "is_read" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "brokers" ADD COLUMN "reply_to_email" varchar(150);--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "code" varchar(20);--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "crm2_external_id" integer;--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "source" varchar(20) DEFAULT 'manual';--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "phones" text;--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "gender" varchar(10);--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "hired_at" timestamp;--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "driver_type" varchar(10) DEFAULT 'solo';--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "driver_notes" text;--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "order_number" varchar(50);--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "pickup_time" varchar(20);--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "delivery_time" varchar(20);--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "broker_reply_to_email" varchar(150);--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "original_subject" varchar(500);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "is_offer_parser" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "abbreviation" varchar(10);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "crm2_external_id" integer;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "crm2_api_token" varchar(100);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "source" varchar(20) DEFAULT 'manual';--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "contact_first_name" varchar(100);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "contact_last_name" varchar(100);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "address" varchar(255);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "city" varchar(100);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "state" varchar(2);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "zip" varchar(10);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "phones" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "taxpayer_id" varchar(20);--> statement-breakpoint
ALTER TABLE "units" ADD COLUMN "code" varchar(20);--> statement-breakpoint
ALTER TABLE "units" ADD COLUMN "crm2_external_id" integer;--> statement-breakpoint
ALTER TABLE "units" ADD COLUMN "source" varchar(20) DEFAULT 'manual';--> statement-breakpoint
ALTER TABLE "units" ADD COLUMN "second_driver_id" integer;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "code" varchar(20);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "crm2_external_id" integer;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "source" varchar(20) DEFAULT 'manual';--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "door" varchar(50);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "equipment" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "make" varchar(50);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "model" varchar(50);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "license_plate" varchar(20);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "license_state" varchar(2);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "license_expiry_date" timestamp;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "insurance_expires" timestamp;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "is_dock_high" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "gps_api_not_found" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "gps_api_last_check" timestamp;--> statement-breakpoint
ALTER TABLE "driver_messages" ADD CONSTRAINT "driver_messages_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_messages" ADD CONSTRAINT "driver_messages_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_messages" ADD CONSTRAINT "driver_messages_dispatcher_id_users_id_fk" FOREIGN KEY ("dispatcher_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_messages" ADD CONSTRAINT "driver_messages_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_messages" ADD CONSTRAINT "driver_messages_bid_id_bids_id_fk" FOREIGN KEY ("bid_id") REFERENCES "public"."bids"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "bids_approved_by_user_id_users_id_fk" FOREIGN KEY ("approved_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "units" ADD CONSTRAINT "units_second_driver_id_drivers_id_fk" FOREIGN KEY ("second_driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;