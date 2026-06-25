const InvertedIndex = require("../models/Index");

class InvertedIndexService {
  async addShingles(shingles, documentId) {
    try {
      const hashMap = new Map();

      shingles.forEach((shingle) => {
        if (!hashMap.has(shingle.hash)) {
          hashMap.set(shingle.hash, []);
        }
        hashMap.get(shingle.hash).push(shingle);
      });

      for (const [hash, shingleList] of hashMap) {
        const positions = shingleList.map((s) => s.position);
        const shingleIds = shingleList.map((s) => s._id);

        let indexEntry = await InvertedIndex.findOne({ hash: hash });

        if (!indexEntry) {
          indexEntry = new InvertedIndex({
            hash: hash,
            documents: [
              {
                documentId: documentId,
                positions: positions,
                shingleIds: shingleIds,
              },
            ],
            frequency: shingleList.length,
          });
        } else {
          const existingDocIndex = indexEntry.documents.findIndex(
            (doc) => doc.documentId.toString() === documentId.toString(),
          );

          if (existingDocIndex !== -1) {
            const doc = indexEntry.documents[existingDocIndex];

            const newPositions = positions.filter(
              (p) => !doc.positions.includes(p),
            );
            doc.positions.push(...newPositions);

            const newShingleIds = shingleIds.filter(
              (id) =>
                !doc.shingleIds.some((sid) => sid.toString() === id.toString()),
            );
            doc.shingleIds.push(...newShingleIds);
          } else {
            indexEntry.documents.push({
              documentId: documentId,
              positions: positions,
              shingleIds: shingleIds,
            });
          }

          indexEntry.frequency += shingleList.length;
        }

        await indexEntry.save();
      }

      return true;
    } catch (error) {
      console.error("Error adding shingles to inverted index:", error);
      throw error;
    }
  }

  async findDocumentsByHashes(hashes, excludeDocumentId = null) {
    try {
      const entries = await InvertedIndex.find({
        hash: { $in: hashes },
      });

      const documentMap = new Map();

      entries.forEach((entry) => {
        entry.documents.forEach((doc) => {
          if (
            excludeDocumentId &&
            doc.documentId.toString() === excludeDocumentId
          ) {
            return;
          }

          const docId = doc.documentId.toString();
          if (!documentMap.has(docId)) {
            documentMap.set(docId, {
              documentId: doc.documentId,
              shingleIds: [],
              positions: [],
              matchCount: 0,
            });
          }

          const record = documentMap.get(docId);
          record.shingleIds.push(...doc.shingleIds);
          record.positions.push(...doc.positions);
          record.matchCount += doc.shingleIds.length;
        });
      });

      return Array.from(documentMap.values());
    } catch (error) {
      console.error("Error finding documents by hashes:", error);
      throw error;
    }
  }

  async removeDocument(documentId) {
    try {
      const entries = await InvertedIndex.find({
        "documents.documentId": documentId,
      });

      for (const entry of entries) {
        entry.documents = entry.documents.filter(
          (doc) => doc.documentId.toString() !== documentId.toString(),
        );

        if (entry.documents.length === 0) {
          await InvertedIndex.deleteOne({ _id: entry._id });
        } else {
          entry.frequency = entry.documents.reduce(
            (total, doc) => total + doc.shingleIds.length,
            0,
          );
          await entry.save();
        }
      }

      return true;
    } catch (error) {
      console.error("Error removing document from inverted index:", error);
      throw error;
    }
  }

  async getStats() {
    try {
      const totalHashes = await InvertedIndex.countDocuments();
      const totalEntries = await InvertedIndex.aggregate([
        { $project: { docCount: { $size: "$documents" } } },
        { $group: { _id: null, total: { $sum: "$docCount" } } },
      ]);

      return {
        totalUniqueHashes: totalHashes,
        totalDocumentEntries:
          totalEntries.length > 0 ? totalEntries[0].total : 0,
      };
    } catch (error) {
      console.error("Error getting index stats:", error);
      throw error;
    }
  }
}

module.exports = InvertedIndexService;
