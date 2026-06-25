const crc32 = require("crc-32");
const { isStopWord } = require("../stopwords");

class ShingleGenerator {
  constructor(n = 6) {
    this.n = n;
  }
  /**
    @param {string} text 
    @param {string} documentId 
    @returns {Array} 
   */
  generate(text, documentId) {
    const sentences = this._splitIntoSentences(text);
    const shingles = [];
    let globalPosition = 0;

    sentences.forEach((sentence, sentenceIndex) => {
      const words = this._tokenize(sentence);
      for (let i = 0; i <= words.length - this.n; i++) {
        const shingleWords = words.slice(i, i + this.n);
        const shingleText = shingleWords.join(" ");

        if (this._isOnlyStopWords(shingleWords)) continue;

        const hash = crc32.str(shingleText);

        shingles.push({
          hash: hash,
          text: shingleText,
          documentId: documentId,
          position: globalPosition + i,
          sentenceIndex: sentenceIndex,
          documentHash: `${documentId}_${sentenceIndex}`,
        });
      }

      globalPosition += words.length;
    });

    return shingles;
  }
  _splitIntoSentences(text) {
    return text
      .split(/[.!?]+[\s\n]+|[\n]{2,}/)
      .filter((s) => s.trim().length > 0)
      .map((s) => s.trim());
  }
  _tokenize(sentence) {
    return sentence
      .toLowerCase()
      .replace(/[^a-zа-яё\s]/g, "")
      .split(/\s+/)
      .filter(
        (word) => word.length > 0 && !isStopWord(word) && word.length > 2,
      );
  }

  _isOnlyStopWords(words) {
    return words.every((word) => isStopWord(word));
  }

  groupBySentence(shingles) {
    const groups = {};

    shingles.forEach((shingle) => {
      const key = shingle.documentHash;
      if (!groups[key]) {
        groups[key] = {
          documentId: shingle.documentId,
          sentenceIndex: shingle.sentenceIndex,
          shingles: [],
        };
      }
      groups[key].shingles.push(shingle);
    });

    return Object.values(groups);
  }
}

module.exports = ShingleGenerator;
