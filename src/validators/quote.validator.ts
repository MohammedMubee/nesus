import { z } from 'zod';

const normalizeEnum = (validEnums: string[]) =>
  z.preprocess((val) => {
    if (typeof val !== 'string') return val;
    return val.trim().replace(/\s+/g, '_').toUpperCase();
  }, z.enum(validEnums as [string, ...string[]]));

const quoteItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  qty: z.coerce.number().min(1),
  unitPrice: z.coerce.number().min(0),
  taxRate: z.coerce.number().min(0).optional(),
  discount: z.coerce.number().min(0).optional(),
  lineTotal: z.coerce.number().min(0)
});

export const createQuoteSchema = z.object({
  quoteNumber: z.string().optional(),
  dealId: z.string().optional(),
  companyId: z.string().optional(),
  contactId: z.string().optional(),
  clientName: z.string().optional(),
  clientEmail: z.string().optional(),
  contactName: z.string().optional(),
  quoteDate: z.string().optional(),
  validUntil: z.string().optional(),
  ownerName: z.string().optional(),
  notes: z.string().optional(),
  subtotal: z.coerce.number().optional(),
  taxTotal: z.coerce.number().optional(),
  discountTotal: z.coerce.number().optional(),
  items: z.array(quoteItemSchema).optional(),
  amount: z.coerce.number().min(0, 'Amount must be positive'),
  status: normalizeEnum(['DRAFT', 'SENT', 'ACCEPTED']).optional()
});

export const updateQuoteStatusSchema = z.object({
  status: normalizeEnum(['DRAFT', 'SENT', 'ACCEPTED'])
});
