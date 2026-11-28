import mongoose, { type Model, type Schema } from "mongoose";

/**
 * Registers a Mongoose model once per process.
 *
 * In development, Next.js hot reload re-runs model files but Mongoose keeps the model compiled
 * from the *old* schema, so newly added fields are silently dropped on save (strict mode).
 * Recompiling on every dev reload keeps the schema in sync. Production compiles once.
 */
export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
  const existing = mongoose.models[name] as Model<T> | undefined;
  if (existing) {
    if (process.env.NODE_ENV === "production") return existing;
    mongoose.deleteModel(name);
  }
  return mongoose.model<T>(name, schema);
}
