-- Add payment-related columns to orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS payment_method text,
ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS transaction_id text;

-- Update existing orders to have 'cash' as default if they don't have a method
UPDATE public.orders SET payment_method = 'cash' WHERE payment_method IS NULL;
