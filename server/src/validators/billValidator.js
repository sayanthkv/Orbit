const { z } = require('zod');

const createBillSchema = z
  .object({
    provider: z.enum(['KSEB', 'KWA', 'IOAGPL', 'OTHER'], {
      errorMap: () => ({ message: 'Provider must be KSEB, KWA, IOAGPL, or OTHER' }),
    }),
    customProviderName: z.string().trim().max(80).optional().default(''),
    consumerNumber: z.string().trim().min(3, 'Consumer number must be at least 3 characters').max(50),
    nickname: z.string().trim().min(1, 'Nickname is required').max(80),
    amount: z.coerce.number().positive('Amount must be greater than zero'),
    dueDate: z.string().or(z.date()),
    billingPeriod: z.string().trim().max(60).optional().default(''),
    notes: z.string().trim().max(500).optional().default(''),
    recurring: z.boolean().optional().default(false),
    recurrenceInterval: z.enum(['monthly', 'bi-monthly', 'quarterly']).optional().default('monthly'),
  })
  .refine(
    (data) => data.provider !== 'OTHER' || (data.customProviderName && data.customProviderName.length > 0),
    {
      message: 'Custom provider name is required when provider is OTHER',
      path: ['customProviderName'],
    }
  );

const updateBillSchema = z
  .object({
    provider: z.enum(['KSEB', 'KWA', 'IOAGPL', 'OTHER']).optional(),
    customProviderName: z.string().trim().max(80).optional(),
    consumerNumber: z.string().trim().min(3).max(50).optional(),
    nickname: z.string().trim().min(1).max(80).optional(),
    amount: z.coerce.number().positive('Amount must be greater than zero').optional(),
    dueDate: z.string().or(z.date()).optional(),
    billingPeriod: z.string().trim().max(60).optional(),
    notes: z.string().trim().max(500).optional(),
    recurring: z.boolean().optional(),
    recurrenceInterval: z.enum(['monthly', 'bi-monthly', 'quarterly']).optional(),
  })
  .refine(
    (data) => data.provider !== 'OTHER' || (data.customProviderName && data.customProviderName.length > 0),
    {
      message: 'Custom provider name is required when provider is OTHER',
      path: ['customProviderName'],
    }
  );

const payBillSchema = z.object({
  source: z.enum(['bank', 'cash']).optional().default('bank'),
  accountId: z.string().optional().nullable(),
  paidAt: z.string().or(z.date()).optional(),
});

module.exports = {
  createBillSchema,
  updateBillSchema,
  payBillSchema,
};
