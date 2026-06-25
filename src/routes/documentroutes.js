const TextCheckController = require("../controllers/textcheckctrl");
const textCheckController = new TextCheckController();

const express = require("express");
const router = express.Router();
const DocumentController = require("../controllers/DocumentController");

const controller = new DocumentController();

router.post("/documents", (req, res) => controller.create(req, res));
router.get("/documents", (req, res) => controller.list(req, res));
router.get("/documents/:id", (req, res) => controller.getById(req, res));
router.delete("/documents/:id", (req, res) => controller.delete(req, res));

router.post("/documents/:id/check", (req, res) =>
  controller.checkPlagiarism(req, res),
);

router.post("/check-text", (req, res) =>
  textCheckController.checkText(req, res),
);

module.exports = router;
