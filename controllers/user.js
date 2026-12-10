const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.signup = (req, res, next) => {
if (typeof req.body.email !== 'string' || typeof req.body.password !== 'string') {
    return res.status(400).json({error: 'Requête invalide'});
}
bcrypt.hash(req.body.password, 10)
    .then(hash => {
        const user = new User({
            email: String(req.body.email),
            password: hash
        });
        user.save()
        .then(() => res.status(201).json({message: 'utilisateur créé !' }))
        .catch(error => res.status(400).json({error}));
    })
    .catch(error => res.status(500).json({error}));
};

exports.login = (req, res, next) => {
    if (typeof req.body.email !== 'string' || typeof req.body.password !== 'string') {
        return res.status(400).json({error: 'Requête invalide'});
    }
    User.findOne({email: {$eq: req.body.email}})
    .then(user => {
        if(user === null) {
            res.status(401).json({error: 'Paire identifiant/mot de passe incorrect'});
        } else {
            bcrypt.compare(req.body.password, user.password)
          .then(valid => {
            if(!valid) {
                res.status(401).json({error: 'Paire identifiant/mot de passe incorrect'});
            }else {
                res.status(200).json({
                    userId: user._id,
                    token: jwt.sign({userId: user._id},
                        process.env.JWT_SECRET,
                        {expiresIn: '24h'}
                    )
                });
            }
          })
        .catch(error => {res.status(500).json({ error });
          }) 
    }
}) 
.catch(error => {res.status(500).json({error});
})
};