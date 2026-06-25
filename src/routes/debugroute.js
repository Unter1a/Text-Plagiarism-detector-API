const express = require("express");
const router = express.Router();
const Document = require("../models/Document");
const Shingle = require("../models/Frame");
const InvertedIndex = require("../models/Index");

router.get("/debug/shingles/:documentId", async (req, res) => {
  try {
    const { documentId } = req.params;

    const shingles = await Shingle.find({ documentId: documentId })
      .limit(20)
      .select("hash text position");

    const count = await Shingle.countDocuments({ documentId: documentId });

    res.json({
      documentId: documentId,
      totalShingles: count,
      sampleShingles: shingles,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/debug/inverted/:hash", async (req, res) => {
  try {
    const { hash } = req.params;

    const indexEntry = await InvertedIndex.findOne({
      hash: parseInt(hash),
    }).populate("documents.documentId");

    res.json(indexEntry || { message: "Hash not found" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/debug/compare/:doc1/:doc2", async (req, res) => {
  try {
    const { doc1, doc2 } = req.params;

    const shingles1 = await Shingle.find({ documentId: doc1 }).select(
      "hash text",
    );
    const shingles2 = await Shingle.find({ documentId: doc2 }).select(
      "hash text",
    );

    const hashes1 = new Set(shingles1.map((s) => s.hash));
    const hashes2 = new Set(shingles2.map((s) => s.hash));

    const intersection = new Set([...hashes1].filter((x) => hashes2.has(x)));

    const commonShingles = shingles1
      .filter((s) => hashes2.has(s.hash))
      .map((s) => s.text);

    res.json({
      document1: {
        id: doc1,
        shingleCount: shingles1.length,
        sampleHashes: Array.from(hashes1).slice(0, 10),
      },
      document2: {
        id: doc2,
        shingleCount: shingles2.length,
        sampleHashes: Array.from(hashes2).slice(0, 10),
      },
      commonHashes: Array.from(intersection),
      commonCount: intersection.size,
      commonShingles: commonShingles.slice(0, 10),
      similarity:
        shingles1.length > 0
          ? (intersection.size / Math.min(shingles1.length, shingles2.length)) *
            100
          : 0,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
