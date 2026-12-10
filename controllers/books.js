const mongoose = require("mongoose");
const fs = require("fs");
const Book = require("../models/Book");

// Champs modifiables par l'utilisateur : tout le reste (userId, ratings, averageRating, _id...)
// est ignoré pour empêcher l'injection d'opérateurs MongoDB et la modification du propriétaire.
const EDITABLE_FIELDS = ["title", "author", "year", "genre"];

function pickBookFields(source) {
  const book = {};
  EDITABLE_FIELDS.forEach((field) => {
    const value = source[field];
    if (typeof value === "string" || typeof value === "number") {
      book[field] = field === "year" ? Number(value) : String(value);
    }
  });
  return book;
}

function parseBookBody(req) {
  try {
    return req.file ? JSON.parse(req.body.book) : req.body;
  } catch (e) {
    return null;
  }
}

function toGrade(value) {
  const grade = Number(value);
  return Number.isInteger(grade) && grade >= 0 && grade <= 5 ? grade : null;
}

function calcAverageGrade(ratings) {
  if (ratings.length === 0) return 0;
  // somme des notes / nombre de notes, arrondie à 2 chiffres après la virgule
  return Math.round((ratings.reduce((acc, r) => acc + r.grade, 0) / ratings.length) * 100) / 100;
}

function checkId(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Identifiant invalide" });
    return false;
  }
  return true;
}

function deleteImage(imageUrl) {
  const filename = imageUrl && imageUrl.split("/images/")[1];
  if (filename) {
    fs.promises.unlink(`images/${filename}`).catch(() => {});
  }
}

exports.createBook = (req, res) => {
  const bookObject = parseBookBody(req);
  if (!bookObject || !req.file) {
    return res.status(400).json({ error: "Requête invalide" });
  }
  const firstRating = Array.isArray(bookObject.ratings) && bookObject.ratings[0];
  const grade = firstRating ? toGrade(firstRating.grade) : null;
  const ratings = grade ? [{ userId: req.auth.userId, grade }] : [];

  const book = new Book({
    ...pickBookFields(bookObject),
    userId: req.auth.userId,
    imageUrl: `${process.env.IMAGES_HOST || `${req.protocol}://${req.get("host")}`}/images/${req.file.filename}`,
    ratings,
    averageRating: calcAverageGrade(ratings),
  });

  return book.save()
    .then(() => res.status(201).json({ message: "Objet enregistré !" }))
    .catch((error) => res.status(400).json({ error }));
};

exports.modifyBook = (req, res) => {
  if (!checkId(req, res)) return undefined;
  const bookObject = parseBookBody(req);
  if (!bookObject) {
    return res.status(400).json({ error: "Requête invalide" });
  }
  const update = pickBookFields(bookObject);
  if (req.file) {
    update.imageUrl = `${process.env.IMAGES_HOST || `${req.protocol}://${req.get("host")}`}/images/${req.file.filename}`;
  }

  return Book.findOne({ _id: req.params.id })
    .then((book) => {
      if (book === null) {
        return res.status(404).json({ error: "Ce livre n'existe pas !" });
      }
      if (book.userId !== req.auth.userId) {
        return res.status(403).json({ message: "Demande non autorisée" });
      }
      if (req.file) {
        // si nouvelle image : suppression de l'ancienne
        deleteImage(book.imageUrl);
      }
      return Book.updateOne({ _id: book._id }, { $set: update })
        .then(() => res.status(200).json({ message: "Livre modifié!" }));
    })
    .catch((error) => res.status(500).json({ error }));
};

exports.deleteBook = (req, res) => {
  if (!checkId(req, res)) return undefined;
  return Book.findOne({ _id: req.params.id })
    .then((book) => {
      if (book === null) {
        return res.status(404).json({ error: "Ce livre n'existe pas !" });
      }
      if (book.userId !== req.auth.userId) {
        return res.status(403).json({ message: "Demande non autorisée" });
      }
      return Book.deleteOne({ _id: book._id })
        .then(() => {
          deleteImage(book.imageUrl);
          res.status(200).json({ message: "Objet supprimé !" });
        });
    })
    .catch((error) => res.status(500).json({ error }));
};

exports.getOneBook = (req, res) => {
  if (!checkId(req, res)) return undefined;
  return Book.findOne({ _id: req.params.id })
    .then((book) => {
      if (book === null) {
        return res.status(404).json({ error: "Ce livre n'existe pas !" });
      }
      return res.status(200).json(book);
    })
    .catch((error) => res.status(500).json({ error }));
};

exports.getAllBook = (req, res) => {
  Book.find()
    .then((books) => res.status(200).json(books))
    .catch((error) => res.status(500).json({ error }));
};

exports.postBookRating = (req, res) => {
  if (!checkId(req, res)) return undefined;
  // le front envoie "rating" au lieu de "grade" ; l'utilisateur est celui du token, pas celui du body
  const grade = toGrade(req.body.rating);
  if (grade === null) {
    return res.status(400).json({ error: "La note doit être un entier entre 0 et 5" });
  }

  return Book.findOne({ _id: req.params.id })
    .then((book) => {
      if (book === null) {
        return res.status(404).json({ error: "Ce livre n'existe pas !" });
      }
      if (book.ratings.some((r) => r.userId === req.auth.userId)) {
        return res.status(403).json({ error: "Vous avez déjà noté ce livre" });
      }
      book.ratings.unshift({ userId: req.auth.userId, grade });
      book.averageRating = calcAverageGrade(book.ratings);
      return book.save().then((saved) => res.status(200).json(saved));
    })
    .catch((error) => res.status(500).json({ error }));
};

exports.getBestBooks = (req, res) => {
  // les 3 livres les mieux notés
  Book.find()
    .sort({ averageRating: -1 })
    .limit(3)
    .then((books) => res.status(200).json(books))
    .catch((error) => res.status(500).json({ error }));
};
