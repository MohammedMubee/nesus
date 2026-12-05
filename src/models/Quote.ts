import mongoose, { Schema, Document, Types } from 'mongoose';
import { QuoteStatus } from '../types/index.js';
import { attachOrganizationScope } from '../utils/orgContext.js';

export interface IQuoteItem {
  name: string;
  description?: string;
  qty: number;
  unitPrice: number;
  taxRate?: number;
  discount?: number;
  lineTotal: number;
}

export interface IQuote extends Document {
  id: string;
  quoteNumber?: string;
  amount: number;
  subtotal?: number;
  taxTotal?: number;
  discountTotal?: number;
  status: QuoteStatus;
  dealId?: Types.ObjectId | string | null;
  companyId?: Types.ObjectId | string | null;
  contactId?: Types.ObjectId | string | null;
  clientName?: string;
  clientEmail?: string;
  contactName?: string;
  quoteDate?: string;
  validUntil?: string;
  ownerName?: string;
  notes?: string;
  items?: IQuoteItem[];
  createdAt: Date;
  updatedAt: Date;
}

const quoteItemSchema = new Schema<IQuoteItem>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    lineTotal: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const quoteSchema = new Schema<IQuote>(
  {
    quoteNumber: { type: String, trim: true },
    amount: { type: Number, required: true },
    subtotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    discountTotal: { type: Number, default: 0 },
    status: {
      type: String,
      enum: Object.values(QuoteStatus),
      default: QuoteStatus.DRAFT
    },
    dealId: { type: Schema.Types.ObjectId, ref: 'Deal', default: null },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    contactId: { type: Schema.Types.ObjectId, ref: 'Contact', default: null },
    clientName: { type: String, trim: true },
    clientEmail: { type: String, trim: true },
    contactName: { type: String, trim: true },
    quoteDate: { type: String, trim: true },
    validUntil: { type: String, trim: true },
    ownerName: { type: String, trim: true },
    notes: { type: String, trim: true },
    items: { type: [quoteItemSchema], default: [] }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, any>) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        if (ret.dealId && typeof ret.dealId === 'object' && ret.dealId._id) {
          ret.dealId = ret.dealId._id.toString();
        } else if (ret.dealId) {
          ret.dealId = ret.dealId.toString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret: Record<string, any>) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

quoteSchema.virtual('deal', {
  ref: 'Deal',
  localField: 'dealId',
  foreignField: '_id',
  justOne: true
});

quoteSchema.plugin(attachOrganizationScope);

export const Quote = mongoose.model<IQuote>('Quote', quoteSchema, 'quotes');
