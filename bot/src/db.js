// O bot usa o mesmo banco que o backend do site (ver /shared/banco.js)
const { abrirBanco } = require('../../shared/banco');

module.exports = abrirBanco();
