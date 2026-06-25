const mongoose = require("mongoose");

const indexDocumentSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },
    positions: {
      type: [Number],
      default: [],
    },
    shingleIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Shingle",
      default: [],
    },
  },
  {
    _id: false,
  },
);

const invertedIndexSchema = new mongoose.Schema(
  {
    hash: {
      type: Number,
      required: true,
      unique: true,
    },
    documents: {
      type: [indexDocumentSchema],
      default: [],
    },
    frequency: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

invertedIndexSchema.index({ hash: 1 });

invertedIndexSchema.index({ "documents.documentId": 1 });

module.exports = mongoose.model("InvertedIndex", invertedIndexSchema);
