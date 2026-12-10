const mongoose = require('mongoose');
const uniqueValidatorModule = require('mongoose-unique-validator');

// v6 est un module ESM : l'export se trouve dans .default
const uniqueValidator = uniqueValidatorModule.default || uniqueValidatorModule;

const userSchema = mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

userSchema.plugin(uniqueValidator);

module.exports = mongoose.model('User', userSchema);
