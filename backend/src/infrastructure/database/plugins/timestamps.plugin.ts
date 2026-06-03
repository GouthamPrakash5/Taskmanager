import { Schema } from 'mongoose';

export function timestampsPlugin(schema: Schema): void {
  schema.set('timestamps', true);

  schema.add({
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  });

  schema.pre('save', function (next) {
    this.updatedAt = new Date();
    next();
  });
}
