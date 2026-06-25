const ShingleGenerator = require("../services/FrameGen");
const InvertedIndexService = require("../services/IndexService");

class TextCheckController {
  async checkText(req, res) {
    try {
      const { text } = req.body;

      if (!text) {
        return res.status(400).json({
          error: "Missing required field: text",
        });
      }

      if (text.length > 100000) {
        return res.status(400).json({
          error: "Text too long. Maximum 100000 characters",
        });
      }

      const generator = new ShingleGenerator(6);
      const shingles = generator.generate(text, "temp");

      if (shingles.length === 0) {
        return res.status(400).json({
          error: "Text too short or contains only stop words",
        });
      }

      const hashes = shingles.map((s) => s.hash);

      const indexService = new InvertedIndexService();
      const matches = await indexService.findDocumentsByHashes(hashes);

      const totalShingles = shingles.length;
      const results = matches.map((match) => ({
        documentId: match.documentId,
        matchCount: match.matchCount,
        similarity: (match.matchCount / totalShingles) * 100,
      }));

      const significantMatches = results
        .filter((m) => m.similarity > 15)
        .sort((a, b) => b.similarity - a.similarity);

      return res.json({
        textLength: text.length,
        wordCount: text.split(/\s+/).length,
        shingleCount: totalShingles,
        plagiarismScore:
          significantMatches.length > 0 ? significantMatches[0].similarity : 0,
        matches: significantMatches,
      });
    } catch (error) {
      console.error("Error checking text:", error);
      return res.status(500).json({
        error: "Internal server error",
        details: error.message,
      });
    }
  }
}

module.exports = TextCheckController;
