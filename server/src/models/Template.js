import mongoose from 'mongoose';

// Reusable snapshot of a request configuration (shared shape with history).
export const requestConfigSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      default: 'GET',
    },
    headers: { type: [{ key: String, value: String, enabled: Boolean }], default: [] },
    params: { type: [{ key: String, value: String, enabled: Boolean }], default: [] },
    auth: {
      type: {
        type: String,
        enum: ['none', 'bearer', 'apikey', 'basic'],
        default: 'none',
      },
      token: String,
      apiKeyName: String,
      apiKeyValue: String,
      apiKeyIn: { type: String, enum: ['header', 'query'], default: 'header' },
      username: String,
      password: String,
    },
    body: { type: String, default: '' },
  },
  { _id: false }
);

const templateSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 500 },
    selectedFields: { type: [String], default: [] },
    renames: { type: Map, of: String, default: {} },
    flatten: {
      mode: { type: String, enum: ['none', 'dot', 'shallow'], default: 'none' },
    },
    exportType: { type: String, enum: ['json', 'csv', 'xml', 'excel'], default: 'json' },
    requestConfig: { type: requestConfigSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export const Template = mongoose.model('Template', templateSchema);
