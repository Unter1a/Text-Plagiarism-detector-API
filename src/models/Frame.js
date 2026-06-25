const mongoose = require("mongoose");

const shingleSchema = new mongoose.Schema(
  {
    hash: {
      type: Number,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },
    position: {
      type: Number,
      required: true,
    },
    sentenceIndex: {
      type: Number,
      required: true,
    },
    documentHash: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

shingleSchema.index({ hash: 1 });
shingleSchema.index({ documentId: 1, position: 1 }, { unique: true });
shingleSchema.index({ documentId: 1 });
shingleSchema.index({ documentHash: 1 });

module.exports = mongoose.model("Shingle", shingleSchema);
