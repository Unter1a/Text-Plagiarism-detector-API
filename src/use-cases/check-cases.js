const Document = require("../models/Document");
const Shingle = require("../models/Frame");
const ShingleGenerator = require("../services/FrameGen");
const InvertedIndexService = require("../services/IndexService");

class CheckPlagiarismUseCase {
  constructor() {
    this.generator = new ShingleGenerator(6);
    this.indexService = new InvertedIndexService();
  }

  async execute(documentId) {
    const document = await Document.findById(documentId);
    if (!document) {
      throw new Error("Document not found");
    }

    const shingles = await Shingle.find({ documentId: documentId });
    if (shingles.length === 0) {
      throw new Error("Document has no shingles");
    }

    const hashes = shingles.map((s) => s.hash);

    const matches = await this.indexService.findDocumentsByHashes(
      hashes,
      documentId,
    );

    const totalShingles = shingles.length;
    const results = matches.map((match) => ({
      documentId: match.documentId,
      matchCount: match.matchCount,
      similarity: (match.matchCount / totalShingles) * 100,
      matchedShingleIds: match.shingleIds,
      positions: match.positions,
    }));

    results.sort((a, b) => b.similarity - a.similarity);

    const significantMatches = results.filter((m) => m.similarity > 15);

    const highlights = await this._buildHighlights(
      significantMatches,
      shingles,
    );

    return {
      documentId: document._id,
      title: document.title,
      author: document.author,
      totalShingles: totalShingles,
      plagiarismScore:
        significantMatches.length > 0 ? significantMatches[0].similarity : 0,
      matches: significantMatches.map((m) => ({
        sourceDocumentId: m.documentId,
        similarity: m.similarity,
        matchCount: m.matchCount,
      })),
      highlights: highlights,
    };
  }

  async _buildHighlights(matches, originalShingles) {
    const highlights = [];

    for (const match of matches) {
      const sourceShingles = await Shingle.find({
        _id: { $in: match.matchedShingleIds },
      }).populate("documentId");

      const groupedBySentence = {};

      sourceShingles.forEach((shingle) => {
        const key = shingle.sentenceIndex;
        if (!groupedBySentence[key]) {
          groupedBySentence[key] = [];
        }
        groupedBySentence[key].push(shingle);
      });

      for (const [sentenceIndex, shingles] of Object.entries(
        groupedBySentence,
      )) {
        const originalMatch = originalShingles.find(
          (s) =>
            s.sentenceIndex === parseInt(sentenceIndex) &&
            s.hash === shingles[0].hash,
        );

        if (originalMatch) {
          highlights.push({
            sourceDocumentId: match.documentId,
            sourceDocumentTitle: shingles[0].documentId.title,
            originalPosition: {
              start: originalMatch.position,
              end: originalMatch.position + 6,
            },
            sourcePosition: {
              start: shingles[0].position,
              end: shingles[0].position + 6,
            },
            matchedText: originalMatch.text,
            similarity: match.similarity,
          });
        }
      }
    }

    return highlights;
  }
}

module.exports = CheckPlagiarismUseCase;
