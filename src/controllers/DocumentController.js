const Document = require("../models/Document");
const Shingle = require("../models/Frame");
const ShingleGenerator = require("../services/FrameGen");
const InvertedIndexService = require("../services/IndexService");
const CheckPlagiarismUseCase = require("../use-cases/check-cases");

class DocumentController {
  async create(req, res) {
    try {
      console.log("📝 Создание документа...");
      const { title, author, content } = req.body;

      if (!title || !author || !content) {
        return res.status(400).json({
          error: "Заполните поля: Название, Автор, Содержимое",
        });
      }

      if (content.length > 100000) {
        return res.status(400).json({
          error: "Слшиком большой текст. Максимум 100000 символов",
        });
      }

      console.log("💾 Сохранение документа...");
      const document = new Document({
        title,
        author,
        content,
        wordCount: content.split(/\s+/).length,
      });
      await document.save();
      console.log(`✅ Документ сохранён с ID: ${document._id}`);

      console.log("🔍 Генерируем shingles...");
      const generator = new ShingleGenerator(6);
      const shingles = generator.generate(content, document._id);
      console.log(`📊 Сгенерированно ${shingles.length} shingles`);

      if (shingles.length === 0) {
        return res.status(400).json({
          error: "Текст слишком короткий",
          documentId: document._id,
        });
      }

      console.log("💾 Saving shingles...");
      const savedShingles = await Shingle.insertMany(shingles);
      console.log(`✅ Saved ${savedShingles.length} shingles`);

      console.log("📚 Updating inverted index...");
      const indexService = new InvertedIndexService();
      await indexService.addShingles(savedShingles, document._id);
      console.log("✅ Inverted index updated");

      return res.status(201).json({
        document: {
          id: document._id,
          title: document.title,
          author: document.author,
          wordCount: document.wordCount,
        },
        shingleCount: savedShingles.length,
        message: "Document created successfully",
      });
    } catch (error) {
      console.error("❌ Error creating document:", error);
      console.error("Stack trace:", error.stack);

      return res.status(500).json({
        error: "Internal server error",
        details: error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
      });
    }
  }

  async checkPlagiarism(req, res) {
    try {
      const { id } = req.params;

      const useCase = new CheckPlagiarismUseCase();
      const result = await useCase.execute(id);

      return res.json(result);
    } catch (error) {
      console.error("Error checking plagiarism:", error);

      if (error.message === "Document not found") {
        return res.status(404).json({ error: error.message });
      }

      return res.status(500).json({
        error: "Internal server error",
        details: error.message,
      });
    }
  }

  async list(req, res) {
    try {
      const documents = await Document.find({})
        .select("title author wordCount createdAt")
        .sort({ createdAt: -1 });

      return res.json({
        count: documents.length,
        documents: documents,
      });
    } catch (error) {
      console.error("Error listing documents:", error);
      return res.status(500).json({
        error: "Internal server error",
      });
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;

      const document = await Document.findById(id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      const shingleCount = await Shingle.countDocuments({ documentId: id });

      return res.json({
        document: {
          ...document.toObject(),
          shingleCount: shingleCount,
        },
      });
    } catch (error) {
      console.error("Error getting document:", error);
      return res.status(500).json({
        error: "Internal server error",
      });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;

      await Shingle.deleteMany({ documentId: id });

      const document = await Document.findByIdAndDelete(id);

      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      return res.json({
        message: "Document deleted successfully",
        documentId: id,
      });
    } catch (error) {
      console.error("Error deleting document:", error);
      return res.status(500).json({
        error: "Internal server error",
      });
    }
  }
}

module.exports = DocumentController;
