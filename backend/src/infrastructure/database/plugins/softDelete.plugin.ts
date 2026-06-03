import mongoose, { Schema, Query } from 'mongoose';

export interface SoftDeleteDocument {
  deletedAt: Date | null;
}

export function softDeletePlugin(schema: Schema): void {
  schema.add({
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  });

  const excludeDeleted = function (this: Query<unknown, unknown>) {
    if (!this.getOptions().includeDeleted) {
      this.where({ deletedAt: null });
    }
  };

  schema.pre('find', excludeDeleted);
  schema.pre('findOne', excludeDeleted);
  schema.pre('findOneAndUpdate', excludeDeleted);
  schema.pre('countDocuments', excludeDeleted);

  schema.methods.softDelete = async function (): Promise<unknown> {
    this.deletedAt = new Date();
    return this.save();
  };

  schema.methods.restore = async function (): Promise<unknown> {
    this.deletedAt = null;
    return this.save();
  };

  schema.statics.findWithDeleted = function (filter: Record<string, unknown> = {}) {
    return this.find(filter).setOptions({ includeDeleted: true });
  };

  schema.statics.findDeleted = function (filter: Record<string, unknown> = {}) {
    return this.find({ ...filter, deletedAt: { $ne: null } }).setOptions({ includeDeleted: true });
  };
}
