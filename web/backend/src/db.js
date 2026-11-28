// Abre o mesmo banco que o bot usa (ver /shared/banco.js)
const { abrirBanco } = require('../../../shared/banco');

module.exports = abrirBanco();
